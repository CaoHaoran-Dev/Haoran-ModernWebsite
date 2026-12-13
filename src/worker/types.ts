import type { SiteContent } from './lib/site';

/** 绑定的运行时资源 */
export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  SITE_ORIGIN: string;
  ENVIRONMENT?: string;
  /** Turnstile：不配置 secret 时跳过人机校验（仅本地开发可以这么做） */
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
  /** 删帖用的 bearer token */
  ADMIN_TOKEN?: string;
  /** IP 哈希盐，未配置时退化为开发盐 */
  IP_SALT?: string;
  /** Cloudflare 在每次 deploy 时注入的版本信息（参与 ETag，见 wrangler.jsonc） */
  CF_VERSION_METADATA?: { id: string; tag?: string; timestamp?: string };
}

/** 每个请求共享的上下文 */
export interface AppVars {
  lang: string;
  /** 归一化后的路径，例如 /projects/fucklang/ */
  path: string;
  /** 站点内容（isolate 缓存） */
  site: SiteContent;
}

export type Translator = {
  (key: string, args?: Record<string, string | number>): string;
  lang: string;
};

export type AppEnv = { Bindings: Env; Variables: AppVars };
