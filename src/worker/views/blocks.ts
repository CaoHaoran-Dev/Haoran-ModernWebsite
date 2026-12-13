/**
 * views/blocks.ts — 区块渲染
 *
 * 输入是 lib/site.ts 组装好的 SiteContent，不再自己查库。
 * 每种 kind 对应一种布局原语；未知 kind 在构建期就被 gen-seed 拦掉，
 * 这里保留兜底只是防御性代码。
 */

import type { Block, BlockItemRow, CommentWithUser, ProjectRow, UserRow } from '../db/types';
import { esc, linkAttrs, safeHref } from '../lib/html';
import { blockKey, type SiteContent } from '../lib/site';
import type { Translator } from '../types';
import { renderCommentsSection } from './comments-section';

/** 渲染上下文：站点内容 + 当前路径（+ 评论页的实时数据与登录用户） */
export interface RenderContext {
  site: SiteContent;
  path: string;
  comments?: { rows: CommentWithUser[]; count: number; siteKey: string | null };
  user?: UserRow | null;
  authError?: string | null;
}

const labelOf = (t: Translator, item: BlockItemRow): string =>
  item.label_key ? t(item.label_key) : (item.label_text ?? '');

const valueOf = (t: Translator, item: BlockItemRow): string =>
  item.value_key ? t(item.value_key) : (item.value_text ?? '');

const headingOf = (t: Translator, block: Block): string =>
  block.heading_key ? t(block.heading_key) : (block.heading_text ?? '');

const eyebrowOf = (t: Translator, block: Block): string => (block.eyebrow_key ? t(block.eyebrow_key) : '');

const subheadOf = (t: Translator, block: Block): string => (block.subhead_key ? t(block.subhead_key) : '');

const taglineOf = (t: Translator, block: Block): string => (block.tagline_key ? t(block.tagline_key) : '');

export function renderBlocks(ctx: RenderContext, blocks: Block[]): string {
  return blocks.map((block) => renderBlock(ctx, block)).join('\n');
}

export function renderBlock(ctx: RenderContext, block: Block): string {
  const t = ctx.site.t;

  switch (block.kind) {
    case 'hero': {
      const links = block.items
        .map((item, index) => {
          const cls = index === 0 ? 'btn-primary' : 'btn-secondary';
          return `<a class="${cls}" href="${esc(safeHref(item.href))}"${linkAttrs(item.external)}>${esc(
            labelOf(t, item),
          )}</a>`;
        })
        .join('\n        ');
      const eyebrow = eyebrowOf(t, block);
      const subhead = subheadOf(t, block);
      return `<section class="hero">
  <div class="hero-inner">
    ${eyebrow ? `<div class="eyebrow">${esc(eyebrow)}</div>` : ''}
    <h1>${esc(headingOf(t, block))}</h1>
    ${subhead ? `<p class="subhead">${esc(subhead)}</p>` : ''}
    <div class="hero-links">
        ${links}
    </div>
  </div>
</section>`;
    }

    case 'header': {
      const eyebrow = eyebrowOf(t, block);
      const subhead = subheadOf(t, block);
      return `<div class="section-header">
      ${eyebrow ? `<div class="eyebrow">${esc(eyebrow)}</div>` : ''}
      <h2>${esc(headingOf(t, block))}</h2>
      ${subhead ? `<p class="subhead">${esc(subhead)}</p>` : ''}
    </div>`;
    }

    case 'detail-hero': {
      const eyebrow = eyebrowOf(t, block);
      const tagline = taglineOf(t, block);
      return `<section class="detail-hero">
  ${eyebrow ? `<div class="eyebrow">${esc(eyebrow)}</div>` : ''}
  <h1>${esc(headingOf(t, block))}</h1>
  ${tagline ? `<p class="tagline">${esc(tagline)}</p>` : ''}
</section>`;
    }

    case 'back': {
      const item = block.items[0];
      if (!item) return '';
      return `<a class="back-link glass" href="${esc(safeHref(item.href))}">${esc(labelOf(t, item))}</a>`;
    }

    case 'prose': {
      const heading = headingOf(t, block);
      const body = block.items
        .map((item) => {
          const text = esc(valueOf(t, item));
          if (!item.href) return `<p>${text}</p>`;
          return `<p><span>${text}</span> <a class="glass" href="${esc(safeHref(item.href))}"${linkAttrs(
            item.external,
          )}>${esc(labelOf(t, item))}</a></p>`;
        })
        .join('\n');
      return `${heading ? `<h2>${esc(heading)}</h2>` : ''}
${body}`;
    }

    case 'specs': {
      const heading = headingOf(t, block);
      const rows = block.items
        .map(
          (item) =>
            `<div class="row"><span class="label">${esc(labelOf(t, item))}</span><span class="value">${esc(
              valueOf(t, item),
            )}</span></div>`,
        )
        .join('\n      ');
      return `${heading ? `<h2>${esc(heading)}</h2>` : ''}
<div class="detail-specs glass">
      ${rows}
</div>`.trim();
    }

    case 'links': {
      const heading = headingOf(t, block);
      const anchors = block.items
        .map(
          (item) =>
            `<a class="glass" href="${esc(safeHref(item.href))}"${linkAttrs(item.external)}>${esc(
              labelOf(t, item),
            )}</a>`,
        )
        .join('<br>\n');
      return `${heading ? `<h2>${esc(heading)}</h2>` : ''}
<div class="detail-links">
${anchors}
</div>`.trim();
    }

    case 'stack-line': {
      const item = block.items[0];
      return item ? `<p class="stack">${esc(valueOf(t, item))}</p>` : '';
    }

    case 'download': {
      const heading = headingOf(t, block);
      const item = block.items[0];
      if (!item) return '';
      const note = block.note_key ? t(block.note_key) : '';
      return `${heading ? `<h2>${esc(heading)}</h2>` : ''}
<div class="download-row glass">
  <a class="btn-primary glass" href="${esc(safeHref(item.href))}"${linkAttrs(item.external)}>${esc(
    labelOf(t, item),
  )}</a>
  ${note ? `<span class="download-note">${esc(note)}</span>` : ''}
</div>`.trim();
    }

    case 'download-widget':
      return renderDownloadWidget(ctx, block);

    case 'stack':
      return renderStackSection(ctx, block);

    case 'projects-bento':
      return renderBentoSection(ctx, block);

    case 'project-list':
      return renderProjectList(ctx);

    case 'cta': {
      const heading = headingOf(t, block);
      const subhead = subheadOf(t, block);
      const link = block.items[0];
      const button = link
        ? `<a class="btn-primary" href="${esc(safeHref(link.href))}"${linkAttrs(link.external)}>${esc(
            labelOf(t, link),
          )}</a>`
        : '';
      return `<section class="section alt" id="about">
  <div class="section-inner">
    ${heading ? `<h2>${esc(heading)}</h2>` : ''}
    ${subhead ? `<p>${esc(subhead)}</p>` : ''}
    ${button}
  </div>
</section>`;
    }

    case 'comments':
      return renderCommentsSection({
        t,
        lang: ctx.site.lang,
        path: ctx.path,
        rows: ctx.comments?.rows ?? [],
        count: ctx.comments?.count ?? 0,
        siteKey: ctx.comments?.siteKey ?? null,
        user: ctx.user ?? null,
        authError: ctx.authError ?? null,
      });

    default: {
      // gen-seed 会在构建期拒绝未知 kind，这里只做防御
      console.warn(`未知区块类型：${String((block as { kind?: string }).kind)}`);
      return '';
    }
  }
}

