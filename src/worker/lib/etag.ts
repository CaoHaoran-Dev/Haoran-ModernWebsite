/** HTML 缓存协商：ETag 由「内容版本 + 语言 + 路径」决定 */

function hash32(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}

export function weakEtag(version: string, lang: string, path: string): string {
  return `W/"${version}-${lang}-${hash32(path)}"`;
}

/** 解析 If-None-Match（支持多值、W/ 前缀、*） */
export function matchesEtag(header: string | undefined, etag: string): boolean {
  if (!header) return false;
  const trimmed = header.trim();
  if (!trimmed) return false;
  if (trimmed === '*') return true;

  const normalize = (value: string) => value.trim().replace(/^W\//, '');
  const target = normalize(etag);
  return trimmed.split(',').some((candidate) => normalize(candidate) === target);
}
