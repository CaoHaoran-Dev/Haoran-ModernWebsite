/**
 * db/content.ts — 内容读取（只读、可缓存）
 *
 * 架构要点：站点内容（文案 / 页面 / 区块 / 项目 / 技术栈 / 导航）在 D1 里很小，
 * 与其每个请求发 7 条查询，不如一次 batch 全取回来，再由 lib/site.ts 缓存到 isolate 内存。
 * 这样：
 *   - 一个请求只剩「内容版本查询」1 次（命中版本后连这次都是 PK 查询）
 *   - 冷启动时也只有 1 个网络往返
 *   - 渲染层拿到的是已经组装好的内存结构，不再有 N+1
 */

import type {
  Block,
  BlockItemRow,
  BlockRow,
  LocaleRow,
  NavGroupWithLinks,
  NavGroupRow,
  NavLinkRow,
  PageRow,
  ProjectRow,
  StackGroupWithItems,
  StackGroupRow,
  StackItemRow,
} from './types';

const PROJECT_COLUMNS = `slug, title_key, tagline_key, category, status, show_in_index, index_sort,
  home_sort, bento_wide, bento_theme, bento_short, cover_dark, cover_light,
  cover_webp, cover_width, cover_height, repo_url, releases_url, detail_page`;

export interface StringDictionaries {
  primary: Map<string, string>;
  fallback: Map<string, string>;
}

/** 一次 batch 取回的原始内容 */
export interface ContentSnapshot {
  locales: LocaleRow[];
  strings: StringDictionaries;
  pages: PageRow[];
  blocks: Block[];
  projects: ProjectRow[];
  stack: StackGroupWithItems[];
  nav: { top: NavLinkRow[]; big: NavLinkRow[]; groups: NavGroupWithLinks[] };
}

/** 内容版本：seed 时更新，用来让 isolate 缓存失效 */
export async function getContentVersion(db: D1Database): Promise<string> {
  try {
    const row = await db
      .prepare(`SELECT value FROM meta WHERE key = 'content_version'`)
      .first<{ value: string }>();
    return row?.value ?? '0';
  } catch {
    // 老库可能还没有 meta 表，退化为「永不失效」
    return '0';
  }
}

export async function loadContentSnapshot(
  db: D1Database,
  lang: string,
  fallbackLang = 'en',
): Promise<ContentSnapshot> {
  const results = await db.batch([
    db.prepare('SELECT * FROM locales ORDER BY sort'),
    db.prepare('SELECT key, lang, value FROM strings WHERE lang = ? OR lang = ?').bind(lang, fallbackLang),
    db.prepare('SELECT * FROM pages ORDER BY sort, slug'),
    db.prepare('SELECT * FROM blocks ORDER BY target, section, sort, id'),
    db.prepare('SELECT * FROM block_items ORDER BY block_id, sort, id'),
    db.prepare(`SELECT ${PROJECT_COLUMNS} FROM projects ORDER BY index_sort, slug`),
    db.prepare('SELECT * FROM stack_groups ORDER BY sort, slug'),
    db.prepare('SELECT * FROM stack_items ORDER BY group_slug, sort, id'),
    db.prepare('SELECT * FROM nav_groups ORDER BY sort, slug'),
    db.prepare('SELECT * FROM nav_links ORDER BY sort, id'),
  ]);

  const rowsOf = <T,>(index: number): T[] => (results[index]?.results ?? []) as T[];

  const locales = rowsOf<LocaleRow>(0);
  const strings = buildStrings(rowsOf<{ key: string; lang: string; value: string }>(1), lang, fallbackLang);
  const pages = rowsOf<PageRow>(2);
  const blocks = attachItems(rowsOf<BlockRow>(3), rowsOf<BlockItemRow>(4));
  const projects = rowsOf<ProjectRow>(5);
  const stack = groupStack(rowsOf<StackGroupRow>(6), rowsOf<StackItemRow>(7));
  const nav = groupNav(rowsOf<NavGroupRow>(8), rowsOf<NavLinkRow>(9));

  return { locales, strings, pages, blocks, projects, stack, nav };
}

function buildStrings(
  rows: { key: string; lang: string; value: string }[],
  lang: string,
  fallbackLang: string,
): StringDictionaries {
  const primary = new Map<string, string>();
  const fallback = new Map<string, string>();
  for (const row of rows) {
    if (row.lang === lang) primary.set(row.key, row.value);
    if (row.lang === fallbackLang) fallback.set(row.key, row.value);
  }
  return { primary, fallback };
}

function attachItems(blocks: BlockRow[], items: BlockItemRow[]): Block[] {
  const byBlock = new Map<number, BlockItemRow[]>();
  for (const item of items) {
    const list = byBlock.get(item.block_id);
    if (list) list.push(item);
    else byBlock.set(item.block_id, [item]);
  }
  return blocks.map((block) => ({ ...block, items: byBlock.get(block.id) ?? [] }));
}

function groupStack(groups: StackGroupRow[], items: StackItemRow[]): StackGroupWithItems[] {
  const byGroup = new Map<string, StackItemRow[]>();
  for (const item of items) {
    const list = byGroup.get(item.group_slug);
    if (list) list.push(item);
    else byGroup.set(item.group_slug, [item]);
  }
  return groups.map((group) => ({ group, items: byGroup.get(group.slug) ?? [] }));
}

function groupNav(groups: NavGroupRow[], links: NavLinkRow[]) {
  const byGroup = new Map<string, NavLinkRow[]>();
  for (const link of links) {
    const list = byGroup.get(link.group_slug);
    if (list) list.push(link);
    else byGroup.set(link.group_slug, [link]);
  }
  return {
    top: byGroup.get('top') ?? [],
    big: byGroup.get('big') ?? [],
    groups: groups.map((group) => ({ group, links: byGroup.get(group.slug) ?? [] })),
  };
}
