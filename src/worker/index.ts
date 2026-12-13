/**
 * index.ts — Worker 入口
 *
 * 一次请求的固定成本：
 *   1. getSiteMeta：版本 + 语言列表（两条极小查询，一次 batch）
 *   2. getSite：内容缓存命中则零查询；版本变了才重新批量加载
 *   3. 页面渲染（纯内存）
 *   4. 评论页额外一次 batch（列表 + 总数）
 *
 * 评论接口不读内容缓存，永远直写 D1。
 */

import { Hono } from 'hono';
import { loginHandler, logoutHandler, registerHandler } from './routes/auth-api';
import {
  createCommentHandler,
  deleteCommentHandler,
  listCommentsHandler,
} from './routes/comments-api';
import {
  healthResponse,
  notFoundResponse,
  robotsResponse,
  servePage,
  sitemapResponse,
} from './routes/pages';
import { detectLang, normalizePath } from './lib/i18n';
import { getSite, getSiteMeta, type SiteContent } from './lib/site';
import type { AppEnv } from './types';
import { renderErrorPage } from './views/pages';

const app = new Hono<AppEnv>();

const FALLBACK_500 = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>500</title></head>
<body style="font-family:system-ui,-apple-system,sans-serif;padding:64px 22px;text-align:center;">
  <h1 style="font-size:40px;margin-bottom:12px;">500</h1>
  <p style="color:#6E6E73;margin-bottom:24px;">Site temporarily unavailable.</p>
  <a href="/" style="color:#0071E3;">Back home</a>
</body>
</html>`;

// ---------------------------------------------------------------------------
// 中间件：解析语言 → 加载内容 → 放进上下文
// ---------------------------------------------------------------------------
app.use('*', async (c, next) => {
  const url = new URL(c.req.url);
  const meta = await getSiteMeta(c.env.DB);
  const { lang, fromQuery } = detectLang(c.req.raw, url, meta.langs);

  // ?lang=xx 写 cookie 后 302 回原地址，保持 URL 干净
  if (fromQuery) {
    const target = new URL(url.toString());
    target.searchParams.delete('lang');
    const location = `${target.pathname}${target.search}${target.hash}`;
    return new Response(null, {
      status: 302,
      headers: {
        Location: location,
        'Set-Cookie': `lang=${encodeURIComponent(lang)}; Path=/; Max-Age=31536000; SameSite=Lax`,
        'Cache-Control': 'no-store',
      },
    });
  }

  const site = await getSite(c.env.DB, lang, meta.version);
  c.set('lang', lang);
  c.set('path', normalizePath(url.pathname));
  c.set('site', site);

  await next();
});

// ---------------------------------------------------------------------------
// 账号（普通 HTML 表单 → 302，不依赖前端 JS）
// ---------------------------------------------------------------------------
app.post('/auth/register', registerHandler);
app.post('/auth/login', loginHandler);
app.get('/auth/logout', logoutHandler);

// ---------------------------------------------------------------------------
// API
// ---------------------------------------------------------------------------
app.get('/api/health', healthResponse);
app.get('/api/comments', listCommentsHandler);
app.post('/api/comments', createCommentHandler);
app.delete('/api/comments/:id', deleteCommentHandler);

// ---------------------------------------------------------------------------
// SEO
// ---------------------------------------------------------------------------
app.get('/sitemap.xml', sitemapResponse);
app.get('/robots.txt', robotsResponse);

// ---------------------------------------------------------------------------
// 页面（catch-all，避免 trailing slash 重复注册）
// ---------------------------------------------------------------------------
app.get('*', servePage);

app.notFound(async (c) => notFoundResponse(c));

app.onError(async (err, c) => {
  console.error('请求失败', err);

  const lang = c.get('lang') ?? 'en';
  const path = c.get('path') ?? '/';
  const origin = c.env.SITE_ORIGIN || new URL(c.req.url).origin;

  let site: SiteContent | undefined = c.get('site');
  if (!site) {
    try {
      site = await getSite(c.env.DB, lang);
    } catch {
      // 数据库都不可用时退化成静态兜底页
      return new Response(FALLBACK_500, {
        status: 500,
        headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
      });
    }
  }

  const html = renderErrorPage({ ctx: { site, path }, origin, status: 500 });
  return c.html(html, 500);
});

export default app;
