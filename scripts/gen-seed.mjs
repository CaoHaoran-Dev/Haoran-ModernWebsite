/**
 * gen-seed.mjs — 把 seed/*.mjs + README/locales/*.json 编译成可执行的 SQL
 *
 *   node scripts/gen-seed.mjs
 *     → migrations/0002_seed_content.sql
 *
 * 设计取舍：
 *   - seed 里只存 i18n key 和结构，绝不存文案；文案全部来自 locales JSON。
 *   - 脚本会校验所有被引用的 key 是否真实存在，缺翻译会打成 warning。
 *   - 生成的 SQL 以 DELETE 开头，因此可以重复执行（重新 seed 会覆盖内容）。
 */

import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  siteData,
  pages as staticPageRows,
  projects,
  staticPages,
} from '../seed/index.mjs';
import { extraStrings } from '../seed/strings-extra.mjs';
import { runprocessStrings } from '../seed/strings/runprocess.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOCALES_DIR = path.join(ROOT, 'README', 'locales');
const OUT = path.join(ROOT, 'migrations', '0002_seed_content.sql');
const LANGS = ['en', 'zh-Hans'];
const FALLBACK_LANG = 'en';

// ---------------------------------------------------------------------------
// 1. 文案
// ---------------------------------------------------------------------------

async function loadStrings() {
  /** @type {Record<string, Record<string, string>>} */
  const strings = {};

  for (const lang of LANGS) {
    const file = path.join(LOCALES_DIR, `${lang}.json`);
    if (!existsSync(file)) {
      console.warn(`! 找不到 ${path.relative(ROOT, file)}，跳过 ${lang}`);
      continue;
    }
    const parsed = JSON.parse(await readFile(file, 'utf8'));
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value !== 'string') continue;
      (strings[key] ??= {})[lang] = value;
    }
  }

  for (const [key, byLang] of Object.entries(extraStrings)) {
    for (const [lang, value] of Object.entries(byLang)) {
      (strings[key] ??= {})[lang] = value;
    }
  }

  // 按项目组织的文案覆盖（优先级最高）
  for (const [key, byLang] of Object.entries(runprocessStrings)) {
    for (const [lang, value] of Object.entries(byLang)) {
      (strings[key] ??= {})[lang] = value;
    }
  }

  return strings;
}

// ---------------------------------------------------------------------------
// 2. 引用校验
// ---------------------------------------------------------------------------

const referenced = new Map(); // key -> 引用位置

function noteKey(key, where) {
  if (!key) return;
  if (!referenced.has(key)) referenced.set(key, where);
}

function collectKeys() {
  for (const p of staticPageRows) {
    noteKey(p.titleKey, `pages:${p.slug}.titleKey`);
  }
  for (const p of projects) {
    noteKey(p.titleKey, `projects:${p.slug}.titleKey`);
    noteKey(p.taglineKey, `projects:${p.slug}.taglineKey`);
    noteKey(p.page?.titleKey, `projects:${p.slug}.page.titleKey`);
    for (const block of [...p.homeCard, ...p.card, ...p.detail]) noteBlockKeys(block, `projects:${p.slug}`);
  }
  for (const block of staticPages.flatMap((p) => p.blocks)) noteBlockKeys(block, 'pages');
  for (const g of siteData.stack) {
    noteKey(g.titleKey, `stack:${g.slug}`);
  }
  for (const link of siteData.nav.top) noteKey(link.labelKey, 'nav:top');
  for (const link of siteData.nav.big) noteKey(link.labelKey, 'nav:big');
  for (const g of siteData.nav.groups) {
    noteKey(g.titleKey, `nav:${g.slug}`);
    for (const link of g.links) noteKey(link.labelKey, `nav:${g.slug}`);
  }
}