// ---------------------------------------------------------------------------
// 复合区块
// ---------------------------------------------------------------------------

function renderDownloadWidget(ctx: RenderContext, block: Block): string {
  const t = ctx.site.t;
  const heading = headingOf(t, block);
  const widget = block.widget ?? 'download';
  const mainId = `${widget}-dl`;
  const textId = `${widget}-dl-text`;
  const selectId = `${widget}-select`;
  const fallback = safeHref(block.fallback_href ?? block.items[0]?.href ?? '#');

  const options = block.items
    .map((item) => `<option value="${esc(safeHref(item.href))}">${esc(labelOf(t, item))}</option>`)
    .join('\n          ');

  return `<div class="download-heading" style="font-weight:600;font-size:16px;margin-bottom:16px">${esc(
    heading,
  )}</div>
<div class="download-container" data-download-widget="${esc(widget)}" data-fallback="${esc(fallback)}">
  <div class="split-download-group">
    <a class="btn-primary split-btn-main" id="${esc(mainId)}" href="${esc(fallback)}">
      <span id="${esc(textId)}">${esc(t('common.download'))}</span>
    </a>
    <div class="split-btn-dropdown">
      <select id="${esc(selectId)}" class="native-select" aria-label="${esc(t('common.chooseArch'))}">
        <option value="" disabled selected>${esc(t('common.chooseArch'))}</option>
        ${options}
      </select>
    </div>
  </div>
</div>`;
}

