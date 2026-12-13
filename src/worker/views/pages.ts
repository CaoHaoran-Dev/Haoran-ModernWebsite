/**
 * views/pages.ts — 页面装配
 *
 * 每种页面类型的差异只在于：取哪些区块、外面套什么壳、<head> 里加什么。
 * 数据全部来自 SiteContent，这里不再查询任何东西。
 */

import type { Block, PageRow } from '../db/types';
import { esc } from '../lib/html';
import { blockKey, type SiteContent } from '../lib/site';
import { renderBlock, renderBlocks, type RenderContext } from './blocks';
import { renderDocument, renderFooter, renderNav } from './layout';

const BASE_SCRIPTS = ['reveal.js', 'nav.js', 'download.js'];

/** 没有封面图时，用首页主视觉做社交预览兜底 */
const DEFAULT_OG_IMAGE = 'assets/images/RunProcessDemo-Dark.png';

export interface PageRenderInput {
  ctx: RenderContext;
  page: PageRow;
  /** 站点绝对地址，用于 canonical / og:url */
  origin: string;
}

interface ShellOptions {
  css?: string[];
  scripts?: string[];
  head?: string;
  description?: string;
  image?: string;
  noindex?: boolean;
}

function ogImage(origin: string, cover?: string | null): string {
  return `${origin}/${(cover ?? DEFAULT_OG_IMAGE).replace(/^\//, '')}`;
}

function pageBlocks(site: SiteContent, page: PageRow): Block[] {
  return site.blocks.get(blockKey('page', page.slug)) ?? [];
}

function shell(input: PageRenderInput, body: string, options: ShellOptions = {}): string {
  const { ctx, page, origin } = input;
  return renderDocument({
    lang: ctx.site.lang,
    origin,
    path: ctx.path,
    title: ctx.site.t(page.title_key),
    description: options.description,
    image: options.image,
    css: options.css ?? [page.css],
    nav: renderNav(ctx.site.nav, ctx.path),
    footer: renderFooter(ctx.site.t, ctx.site.lang, new Date().getUTCFullYear()),
    body,
    scripts: options.scripts ?? BASE_SCRIPTS,
    head: options.head,
    noindex: options.noindex,
  });
}

export function renderPage(input: PageRenderInput): string {
  switch (input.page.kind) {
    case 'home':
      return renderHome(input);
    case 'index':
      return renderProjectsIndex(input);
    case 'about':
      return renderAbout(input);
    case 'comments':
      return renderCommentsPage(input);
    case 'detail':
      return renderDetail(input);
    default:
      throw new Error(`未知页面类型：${input.page.kind}`);
  }
}

// ---------------------------------------------------------------------------
// 首页
// ---------------------------------------------------------------------------

function renderHome(input: PageRenderInput): string {
  const { ctx } = input;
  const blocks = pageBlocks(ctx.site, input.page);
  const cover = ctx.site.homeProjects.find((project) => project.cover_dark ?? project.cover_light);

  return shell(input, renderBlocks(ctx, blocks), {
    description: ctx.site.t('home.subhead'),
    image: ogImage(input.origin, cover?.cover_dark ?? cover?.cover_light),
  });
}

// ---------------------------------------------------------------------------
// /projects/ 索引
// ---------------------------------------------------------------------------

function renderProjectsIndex(input: PageRenderInput): string {
  const { ctx } = input;
  const blocks = pageBlocks(ctx.site, input.page);
  const body = `<section class="section" style="border-top:none;">
  <div class="section-inner">
    ${renderBlocks(ctx, blocks)}
  </div>
</section>`;

  return shell(input, body, {
    description: ctx.site.t('projects.subhead'),
    image: ogImage(input.origin),
  });
}

// ---------------------------------------------------------------------------
// 详情页 / 关于页：detail-hero 在 .detail-body 之外
// ---------------------------------------------------------------------------

function renderDetailLike(input: PageRenderInput, blocks: Block[], description: string, image: string): string {
  const { ctx } = input;
  const hero = blocks.filter((block) => block.kind === 'detail-hero');
  const rest = blocks.filter((block) => block.kind !== 'detail-hero');

  const body = `${hero.map((block) => renderBlock(ctx, block)).join('\n')}
<div class="detail-body">
${renderBlocks(ctx, rest)}
</div>`;

  return shell(input, body, { description, image });
}

function renderAbout(input: PageRenderInput): string {
  const { ctx } = input;
  return renderDetailLike(
    input,
    pageBlocks(ctx.site, input.page),
    ctx.site.t('about.tagline'),
    ogImage(input.origin),
  );
}

function renderDetail(input: PageRenderInput): string {
  const { ctx, page, origin } = input;
  const project = ctx.site.projectsBySlug.get(page.slug);

  // pages 表只会在 detailPage=1 的项目上生成，这里防御性兜底
  if (!project) return renderErrorPage({ ctx, origin, status: 404 });

  return renderDetailLike(
    input,
    ctx.site.blocks.get(blockKey('detail', page.slug)) ?? [],
    ctx.site.t(project.tagline_key),
    ogImage(origin, project.cover_dark ?? project.cover_light),
  );
}

// ---------------------------------------------------------------------------
// 评论页
// ---------------------------------------------------------------------------

function renderCommentsPage(input: PageRenderInput): string {
  const { ctx } = input;
  const blocks = pageBlocks(ctx.site, input.page);
  const hero = blocks.filter((block) => block.kind === 'hero');
  const rest = blocks.filter((block) => block.kind !== 'hero');

  const body = `${hero.map((block) => renderBlock(ctx, block)).join('\n')}
<section class="section" style="max-width: 800px; margin: 0 auto; padding: 20px 22px;">
${renderBlocks(ctx, rest)}
</section>`;

  const siteKey = ctx.comments?.siteKey ?? null;

  return shell(input, body, {
    description: ctx.site.t('community.subhead'),
    image: ogImage(input.origin),
    css: [input.page.css, 'comments.css'],
    scripts: [...BASE_SCRIPTS, 'comments.js'],
    head: siteKey
      ? '<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" defer></script>'
      : undefined,
  });
}

// ---------------------------------------------------------------------------
// 404 / 错误页
// ---------------------------------------------------------------------------

export function renderErrorPage(input: {
  ctx: RenderContext;
  origin: string;
  status: number;
}): string {
  const { ctx, origin, status } = input;
  const t = ctx.site.t;
  const title = status === 404 ? t('error.title') : `Error ${status}`;
  const message = status === 404 ? t('error.notFound') : t('comments.form.error.generic');

  const body = `<section class="detail-hero">
  <div class="eyebrow">${esc(String(status))}</div>
  <h1>${esc(title)}</h1>
  <p class="tagline">${esc(message)}</p>
</section>
<div class="detail-body" style="text-align:center;">
  <a class="btn-primary" href="/">${esc(t('error.back'))}</a>
</div>`;

  return renderDocument({
    lang: ctx.site.lang,
    origin,
    path: ctx.path,
    title: `${title} — Haoran Cao`,
    css: ['main.css'],
    nav: renderNav(ctx.site.nav, ctx.path),
    footer: renderFooter(t, ctx.site.lang, new Date().getUTCFullYear()),
    body,
    scripts: BASE_SCRIPTS,
    noindex: true,
  });
}
