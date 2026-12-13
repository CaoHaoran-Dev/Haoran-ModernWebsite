/**
 * lib/session.ts — 从请求里解析登录用户 + 状态变更接口的同源校验
 *
 * 只在需要用户的路由上调用（评论页、评论/账号接口），
 * 普通内容页不会多一次会话查询。
 */

import type { Context } from 'hono';
import { deleteSession, findSessionUser } from '../db/users';
import type { UserRow } from '../db/types';
import type { AppEnv } from '../types';
import { SESSION_COOKIE, hashToken } from './auth';
import { parseCookie } from './i18n';

export async function getSessionUser(c: Context<AppEnv>): Promise<UserRow | null> {
  const token = parseCookie(c.req.header('Cookie') ?? '', SESSION_COOKIE);
  if (!token) return null;

  const tokenHash = await hashToken(token);
  const found = await findSessionUser(c.env.DB, tokenHash);
  if (!found) return null;

  if (Date.parse(found.session.expires_at) <= Date.now()) {
    await deleteSession(c.env.DB, tokenHash);
    return null;
  }
  if (found.user.status !== 'active') return null;

  return found.user;
}

export function isAdmin(user: UserRow | null): boolean {
  return !!user && user.role === 'admin';
}

/**
 * 状态变更接口的同源校验。
 * 同源表单/fetch 会带 Origin；没有 Origin 的请求（curl、部分客户端）交给 SameSite=Lax 兜底。
 */
export function isSameOrigin(c: Context<AppEnv>): boolean {
  const origin = c.req.header('Origin');
  if (!origin) return true;

  const allowed = new Set<string>();
  try {
    allowed.add(new URL(c.req.url).origin);
  } catch {
    /* ignore */
  }
  const configured = (c.env.SITE_ORIGIN ?? '').replace(/\/$/, '');
  if (configured) allowed.add(configured);

  return allowed.has(origin);
}
