/** HTML 转义 / 属性拼接的小工具，所有视图都必须经过这里 */

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function esc(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[&<>"']/g, (ch) => HTML_ESCAPES[ch] ?? ch);
}

/** 外部链接自动加 target/rel */
export function linkAttrs(isExternal: boolean | number | null | undefined): string {
  return Number(isExternal) ? ' target="_blank" rel="noopener noreferrer"' : '';
}

/** 文案里的换行转 <br>（评论正文用） */
export function nl2br(text: string): string {
  return esc(text).replace(/\r\n|\r|\n/g, '<br>');
}

/** 只允许 http(s) 与站内相对路径，挡住 javascript: 之类的注入 */
export function safeHref(href: string | null | undefined, fallback = '#'): string {
  if (!href) return fallback;
  const value = href.trim();
  if (value.startsWith('/') || value.startsWith('#')) return value;
  if (/^https?:\/\//i.test(value)) return value;
  if (/^mailto:/i.test(value)) return value;
  return fallback;
}
