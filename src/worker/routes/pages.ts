/**
 * routes/pages.ts — 页面路由（很薄：解析 slug → 取评论（仅评论页）→ 渲染 → 加缓存头）
 *
 * 内容全部来自中间件放进上下文的 SiteContent，所以这里没有任何 D1 内容查询。
 */

import type { Context } from 'hono';
import { loadComments } from '../db/comments';
import { matchesEtag, weakEtag } from '../lib/etag';
import { resolvePageSlug } from '../lib/i18n';
import { normalizeSiteKey, turnstileEnabled } from '../lib/security';
import { getSessionUser } from '../lib/session';
import type { AppEnv } from '../types';
import type { RenderContext } from '../views/blocks';
import { renderErrorPage, renderPage } from '../views/pages';

const CACHE_REVALIDATE = 'public, max-age=0, must-revalidate';

function originOf(c: Context<AppEnv>): string {
  const configured = c.env.SITE_ORIGIN;
  if (configured) return configured.replace(/\/$/, '');
  return new URL(c.req.url).origin;
}

export async function notFoundResponse(c: Context<AppEnv>): Promise<Response> {
  const html = renderErrorPage({ ctx: currentContext(c), origin: originOf(c), status: 404 });
  return c.body(html, 404, {
    'content-type': 'text/html; charset=utf-8',
    'cache-control': 'no-store',
    vary: 'Accept-Language, Cookie',
  });
}

function currentContext(c: Context<AppEnv>): RenderContext {
  return { site: c.get('site'), path: c.get('path') };
}

export async function servePage(c: Context<AppEnv>): Promise<Response> {
  const site = c.get('site');
  const path = c.get('path');
  const slug = resolvePageSlug(path);
  const page = slug ? site.pages.get(slug) : undefined;

  if (!page) return notFoundResponse(c);

  // 评论页随评论变化，不参与缓存协商
  const isComments = page.kind === 'comments';
  // ETag = 内容版本 + 部署版本 + 语言 + 路径。
  // 部署版本来自 Cloudflare 的 version_metadata：只改代码重新部署时，
  // 内容版本没变，但 ETag 会变，浏览器缓存不会继续吃到旧 HTML。
  const deployId = c.env.CF_VERSION_METADATA?.id ?? 'dev';
  const contentEtag = isComments ? null : weakEtag(`${site.version}.${deployId}`, site.lang, path);
  const baseHeaders: Record<string, string> = {
    'content-type': 'text/html; charset=utf-8',
    vary: 'Accept-Language, Cookie',
  };

  // 命中协商缓存时直接 304：不渲染、不查库
  if (contentEtag && matchesEtag(c.req.header('If-None-Match'), contentEtag)) {
    return c.body(null, 304, { ...baseHeaders, etag: contentEtag, 'cache-control': CACHE_REVALIDATE });
  }

  const ctx: RenderContext = { site, path };

  if (isComments) {
    const [comments, user] = await Promise.all([loadComments(c.env.DB, path), getSessionUser(c)]);
    // 只有 sitekey 和 secret 都配好才渲染组件，避免「组件报错、服务端还要求 token」
    const siteKey = turnstileEnabled(c.env.TURNSTILE_SITE_KEY, c.env.TURNSTILE_SECRET_KEY)
      ? normalizeSiteKey(c.env.TURNSTILE_SITE_KEY)
      : null;
    ctx.comments = { ...comments, siteKey };
    ctx.user = user;
    ctx.authError = c.req.query('auth') ?? null;
  }

  const html = renderPage({ ctx, page, origin: originOf(c) });

  if (contentEtag) {
    return c.body(html, 200, { ...baseHeaders, etag: contentEtag, 'cache-control': CACHE_REVALIDATE });
  }
  return c.body(html, 200, { ...baseHeaders, 'cache-control': 'no-store' });
}

// ---------------------------------------------------------------------------
// SEO
// ---------------------------------------------------------------------------

export async function sitemapResponse(c: Context<AppEnv>): Promise<Response> {
  const site = c.get('site');
  const origin = originOf(c);

  const urls = [...site.pages.values()]
    .sort((a, b) => a.sort - b.sort || a.slug.localeCompare(b.slug))
    .map((page) => {
      const path =
        page.kind === 'home' ? '/' : page.kind === 'detail' ? `/projects/${page.slug}/` : `/${page.slug}/`;
      return `  <url><loc>${origin}${path}</loc><changefreq>weekly</changefreq></url>`;
    });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`;

  return new Response(xml, {
    headers: {
      'content-type': 'application/xml; charset=utf-8',
      'cache-control': 'public, max-age=3600',
    },
  });
}

export async function robotsResponse(c: Context<AppEnv>): Promise<Response> {
  const origin = originOf(c);
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`, {
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600' },
  });
}

// ---------------------------------------------------------------------------
// 健康检查（诊断内容缓存状态）
// ---------------------------------------------------------------------------

export async function healthResponse(c: Context<AppEnv>): Promise<Response> {
  const site = c.get('site');
  return new Response(
    JSON.stringify({
      ok: true,
      lang: site.lang,
      path: c.get('path'),
      contentVersion: site.version,
      deployId: c.env.CF_VERSION_METADATA?.id ?? 'dev',
      locales: site.locales.map((locale) => locale.lang),
      pages: site.pages.size,
      projects: site.projects.length,
      blockGroups: site.blocks.size,
      strings: site.stringCount,
    }),
    { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } },
  );
}
