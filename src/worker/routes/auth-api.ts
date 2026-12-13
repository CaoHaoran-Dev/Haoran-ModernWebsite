/**
 * routes/auth-api.ts — 注册 / 登录 / 退出
 *
 * 设计成「普通 HTML 表单 → 302」：
 *   - 不依赖前端 JS，禁 JS 也能登录
 *   - 成功后写 httpOnly cookie 并回跳 /comments/
 *   - 失败用 ?auth=<code> 回跳，由服务端渲染错误文案
 */

import type { Context } from 'hono';
import { bumpRateLimit } from '../db/comments';
import {
  createSession,
  createUser,
  deleteSession,
  findUserByUsername,
  updatePassword,
} from '../db/users';
import {
  MIN_PASSWORD_LENGTH,
  PBKDF2_ITERATIONS,
  SESSION_TTL_MS,
  clearSessionCookie,
  createPasswordRecord,
  hashToken,
  isSecureRequest,
  isValidUsername,
  normalizeDisplayName,
  randomToken,
  sessionCookie,
  verifyPassword,
} from '../lib/auth';
import { isSameOrigin } from '../lib/session';
import { hashIp, turnstileEnabled, verifyTurnstile } from '../lib/security';
import type { AppEnv } from '../types';

const HOME = '/comments/';
const MAX_PASSWORD_LENGTH = 200;

/** 注册：每 IP 每小时 5 次 */
const REGISTER_PER_HOUR = 5;
/** 登录：每 IP 每 15 分钟 10 次 */
const LOGIN_PER_IP = 10;
/** 同一用户名：每 15 分钟 5 次失败 */
const LOGIN_FAILURES_PER_USER = 5;

function nowSeconds(): number {
  return Math.floor(Date.now() / 1000);
}

function redirect(c: Context<AppEnv>, location: string, cookie?: string): Response {
  const headers: Record<string, string> = {
    Location: location,
    'Cache-Control': 'no-store',
  };
  if (cookie) headers['Set-Cookie'] = cookie;
  return new Response(null, { status: 302, headers });
}

function fail(c: Context<AppEnv>, code: string): Response {
  return redirect(c, `${HOME}?auth=${encodeURIComponent(code)}`);
}

async function ipHashOf(c: Context<AppEnv>): Promise<string> {
  const ip = c.req.header('CF-Connecting-IP') ?? c.req.header('X-Forwarded-For') ?? null;
  return hashIp(ip, c.env.IP_SALT ?? 'haoran-dev-salt');
}

function secureCookie(c: Context<AppEnv>): boolean {
  return isSecureRequest(c.req.url, c.env.SITE_ORIGIN);
}

async function startSession(c: Context<AppEnv>, userId: number, ipHash: string): Promise<string> {
  const token = randomToken();
  const now = new Date();
  await createSession(c.env.DB, {
    tokenHash: await hashToken(token),
    userId,
    createdAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + SESSION_TTL_MS).toISOString(),
    ipHash,
    uaHash: null,
  });
  return token;
}

async function readForm(c: Context<AppEnv>): Promise<Record<string, string>> {
  try {
    const body = await c.req.parseBody();
    const result: Record<string, string> = {};
    for (const [key, value] of Object.entries(body)) {
      if (typeof value === 'string') result[key] = value;
    }
    return result;
  } catch {
    return {};
  }
}

// ---------------------------------------------------------------------------
// 注册
// ---------------------------------------------------------------------------

