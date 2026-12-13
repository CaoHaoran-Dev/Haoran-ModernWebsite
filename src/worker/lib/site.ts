/**
 * lib/site.ts — 站点内容运行时：版本校验 + isolate 级缓存 + 索引构建
 *
 * 一次请求的流程：
 *   1. 读 content_version（主键查询，约 0.1ms）
 *   2. 版本没变 → 直接返回内存里的 SiteContent（零网络）
 *   3. 版本变了（重新 seed 过）→ 单次 batch 重新加载并重建索引
 *
 * 同一 isolate 内并发请求共用一次加载（in-flight 去重）。
 * 评论数据不在缓存里，永远读 D1。
 */

import { getContentVersion, loadContentSnapshot, type ContentSnapshot } from '../db/content';
import type { Block, LocaleRow, PageRow, ProjectRow, StackGroupWithItems } from '../db/types';
import type { Translator } from '../types';
import { createTranslator } from './i18n';

export interface NavLink {
  label: string;
  href: string;
  external: boolean;
}

export interface NavModel {
  brand: string;
  explore: string;
  allProjects: string;
  menu: string;
  top: NavLink[];
  big: NavLink[];
  groups: { title: string; links: NavLink[] }[];
}

/** 渲染层唯一需要的内容视图 */
export interface SiteContent {
  version: string;
  lang: string;
  t: Translator;
  locales: LocaleRow[];
  pages: Map<string, PageRow>;
  projects: ProjectRow[];
  projectsBySlug: Map<string, ProjectRow>;
  /** 首页 bento，按 home_sort */
  homeProjects: ProjectRow[];
  /** 索引页卡片，按 index_sort */
  indexProjects: ProjectRow[];
  /** key = `${section}::${target}` */
  blocks: Map<string, Block[]>;
  stack: StackGroupWithItems[];
  nav: NavModel;
  /** 当前语言的文案条数（诊断用） */
  stringCount: number;
}

export const blockKey = (section: string, target: string): string => `${section}::${target}`;

// ---------------------------------------------------------------------------
// 缓存
// ---------------------------------------------------------------------------

const cache = new Map<string, { version: string; site: SiteContent }>();
const inflight = new Map<string, Promise<SiteContent>>();

export interface SiteMeta {
  version: string;
  langs: string[];
}

/**
 * 语言解析之前需要的少量元信息：内容版本 + 支持的语言。
 * 一次 batch、两条极小的查询（PK / 两行表），不受内容规模影响。
 */
export async function getSiteMeta(db: D1Database): Promise<SiteMeta> {
  try {
    const [versionResult, localesResult] = await db.batch([
      db.prepare(`SELECT value FROM meta WHERE key = 'content_version'`),
      db.prepare('SELECT lang FROM locales ORDER BY sort'),
    ]);
    const version = (versionResult?.results?.[0] as { value?: string } | undefined)?.value ?? '0';
    const langs = ((localesResult?.results ?? []) as { lang: string }[]).map((row) => row.lang);
    return { version, langs: langs.length ? langs : ['en'] };
  } catch {
    // 老库还没有 meta / locales 时退化为默认值
    return { version: '0', langs: ['en', 'zh-Hans'] };
  }
}

export async function getSite(db: D1Database, lang: string, version?: string): Promise<SiteContent> {
  const resolvedVersion = version ?? (await getContentVersion(db));

  const cached = cache.get(lang);
  if (cached && cached.version === resolvedVersion) return cached.site;

  const key = `${lang}@${resolvedVersion}`;
  const pending = inflight.get(key);
  if (pending) return pending;

  const promise = (async () => {
    const snapshot = await loadContentSnapshot(db, lang);
    const site = buildSite(snapshot, lang, resolvedVersion);
    cache.set(lang, { version: resolvedVersion, site });
    return site;
  })().finally(() => inflight.delete(key));

  inflight.set(key, promise);
  return promise;
}

/** 测试 / 本地热重载用：清掉内存内容 */
export function resetSiteCache(): void {
  cache.clear();
  inflight.clear();
}

// ---------------------------------------------------------------------------
// 组装
// ---------------------------------------------------------------------------

function buildSite(snapshot: ContentSnapshot, lang: string, version: string): SiteContent {
  const t = createTranslator(snapshot.strings.primary, snapshot.strings.fallback, lang);

  const pages = new Map<string, PageRow>();
  for (const page of snapshot.pages) pages.set(page.slug, page);

  const projectsBySlug = new Map<string, ProjectRow>();
  for (const project of snapshot.projects) projectsBySlug.set(project.slug, project);

  const homeProjects = snapshot.projects
    .filter((project) => project.home_sort !== null)
    .sort((a, b) => (a.home_sort ?? 0) - (b.home_sort ?? 0));

  const indexProjects = snapshot.projects.filter((project) => project.show_in_index === 1);

  const blocks = new Map<string, Block[]>();
  for (const block of snapshot.blocks) {
    const key = blockKey(block.section, block.target);
    const list = blocks.get(key);
    if (list) list.push(block);
    else blocks.set(key, [block]);
  }

  return {
    version,
    lang,
    t,
    locales: snapshot.locales,
    pages,
    projects: snapshot.projects,
    projectsBySlug,
    homeProjects,
    indexProjects,
    blocks,
    stack: snapshot.stack,
    nav: buildNav(t, snapshot.nav),
    stringCount: snapshot.strings.primary.size,
  };
}

function buildNav(t: Translator, nav: ContentSnapshot['nav']): NavModel {
  const toLink = (label_key: string | null, label_text: string | null, href: string, external: number): NavLink => ({
    label: label_key ? t(label_key) : (label_text ?? ''),
    href,
    external: external === 1,
  });

  return {
    brand: t('nav.brand'),
    explore: t('nav.explore'),
    allProjects: t('nav.allProjects'),
    menu: t('nav.menu'),
    top: nav.top.map((row) => toLink(row.label_key, row.label_text, row.href, row.external)),
    big: nav.big.map((row) => toLink(row.label_key, row.label_text, row.href, row.external)),
    groups: nav.groups.map(({ group, links }) => ({
      title: t(group.title_key),
      links: links.map((row) => toLink(row.label_key, row.label_text, row.href, row.external)),
    })),
  };
}
