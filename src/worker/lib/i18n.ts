import type { Translator } from '../types';

const FALLBACK_LANG = 'en';

export function createTranslator(
  primary: Map<string, string>,
  fallback: Map<string, string>,
  lang: string,
): Translator {
  const t = ((key: string, args?: Record<string, string | number>) => {
    const raw = primary.get(key) ?? fallback.get(key) ?? key;
    if (!args) return raw;
    return raw.replace(/\{(\w+)\}/g, (match, name: string) => {
      const value = args[name];
      return value === undefined ? match : String(value);
    });
  }) as Translator;
  t.lang = lang;
  return t;
}

/** zh / zh-CN / zh-Hans 之类的写法统一收敛 */
export function normalizeLang(input: string | null | undefined, supported: string[]): string | null {
  if (!input) return null;
  const value = input.trim();
  const exact = supported.find((lang) => lang.toLowerCase() === value.toLowerCase());
  if (exact) return exact;
  const lower = value.toLowerCase();
  if (lower.startsWith('zh')) {
    return supported.find((lang) => lang.toLowerCase().startsWith('zh')) ?? null;
  }
  const base = lower.split('-')[0] ?? lower;
  return supported.find((lang) => lang.toLowerCase().split('-')[0] === base) ?? null;
}

export interface LangDecision {
  lang: string;
  /** 是否来自 ?lang=，来自 query 时要写 cookie 并重定向 */
  fromQuery: boolean;
}

/** 优先级：?lang= → cookie → Accept-Language → 兜底 */
export function detectLang(
  request: Request,
  url: URL,
  supported: string[],
): LangDecision {
  const fallback = supported.includes(FALLBACK_LANG) ? FALLBACK_LANG : (supported[0] ?? FALLBACK_LANG);

  const fromQuery = normalizeLang(url.searchParams.get('lang'), supported);
  if (fromQuery) return { lang: fromQuery, fromQuery: true };

  const cookie = parseCookie(request.headers.get('Cookie') ?? '', 'lang');
  const fromCookie = normalizeLang(cookie, supported);
  if (fromCookie) return { lang: fromCookie, fromQuery: false };

  const accept = request.headers.get('Accept-Language') ?? '';
  for (const part of accept.split(',')) {
    const tag = part.split(';')[0]?.trim();
    const match = normalizeLang(tag, supported);
    if (match) return { lang: match, fromQuery: false };
  }

  return { lang: fallback, fromQuery: false };
}

export function parseCookie(header: string, name: string): string | null {
  for (const part of header.split(';')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    if (trimmed.slice(0, eq).trim() !== name) continue;
    try {
      return decodeURIComponent(trimmed.slice(eq + 1).trim());
    } catch {
      return trimmed.slice(eq + 1).trim();
    }
  }
  return null;
}

/** 路径归一化：统一成 /xxx/ 形式，用于评论归属 */
export function normalizePath(pathname: string): string {
  let p = pathname || '/';
  if (!p.startsWith('/')) p = `/${p}`;
  p = p.replace(/\/{2,}/g, '/');
  if (p !== '/' && !p.endsWith('/')) p = `${p}/`;
  return p;
}

/** /projects/runprocess/ → runprocess；/projects/ → projects；/ → home */
export function resolvePageSlug(pathname: string): string | null {
  const path = normalizePath(pathname);
  if (path === '/') return 'home';

  const segments = path.split('/').filter(Boolean);
  if (segments.length === 0) return 'home';
  if (segments.length === 1) return segments[0] ?? null;
  if (segments[0] === 'projects' && segments.length === 2) return segments[1] ?? null;
  return null;
}

/** 中间件拿到文案之前出错时的兜底翻译器：直接回显 key */
export function fallbackTranslator(lang: string): Translator {
  const t = ((key: string) => key) as Translator;
  t.lang = lang;
  return t;
}