function noteBlockKeys(b, where) {
  noteKey(b.eyebrowKey, where);
  noteKey(b.headingKey, where);
  noteKey(b.subheadKey, where);
  noteKey(b.taglineKey, where);
  noteKey(b.noteKey, where);
  noteKey(b.labelKey, where);
  for (const p of b.paragraphs ?? []) {
    if (typeof p === 'string') noteKey(p, where);
    else {
      noteKey(p.valueKey, where);
      noteKey(p.labelKey, where);
    }
  }
  for (const r of b.rows ?? []) {
    noteKey(r.labelKey, where);
    noteKey(r.valueKey, where);
  }
  for (const l of b.links ?? []) noteKey(l.labelKey, where);
  for (const o of b.options ?? []) noteKey(o.labelKey, where);
}

function reportMissing(strings) {
  const missing = [];
  for (const [key, where] of referenced) {
    const byLang = strings[key];
    const hasFallback = byLang && typeof byLang[FALLBACK_LANG] === 'string';
    if (!hasFallback) missing.push({ key, where });
  }
  // en 有、zh 没有的翻译缺口
  const gaps = [];
  for (const [key, byLang] of Object.entries(strings)) {
    const missingLangs = LANGS.filter((l) => !byLang[l]);
    if (missingLangs.length) gaps.push({ key, missingLangs });
  }
  return { missing, gaps };
}

// ---------------------------------------------------------------------------
// 3. 内容校验（构建期失败，而不是线上静默渲染成空）
// ---------------------------------------------------------------------------

const BLOCK_KINDS = new Set([
  'hero',
  'header',
  'detail-hero',
  'cta',
  'prose',
  'specs',
  'links',
  'stack-line',
  'stack',
  'projects-bento',
  'project-list',
  'download',
  'download-widget',
  'comments',
  'back',
]);

function validateBlock(b, where) {
  const bad = (msg) => {
    throw new Error(`[${where}] kind=${b.kind ?? '(缺失)'}：${msg}`);
  };
  if (!b || typeof b !== 'object') bad('区块必须是对象');
  if (!BLOCK_KINDS.has(b.kind)) bad(`未知的区块类型，允许：${[...BLOCK_KINDS].join(', ')}`);

  switch (b.kind) {
    case 'prose':
      if (!b.paragraphs?.length) bad('prose 至少需要一个段落');
      for (const p of b.paragraphs) {
        if (typeof p === 'string') continue;
        if (!p.valueKey) bad('段落对象必须有 valueKey');
        if (p.labelKey && !p.href) bad('段落带 labelKey 时必须同时给 href');
        if (p.href && !p.labelKey) bad('段落带 href 时必须同时给 labelKey');
      }
      break;
    case 'specs':
      if (!b.rows?.length) bad('specs 至少需要一行');
      for (const r of b.rows) {
        if (!r.labelKey && !r.labelText) bad('specs 行缺少 label');
        if (!r.valueKey && !r.valueText) bad('specs 行缺少 value');
      }
      break;
    case 'links':
      if (!b.links?.length) bad('links 至少需要一个链接');
      for (const l of b.links) {
        if (!l.labelKey && !l.labelText) bad('链接缺少 label');
        if (!l.href) bad('链接缺少 href');
      }
      break;
    case 'hero':
    case 'cta':
      if (!b.links?.length) bad(`${b.kind} 至少需要一个按钮`);
      for (const l of b.links) {
        if (!l.labelKey) bad('按钮缺少 labelKey');
        if (!l.href) bad('按钮缺少 href');
      }
      break;
    case 'download':
      if (!b.href) bad('download 缺少 href');
      if (!b.labelKey) bad('download 缺少 labelKey');
      break;
    case 'download-widget':
      if (!b.widget) bad('download-widget 缺少 widget 名');
      if (!b.options?.length) bad('download-widget 至少需要一个选项');
      for (const o of b.options) {
        if (!o.labelKey && !o.labelText) bad('选项缺少 label');
        if (!o.href) bad('选项缺少 href');
      }
      break;
    case 'back':
      if (!b.labelKey) bad('back 缺少 labelKey');
      if (!b.href) bad('back 缺少 href');
      break;
    case 'stack-line':
      if (!b.valueKey) bad('stack-line 缺少 valueKey');
      break;
    case 'detail-hero':
      if (!b.headingText && !b.headingKey) bad('detail-hero 缺少标题');
      if (!b.taglineKey) bad('detail-hero 缺少 taglineKey');
      break;
    case 'header':
      if (!b.headingKey) bad('header 缺少 headingKey');
      break;
    default:
      break;
  }
}

