/**
 * routes/comments-api.ts — 评论 API
 *
 * 权限模型：只有登录用户能发，作者信息来自会话（不接受客户端传作者）；
 * 删帖允许「管理员账号」或 break-glass 的 ADMIN_TOKEN。
 */

import type { Context } from 'hono';
import {
  bumpRateLimit,
  getCommentPath,
  hideComment,
  insertComment,
  loadComments,
  pageExists,
} from '../db/comments';
import type { CommentRow, CommentWithUser, UserRow } from '../db/types';
import { normalizePath, resolvePageSlug } from '../lib/i18n';
import { sanitizeText } from '../lib/security';
import { getSessionUser, isAdmin, isSameOrigin } from '../lib/session';
import type { AppEnv } from '../types';

const MAX_BODY = 2000;
/** 同一用户每分钟 1 条 */
const PER_MINUTE = 1;
/** 同一用户每小时 5 条 */
const PER_HOUR = 5;

const json = (status: number, payload: unknown): Response =>
  new Response(JSON.stringify(payload), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });

function publicComment(row: CommentWithUser | CommentRow, user: UserRow) {
  return {
    id: row.id,
    author: 'display_name' in row ? row.display_name : user.display_name,
    body: row.body,
    createdAt: row.created_at,
  };
}

/** GET /api/comments?path=/comments/ */
export async function listCommentsHandler(c: Context<AppEnv>): Promise<Response> {
  const rawPath = c.req.query('path') ?? '/comments/';
  const path = normalizePath(rawPath);

  const { rows, count } = await loadComments(c.env.DB, path);

  return json(200, {
    ok: true,
    path,
    count,
    comments: rows.map((row) => ({
      id: row.id,
      author: row.display_name,
      body: row.body,
      createdAt: row.created_at,
    })),
  });
}

/** POST /api/comments —— 需要登录 */
export async function createCommentHandler(c: Context<AppEnv>): Promise<Response> {
  if (!isSameOrigin(c)) return json(403, { ok: false, error: 'origin' });

  const user = await getSessionUser(c);
  if (!user) return json(401, { ok: false, error: 'auth' });

  let payload: { path?: unknown; body?: unknown } | null = null;
  try {
    payload = (await c.req.json()) as { path?: unknown; body?: unknown };
  } catch {
    return json(400, { ok: false, error: 'validation' });
  }

  const body = sanitizeText(payload.body, MAX_BODY);
  if (!body) return json(400, { ok: false, error: 'validation' });

  // 评论归属必须是真实存在的页面
  const slug = resolvePageSlug(typeof payload.path === 'string' ? payload.path : '/comments/');
  if (!slug || !(await pageExists(c.env.DB, slug))) {
    return json(400, { ok: false, error: 'validation' });
  }
  const path =
    slug === 'home'
      ? '/'
      : slug === 'projects' || slug === 'about' || slug === 'comments'
        ? `/${slug}/`
        : `/projects/${slug}/`;

  // 限流按用户（已登录），分钟桶 + 小时桶
  const now = Math.floor(Date.now() / 1000);
  const minuteStart = now - (now % 60);
  const hourStart = now - (now % 3600);

  const perMinute = await bumpRateLimit(c.env.DB, `comment:m:u${user.id}`, minuteStart, now);
  if (perMinute > PER_MINUTE) return json(429, { ok: false, error: 'rate' });

  const perHour = await bumpRateLimit(c.env.DB, `comment:h:u${user.id}`, hourStart, now);
  if (perHour > PER_HOUR) return json(429, { ok: false, error: 'rate' });

  const row = await insertComment(c.env.DB, {
    path,
    userId: user.id,
    body,
    createdAt: new Date().toISOString(),
  });

  return json(201, { ok: true, comment: publicComment(row, user) });
}

/** DELETE /api/comments/:id —— 管理员账号或 ADMIN_TOKEN */
export async function deleteCommentHandler(c: Context<AppEnv>): Promise<Response> {
  if (!isSameOrigin(c)) return json(403, { ok: false, error: 'origin' });

  const user = await getSessionUser(c);
  const token = c.env.ADMIN_TOKEN;
  const header = c.req.header('Authorization') ?? '';
  const provided = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const tokenOk = !!token && provided === token;

  if (!isAdmin(user) && !tokenOk) return json(401, { ok: false, error: 'unauthorized' });

  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) return json(400, { ok: false, error: 'validation' });

  if (!(await getCommentPath(c.env.DB, id))) return json(404, { ok: false, error: 'not_found' });
  const changed = await hideComment(c.env.DB, id);
  if (!changed) return json(404, { ok: false, error: 'not_found' });

  return json(200, { ok: true });
}
