import type { NavModel } from '../lib/site';
import type { Translator } from '../types';

export interface DocOptions {
  lang: string;
  /** 站点绝对地址，用于 canonical / og:url */
  origin: string;
  /** 当前归一化路径 */
  path: string;
  title: string;
  description?: string;
  /** 社交预览图（绝对地址） */
  image?: string;
  /** public/assets/css 下的文件名 */
  css: string[];
  nav: string;
  footer: string;
  body: string;
  /** public/assets/js 下的文件名（ESM） */
  scripts?: string[];
  head?: string;
  noindex?: boolean;
}

export function renderDocument(o: DocOptions): string {
  const canonical = `${o.origin}${o.path}`;
  const alternates = [
    `<link rel="alternate" hreflang="en" href="${o.origin}${o.path}?lang=en">`,
    `<link rel="alternate" hreflang="zh-Hans" href="${o.origin}${o.path}?lang=zh-Hans">`,
    `<link rel="alternate" hreflang="x-default" href="${canonical}">`,
  ].join('\n');

  const cssLinks = o.css
    .map((file) => `<link rel="stylesheet" href="/assets/css/${file}">`)
    .join('\n');

  const scripts = (o.scripts ?? [])
    .map((file) => `<script type="module" src="/assets/js/${file}"></script>`)
    .join('\n');

  const description = o.description
    ? `<meta name="description" content="${o.description}">
<meta property="og:description" content="${o.description}">`
    : '';

  const image = o.image
    ? `<meta property="og:image" content="${o.image}">
<meta name="twitter:image" content="${o.image}">`
    : '';

  return `<!DOCTYPE html>
<html lang="${o.lang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${o.title}</title>
${description}
${image}
${o.noindex ? '<meta name="robots" content="noindex">' : ''}
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/assets/images/app-icon-180.png">
<link rel="canonical" href="${canonical}">
${alternates}
<meta property="og:type" content="website">
<meta property="og:site_name" content="Haoran Cao">
<meta property="og:title" content="${o.title}">
<meta property="og:url" content="${canonical}">
<meta name="twitter:card" content="summary_large_image">
${cssLinks}
${o.head ?? ''}
</head>
<body>
${o.nav}
${o.body}
${o.footer}
${scripts}
</body>
</html>
`;
}

// ---------------------------------------------------------------------------
// 导航
// ---------------------------------------------------------------------------

export function renderNav(nav: NavModel, path: string): string {
  const isProjects = path.startsWith('/projects/');
  const isAbout = path.startsWith('/about/');

  const topHTML = nav.top
    .map((link) => {
      const active =
        (isProjects && link.href.startsWith('/projects')) || (isAbout && link.href.startsWith('/about'))
          ? ' class="active"'
          : '';
      const ext = link.external ? ' target="_blank" rel="noopener"' : '';
      return `<a href="${link.href}"${active}${ext}>${link.label}</a>`;
    })
    .join('');

  const bigHTML = nav.big
    .map((link) => `<a class="mega-item" href="${link.href}">${link.label}</a>`)
    .join('');

  const colsHTML = nav.groups
    .map(
      (group) => `<div class="mega-col">
          <div class="mega-col-title">${group.title}</div>
          <ul>${group.links
            .map(
              (link) =>
                `<li><a href="${link.href}"${link.external ? ' target="_blank" rel="noopener"' : ''}>${link.label}</a></li>`,
            )
            .join('')}</ul>
        </div>`,
    )
    .join('');

  const drawerBigHTML = nav.big
    .map((link) => `<a href="${link.href}">${link.label}</a>`)
    .join('');

  const drawerColsHTML = nav.groups
    .map(
      (group) => `<div class="drawer-group">
          <div class="drawer-group-title">${group.title}</div>
          <ul>${group.links
            .map(
              (link) =>
                `<li><a href="${link.href}"${link.external ? ' target="_blank" rel="noopener"' : ''}>${link.label}</a></li>`,
            )
            .join('')}</ul>
        </div>`,
    )
    .join('');

  return `<div class="nav-shell">
  <header class="global-nav">
    <div class="global-nav-inner">
      <a href="/" class="brand">${nav.brand}</a>
      <nav class="desktop-nav">${topHTML}</nav>
      <button class="nav-burger" aria-label="${nav.menu}" aria-expanded="false" aria-controls="site-drawer">
        <span></span><span></span>
      </button>
    </div>
  </header>
</div>
<div class="nav-dropdown">
  <div class="nav-dropdown-wrap">
    <div class="nav-dropdown-inner">
      <div class="mega-eyebrow">${nav.explore}</div>
      <div class="mega-heading">${nav.allProjects}</div>
      <div class="mega-grid">
        <div class="mega-big">${bigHTML}</div>
        <div class="mega-cols">${colsHTML}</div>
      </div>
    </div>
  </div>
</div>
<div class="nav-backdrop"></div>
<div class="mobile-drawer" id="site-drawer">
  <div class="mobile-drawer-body">
    <div class="drawer-big">${drawerBigHTML}</div>
    <div class="drawer-cols">${drawerColsHTML}</div>
  </div>
</div>`;
}

// ---------------------------------------------------------------------------
// 页脚
// ---------------------------------------------------------------------------

export function renderFooter(t: Translator, lang: string, year: number): string {
  const langs: { code: string; labelKey: string }[] = [
    { code: 'en', labelKey: 'footer.english' },
    { code: 'zh-Hans', labelKey: 'footer.chinese' },
  ];

  const langHTML = langs
    .map(
      (item, index) =>
        `${index > 0 ? '<span class="lang-sep">·</span>' : ''}<a href="?lang=${item.code}"${
          item.code === lang ? ' class="active"' : ''
        }>${t(item.labelKey)}</a>`,
    )
    .join('');

  return `<footer class="site-footer">
  <p>${t('footer.rights', { year })}</p>
  <div class="footer-links">
    <a href="/comments/">${t('nav.community')}</a>
    <span class="lang-switch-footer">
      <span class="lang-label">${t('footer.language')}</span>
      ${langHTML}
    </span>
  </div>
</footer>`;
}