function validateContent() {
  for (const p of staticPageRows) {
    if (!p.titleKey) throw new Error(`[page:${p.slug}] 缺少 titleKey`);
    if (!p.css) throw new Error(`[page:${p.slug}] 缺少 css`);
  }
  for (const p of projects) {
    for (const field of ['slug', 'titleKey', 'taglineKey', 'category']) {
      if (!p[field]) throw new Error(`[project:${p.slug ?? '?'}] 缺少 ${field}`);
    }
    for (const block of [...p.homeCard, ...p.card, ...p.detail]) validateBlock(block, `project:${p.slug}`);
    if (p.detailPage && !p.page) throw new Error(`[project:${p.slug}] detailPage=true 但没有 page 元信息`);
  }
  for (const { target, blocks } of staticPages) {
    for (const block of blocks) validateBlock(block, `page:${target}`);
  }
}

// ---------------------------------------------------------------------------
// 4. SQL 生成
// ---------------------------------------------------------------------------

/** SQL 字面量。{ raw } 用于把子查询当作值塞进去 */
const q = (v) => {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'object' && 'raw' in v) return v.raw;
  if (typeof v === 'number') return String(v);
  if (typeof v === 'boolean') return v ? '1' : '0';
  return `'${String(v).replace(/'/g, "''")}'`;
};

const lines = [];
const say = (s = '') => lines.push(s);

function insert(table, row) {
  const cols = Object.keys(row);
  say(
    `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${cols.map((c) => q(row[c])).join(', ')});`,
  );
}

/** block 定义 → blocks 行 */
function blockRow(target, section, sort, b) {
  const row = { target, section, sort, kind: b.kind };
  switch (b.kind) {
    case 'hero':
    case 'header':
      Object.assign(row, {
        eyebrow_key: b.eyebrowKey ?? null,
        heading_key: b.headingKey ?? null,
        subhead_key: b.subheadKey ?? null,
      });
      break;
    case 'detail-hero':
      Object.assign(row, {
        eyebrow_key: b.eyebrowKey ?? null,
        heading_key: b.headingKey ?? null,
        heading_text: b.headingText ?? null,
        tagline_key: b.taglineKey ?? null,
      });
      break;
    case 'cta':
      Object.assign(row, { heading_key: b.headingKey ?? null, subhead_key: b.subheadKey ?? null });
      break;
    case 'download':
      Object.assign(row, {
        heading_key: b.headingKey ?? null,
        note_key: b.noteKey ?? null,
      });
      break;
    case 'download-widget':
      Object.assign(row, {
        heading_key: b.headingKey ?? null,
        widget: b.widget ?? null,
        fallback_href: b.fallbackHref ?? null,
      });
      break;
    default:
      if (b.headingKey) row.heading_key = b.headingKey;
  }
  return row;
}

/** block 定义 → block_items 行（不含 block_id） */
function blockItems(b) {
  const rows = [];
  switch (b.kind) {
    case 'prose': {
      for (const p of b.paragraphs ?? []) {
        if (typeof p === 'string') rows.push({ value_key: p });
        else
          rows.push({
            value_key: p.valueKey ?? null,
            label_key: p.labelKey ?? null,
            href: p.href ?? null,
            external: p.external ?? 0,
          });
      }
      break;
    }
    case 'specs': {
      for (const r of b.rows ?? []) {
        rows.push({
          label_key: r.labelKey ?? null,
          label_text: r.labelText ?? null,
          value_key: r.valueKey ?? null,
          value_text: r.valueText ?? null,
        });
      }
      break;
    }
    case 'links':
    case 'hero':
    case 'cta': {
      for (const l of b.links ?? []) {
        rows.push({
          label_key: l.labelKey ?? null,
          label_text: l.labelText ?? null,
          href: l.href ?? null,
          external: l.external ?? 0,
          auto_download: l.downloadAuto ?? null,
        });
      }
      break;
    }
    case 'download': {
      rows.push({ label_key: b.labelKey ?? null, href: b.href ?? null });
      break;
    }
    case 'download-widget': {
      for (const o of b.options ?? []) {
        rows.push({ label_key: o.labelKey ?? null, label_text: o.labelText ?? null, href: o.href ?? null });
      }
      break;
    }
    case 'back': {
      rows.push({ label_key: b.labelKey ?? null, href: b.href ?? null });
      break;
    }
    case 'stack-line': {
      rows.push({ value_key: b.valueKey ?? null });
      break;
    }
    default:
      break;
  }
  return rows;
}

