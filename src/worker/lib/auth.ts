/**
 * lib/auth.ts — 密码派生、会话令牌、cookie 属性
 *
 * 密码：PBKDF2-HMAC-SHA256 + 每用户随机盐，派生值 base64 存库。
 * 迭代次数写在用户行里，提高常量后老账号会在下次登录时自动升级。
 *
 * 迭代次数取值要在「抗爆破」和「Workers CPU 限额」之间折中：
 * 免费版 Worker 单请求只有 10ms CPU，25000 次约 8~12ms；
 * 如果升级到 Paid（30s CPU），把常量调到 210000 更合适。
 */

const encoder = new TextEncoder();

export const PBKDF2_ITERATIONS = 25_000;
const SALT_BYTES = 16;
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const SESSION_COOKIE = 'sid';

export function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

export function fromBase64(text: string): Uint8Array {
  const binary = atob(text);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function pbkdf2(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    key,
    256,
  );
  return new Uint8Array(bits);
}

export interface PasswordRecord {
  hash: string;
  salt: string;
  iterations: number;
}

export async function createPasswordRecord(password: string): Promise<PasswordRecord> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const derived = await pbkdf2(password, salt, PBKDF2_ITERATIONS);
  return {
    hash: toBase64(derived),
    salt: toBase64(salt),
    iterations: PBKDF2_ITERATIONS,
  };
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
}

export async function verifyPassword(
  password: string,
  record: { hash: string; salt: string; iterations: number },
): Promise<boolean> {
  const derived = await pbkdf2(password, fromBase64(record.salt), record.iterations);
  return timingSafeEqual(derived, fromBase64(record.hash));
}

function toBase64Url(bytes: Uint8Array): string {
  return toBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function randomToken(byteLength = 32): string {
  return toBase64Url(crypto.getRandomValues(new Uint8Array(byteLength)));
}

export async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(token));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function isSecureRequest(requestUrl: string, siteOrigin?: string): boolean {
  return requestUrl.startsWith('https://') || (siteOrigin ?? '').startsWith('https://');
}

export function sessionCookie(token: string, secure: boolean): string {
  const parts = [
    `${SESSION_COOKIE}=${token}`,
    'Path=/',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
    'HttpOnly',
    'SameSite=Lax',
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

export function clearSessionCookie(secure: boolean): string {
  const parts = [`${SESSION_COOKIE}=`, 'Path=/', 'Max-Age=0', 'HttpOnly', 'SameSite=Lax'];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

/** 用户名规则：3–20 位，字母/数字/下划线/短横线 */
export function isValidUsername(value: string): boolean {
  return /^[A-Za-z0-9_-]{3,20}$/.test(value);
}

/** 昵称：1–40 位，去掉控制字符后非空 */
export function normalizeDisplayName(value: string, fallback: string): string {
  const cleaned = value
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40);
  return cleaned || fallback;
}

export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 200;