export async function registerHandler(c: Context<AppEnv>): Promise<Response> {
  if (!isSameOrigin(c)) return fail(c, 'origin');

  const ipHash = await ipHashOf(c);
  const now = nowSeconds();
  const perIp = await bumpRateLimit(c.env.DB, `auth:register:ip:${ipHash}`, now - (now % 3600), now);
  if (perIp > REGISTER_PER_HOUR) return fail(c, 'rate');

  const form = await readForm(c);
  const username = (form.username ?? '').trim();
  const password = form.password ?? '';
  const displayName = normalizeDisplayName(form.display_name ?? '', username);

  if (
    !isValidUsername(username) ||
    password.length < MIN_PASSWORD_LENGTH ||
    password.length > MAX_PASSWORD_LENGTH
  ) {
    return fail(c, 'invalid_input');
  }

  // 人机校验只在「sitekey + secret 都配好」时启用：
  // 只配 secret 时页面上没有组件、拿不到 token，校验必然失败，会把注册堵死
  if (turnstileEnabled(c.env.TURNSTILE_SITE_KEY, c.env.TURNSTILE_SECRET_KEY)) {
    const token = form['cf-turnstile-response'] ?? null;
    const ip = c.req.header('CF-Connecting-IP') ?? null;
    const result = await verifyTurnstile(c.env.TURNSTILE_SECRET_KEY, token, ip);
    if (!result.ok) return fail(c, 'captcha');
  }

  try {
    const record = await createPasswordRecord(password);
    const user = await createUser(c.env.DB, {
      username,
      displayName,
      passwordHash: record.hash,
      passwordSalt: record.salt,
      passwordIterations: record.iterations,
      createdAt: new Date().toISOString(),
    });
    const session = await startSession(c, user.id, ipHash);
    return redirect(c, HOME, sessionCookie(session, secureCookie(c)));
  } catch (err) {
    // UNIQUE(username) 冲突：并发注册或已存在
    const message = err instanceof Error ? err.message : '';
    if (/UNIQUE|constraint/i.test(message)) return fail(c, 'username_taken');
    console.error('注册失败', err);
    return fail(c, 'generic');
  }
}

// ---------------------------------------------------------------------------
// 登录
// ---------------------------------------------------------------------------

export async function loginHandler(c: Context<AppEnv>): Promise<Response> {
  if (!isSameOrigin(c)) return fail(c, 'origin');

  const ipHash = await ipHashOf(c);
  const now = nowSeconds();
  const windowStart = now - (now % 900); // 15 分钟

  const perIp = await bumpRateLimit(c.env.DB, `auth:login:ip:${ipHash}`, windowStart, now);
  if (perIp > LOGIN_PER_IP) return fail(c, 'rate');

  const form = await readForm(c);
  const username = (form.username ?? '').trim();
  const password = form.password ?? '';

  const user = username ? await findUserByUsername(c.env.DB, username) : null;

  if (!user) {
    // 用户名不存在也走一次派生，避免通过响应时间判断账号是否存在
    await createPasswordRecord(password || 'x');
    return fail(c, 'bad_credentials');
  }

  if (user.status !== 'active') return fail(c, 'disabled');

  const ok = await verifyPassword(password, {
    hash: user.password_hash,
    salt: user.password_salt,
    iterations: user.password_iterations,
  });

  if (!ok) {
    const failures = await bumpRateLimit(
      c.env.DB,
      `auth:login:user:${user.username.toLowerCase()}`,
      windowStart,
      now,
    );
    if (failures > LOGIN_FAILURES_PER_USER) return fail(c, 'rate');
    return fail(c, 'bad_credentials');
  }

  // 强度升级：老账号用到更高迭代次数时自动重算
  if (user.password_iterations < PBKDF2_ITERATIONS) {
    try {
      const record = await createPasswordRecord(password);
      await updatePassword(c.env.DB, user.id, record);
    } catch (err) {
      console.error('密码重算失败', err);
    }
  }

  const session = await startSession(c, user.id, ipHash);
  return redirect(c, HOME, sessionCookie(session, secureCookie(c)));
}

// ---------------------------------------------------------------------------
// 退出
// ---------------------------------------------------------------------------

export async function logoutHandler(c: Context<AppEnv>): Promise<Response> {
  const cookie = c.req.header('Cookie') ?? '';
  const match = /(?:^|;\s*)sid=([^;]+)/.exec(cookie);
  if (match?.[1]) {
    try {
      await deleteSession(c.env.DB, await hashToken(decodeURIComponent(match[1])));
    } catch (err) {
      console.error('退出失败', err);
    }
  }
  return redirect(c, HOME, clearSessionCookie(secureCookie(c)));
}