function emitBlocks(target, section, blocks) {
  if (!blocks || !blocks.length) return;
  let sort = 0;
  for (const b of blocks) {
    sort += 10;
    insert('blocks', blockRow(target, section, sort, b));
    let itemSort = 0;
    for (const item of blockItems(b)) {
      itemSort += 10;
      insert('block_items', {
        block_id: { raw: `(SELECT id FROM blocks WHERE target = ${q(target)} AND section = ${q(section)} AND sort = ${sort})` },
        sort: itemSort,
        label_key: item.label_key ?? null,
        label_text: item.label_text ?? null,
        value_key: item.value_key ?? null,
        value_text: item.value_text ?? null,
        href: item.href ?? null,
        external: item.external ?? 0,
        auto_download: item.auto_download ?? null,
      });
    }
  }
}

// ---------------------------------------------------------------------------
// 4. 主流程
// ---------------------------------------------------------------------------

async function main() {
  const strings = await loadStrings();
  collectKeys();
  validateContent();
  const { missing, gaps } = reportMissing(strings);

  say('-- 由 scripts/gen-seed.mjs 生成，请勿手工编辑。');
  say('-- 来源：seed/*.mjs + README/locales/*.json');
  say('');

  // 清空（顺序遵守外键）
  for (const t of [
    'block_items',
    'blocks',
    'stack_items',
    'stack_groups',
    'nav_links',
    'nav_groups',
    'projects',
    'pages',
    'strings',
    'locales',
  ]) {
    say(`DELETE FROM ${t};`);
  }
  say('');

  // locales
  for (const l of siteData.locales) insert('locales', { lang: l.lang, label: l.label, sort: l.sort });

  // strings
  let stringCount = 0;
  const sortedKeys = Object.keys(strings).sort();
  for (const key of sortedKeys) {
    for (const lang of LANGS) {
      const value = strings[key][lang];
      if (typeof value !== 'string') continue;
      insert('strings', { key, lang, value });
      stringCount += 1;
    }
  }

  // pages
  for (const p of staticPageRows) {
    insert('pages', {
      slug: p.slug,
      kind: p.kind,
      css: p.css,
      title_key: p.titleKey,
      sort: p.sort,
    });
  }
  for (const p of projects) {
    if (!p.detailPage || !p.page) continue;
    insert('pages', {
      slug: p.slug,
      kind: 'detail',
      css: p.page.css,
      title_key: p.page.titleKey,
      sort: p.page.sort,
    });
  }

  // projects
  for (const p of projects) {
    insert('projects', {
      slug: p.slug,
      title_key: p.titleKey,
      tagline_key: p.taglineKey,
      category: p.category,
      status: p.status,
      show_in_index: p.showInIndex ? 1 : 0,
      index_sort: p.indexSort ?? 0,
      home_sort: p.homeSort ?? null,
      bento_wide: p.bento?.wide ? 1 : 0,
      bento_theme: p.bento?.theme ?? 'auto',
      bento_short: p.bento?.short ? 1 : 0,
      cover_dark: p.bento?.coverDark ?? null,
      cover_light: p.bento?.coverLight ?? null,
      cover_webp: p.bento?.webp ?? null,
      cover_width: p.bento?.width ?? null,
      cover_height: p.bento?.height ?? null,
      repo_url: p.repoUrl ?? null,
      releases_url: p.releasesUrl ?? null,
      detail_page: p.detailPage ? 1 : 0,
    });
  }

  // blocks —— 静态页
  for (const { target, blocks } of staticPages) emitBlocks(target, 'page', blocks);

  // blocks —— 项目（首页卡片 / 索引卡片 / 详情）
  for (const p of projects) {
    emitBlocks(p.slug, 'home-card', p.homeCard);
    emitBlocks(p.slug, 'card', p.card);
    emitBlocks(p.slug, 'detail', p.detail);
  }

  // stack
  let groupSort = 0;
  for (const g of siteData.stack) {
    groupSort += 10;
    insert('stack_groups', { slug: g.slug, title_key: g.titleKey, sort: groupSort, wide: g.wide ? 1 : 0 });
    let itemSort = 0;
    for (const item of g.items) {
      itemSort += 10;
      insert('stack_items', { group_slug: g.slug, sort: itemSort, name: item.name, icon_url: item.icon });
    }
  }

  // nav
  let navSort = 0;
  for (const l of siteData.nav.top) {
    navSort += 10;
    insert('nav_links', {
      group_slug: 'top',
      sort: navSort,
      label_key: l.labelKey ?? null,
      label_text: l.labelText ?? null,
      href: l.href,
      external: l.external ?? 0,
      big: 0,
      top: 1,
    });
  }
  navSort = 0;
  for (const l of siteData.nav.big) {
    navSort += 10;
    insert('nav_links', {
      group_slug: 'big',
      sort: navSort,
      label_key: l.labelKey ?? null,
      label_text: l.labelText ?? null,
      href: l.href,
      external: l.external ?? 0,
      big: 1,
      top: 0,
    });
  }
  let gSort = 0;
  for (const g of siteData.nav.groups) {
    gSort += 10;
    insert('nav_groups', { slug: g.slug, title_key: g.titleKey, sort: gSort });
    let lSort = 0;
    for (const l of g.links) {
      lSort += 10;
      insert('nav_links', {
        group_slug: g.slug,
        sort: lSort,
        label_key: l.labelKey ?? null,
        label_text: l.labelText ?? null,
        href: l.href,
        external: l.external ?? 0,
        big: 0,
        top: 0,
      });
    }
  }

  // 内容版本：由「去掉版本行之后的所有 SQL」算指纹，
  // 内容不变则版本不变（git 无噪音），内容一改版本就变（Worker 缓存失效）
  const fingerprint = (() => {
    let hash = 0x811c9dc5;
    const text = lines.join('\n');
    for (let i = 0; i < text.length; i += 1) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    return (hash >>> 0).toString(36);
  })();

  say('');
  say(`INSERT INTO meta (key, value) VALUES ('content_version', ${q(fingerprint)})`);
  say('  ON CONFLICT(key) DO UPDATE SET value = excluded.value;');

  await writeFile(OUT, lines.join('\n') + '\n', 'utf8');

  // ---- 报告 ----
  console.log(`✓ ${path.relative(ROOT, OUT)}`);
  console.log(
    `  locales ${siteData.locales.length} · strings ${stringCount} · pages ${staticPageRows.length + projects.filter((p) => p.detailPage).length} · projects ${projects.length} · 语句 ${lines.length}`,
  );
  console.log(`  content_version ${fingerprint}`);
  if (missing.length) {
    console.warn(`\n! ${missing.length} 个被引用但 ${FALLBACK_LANG} 里不存在的 key：`);
    for (const m of missing.slice(0, 40)) console.warn(`  - ${m.key}  (${m.where})`);
    if (missing.length > 40) console.warn(`  … 还有 ${missing.length - 40} 个`);
  }
  if (gaps.length) {
    console.warn(`\n! ${gaps.length} 个 key 缺部分翻译：`);
    for (const g of gaps.slice(0, 20)) console.warn(`  - ${g.key}  缺 ${g.missingLangs.join(', ')}`);
    if (gaps.length > 20) console.warn(`  … 还有 ${gaps.length - 20} 个`);
  }
  if (!missing.length && !gaps.length) console.log('  所有引用 key 均已覆盖 en + zh-Hans');
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
