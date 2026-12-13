/** 哈希 / 人机校验 */

const encoder = new TextEncoder();

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(input));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** IP 不落库，只存加盐哈希，避免隐私问题 */
export async function hashIp(ip: string | null, salt: string): Promise<string> {
  return (await sha256Hex(`${salt}:${ip ?? 'unknown'}`)).slice(0, 32);
}

export interface TurnstileResult {
  ok: boolean;
  /** 未配置 secret 时为 true（本地开发） */
  skipped: boolean;
}

/**
 * 规范化 sitekey：粘贴时很容易带上空格/换行，Turnstile 拿到带空白的 key
 * 会直接报 "Invalid sitekey"，所以渲染和校验两侧都先 trim。
 * 长度明显不对的视为「没配置」。
 */
export function normalizeSiteKey(value: string | null | undefined): string | null {
  const key = (value ?? '').trim();
  if (key.length < 10 || key.length > 100) return null;
  return key;
}

/**
 * 是否启用注册人机校验。
 * 必须 sitekey 和 secret 都配：只配 secret 时页面上没有组件、拿不到 token，
 * 校验必然失败，会把注册彻底堵死。
 */
export function turnstileEnabled(
  siteKey: string | null | undefined,
  secretKey: string | null | undefined,
): boolean {
  return !!normalizeSiteKey(siteKey) && !!(secretKey ?? '').trim();
}

export async function verifyTurnstile(
  secret: string | undefined,
  token: string | null,
  remoteIp: string | null,
): Promise<TurnstileResult> {
  const trimmedSecret = (secret ?? '').trim();
  if (!trimmedSecret) return { ok: true, skipped: true };
  if (!token) return { ok: false, skipped: false };

  const form = new FormData();
  form.set('secret', trimmedSecret);
  form.set('response', token);
  if (remoteIp) form.set('remoteip', remoteIp);

  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: form,
    });
    if (!res.ok) return { ok: false, skipped: false };
    const data = (await res.json()) as { success?: boolean };
    return { ok: data.success === true, skipped: false };
  } catch {
    return { ok: false, skipped: false };
  }
}

/** 去掉控制字符，压缩连续空白（评论正文用） */
export function sanitizeText(input: unknown, maxLength: number): string {
  if (typeof input !== 'string') return '';
  return input
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{4,}/g, '\n\n\n')
    .trim()
    .slice(0, maxLength);
}

export function isValidWebsite(value: string): boolean {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}