function renderStackSection(ctx: RenderContext, block: Block): string {
  const t = ctx.site.t;
  const heading = headingOf(t, block);

  const cards = ctx.site.stack
    .map(({ group, items }) => {
      const wide = group.wide === 1;
      const cardClass = wide ? 'bento-card span-2 auto-theme' : 'bento-card auto-theme short-card';
      const innerClass = wide ? 'bento-inner span-2-inner' : 'bento-inner';
      const pills = items
        .map(
          (item) =>
            `<span class="stack-pill"><img src="${esc(
              item.icon_url ?? '',
            )}" alt="${esc(item.name)}" loading="lazy">${esc(item.name)}</span>`,
        )
        .join('\n          ');
      return `<div class="${cardClass}">
      <div class="${innerClass}">
        <div class="bento-content">
          <h3>${esc(t(group.title_key))}</h3>
        </div>
        <div class="stack-grid">
          ${pills}
        </div>
      </div>
    </div>`;
    })
    .join('\n\n    ');

  return `<section class="section" id="stack">
  <div class="section-title-wrap">
    <div class="section-inner">
      <div class="section-header">
        ${heading ? `<h2>${esc(heading)}</h2>` : ''}
      </div>
    </div>
  </div>

  <div class="bento-grid">
    ${cards}
  </div>
</section>`;
}

function renderBentoSection(ctx: RenderContext, block: Block): string {
  const t = ctx.site.t;
  const heading = headingOf(t, block);
  const cards = ctx.site.homeProjects.map((project) => renderBentoCard(ctx, project)).join('\n\n    ');

  return `<section class="section" id="featured">
  <div class="section-title-wrap">
    <div class="section-inner">
      <div class="section-header">
        ${heading ? `<h2>${esc(heading)}</h2>` : ''}
      </div>
    </div>
  </div>

  <div class="bento-grid">
    ${cards}
  </div>
</section>`;
}

function renderBentoCard(ctx: RenderContext, project: ProjectRow): string {
  const t = ctx.site.t;
  const theme = project.bento_theme;
  const classes = ['bento-card'];
  if (project.bento_wide === 1) classes.push('span-2');
  if (theme === 'navy') classes.push('force-navy');
  else if (theme === 'light') classes.push('force-light');
  else classes.push('auto-theme');
  if (project.bento_short === 1) classes.push('short-card');

  const innerClass = project.bento_wide === 1 ? 'bento-inner span-2-inner' : 'bento-inner';
  const secondaryClass = theme === 'navy' ? 'btn-secondary-dark' : 'btn-secondary';
  const cover = project.cover_dark ?? project.cover_light;

  const blocks = ctx.site.blocks.get(blockKey('home-card', project.slug)) ?? [];
  const links = blocks.flatMap((block) => block.items);

  const linksHTML = links
    .map((item, index) => {
      const cls = index === 0 ? 'btn-primary' : secondaryClass;
      const auto = item.auto_download ? ` data-download-auto="${esc(item.auto_download)}"` : '';
      return `<a class="${cls}" href="${esc(safeHref(item.href))}"${auto}${linkAttrs(item.external)}>${esc(
        labelOf(t, item),
      )}</a>`;
    })
    .join('\n            ');

  const glow = theme === 'navy' ? '\n      <div class="glow-light"></div>' : '';
  const image = cover
    ? `
        <div class="bento-image">
          <picture>
            ${project.cover_webp ? `<source type="image/webp" srcset="/${esc(project.cover_webp)}">` : ''}
            <img src="/${esc(cover)}" alt="${esc(t(project.title_key))} UI" loading="lazy" decoding="async"${
              project.cover_width && project.cover_height
                ? ` width="${project.cover_width}" height="${project.cover_height}"`
                : ''
            }>
          </picture>
        </div>`
    : '';

  return `<div class="${classes.join(' ')}">${glow}
      <div class="${innerClass}">
        <div class="bento-content">
          <h3>${esc(t(project.title_key))}</h3>
          <p class="tagline">${esc(t(project.tagline_key))}</p>
          <div class="bento-links">
            ${linksHTML}
          </div>
        </div>${image}
      </div>
    </div>`;
}

function renderProjectList(ctx: RenderContext): string {
  const t = ctx.site.t;

  const articles = ctx.site.indexProjects
    .map((project) => {
      const blocks = ctx.site.blocks.get(blockKey('card', project.slug)) ?? [];
      const body = blocks
        .map((block) => {
          switch (block.kind) {
            case 'prose':
              return block.items.map((item) => `<p>${esc(valueOf(t, item))}</p>`).join('\n          ');
            case 'stack-line': {
              const item = block.items[0];
              return item ? `<p class="stack">${esc(valueOf(t, item))}</p>` : '';
            }
            case 'links':
              return `<div class="links">
            ${block.items
              .map(
                (item) =>
                  `<a class="glass" href="${esc(safeHref(item.href))}"${linkAttrs(item.external)}>${esc(
                    labelOf(t, item),
                  )}</a>`,
              )
              .join('\n            ')}
          </div>`;
            default:
              return '';
          }
        })
        .join('\n          ');

      return `<div class="glass-project glass">
      <article class="project">
        <div class="project-meta">
          <h3>${esc(t(project.title_key))}</h3>
          <p class="tagline">${esc(t(project.tagline_key))}</p>
        </div>
        <div class="project-body">
          ${body}
        </div>
      </article>
    </div>`;
    })
    .join('\n\n    ');

  return articles;
}
