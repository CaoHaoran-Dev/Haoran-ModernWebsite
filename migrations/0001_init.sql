-- ============================================================
-- 0001_init.sql — 站点内容 + 评论数据模型
-- 幂等：所有对象都用 IF NOT EXISTS，可安全重跑
-- ============================================================

-- ---------- 元信息 ----------
-- content_version 在每次 seed 时更新，用于：
--   1) Worker 侧内容缓存失效（版本变了才重新读库）
--   2) HTML 的 ETag（版本 + 语言 + 路径）
CREATE TABLE IF NOT EXISTS meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- ---------- 语言 ----------
CREATE TABLE IF NOT EXISTS locales (
  lang  TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  sort  INTEGER NOT NULL DEFAULT 0
);

-- ---------- 文案：所有人类可读文案都在这张表 ----------
-- key 沿用旧站 i18n 命名（project.runprocess.tagline ...），
-- 结构化数据（项目、区块、栈、导航）只存 key，不存文案。
CREATE TABLE IF NOT EXISTS strings (
  key   TEXT NOT NULL,
  lang  TEXT NOT NULL,
  value TEXT NOT NULL,
  PRIMARY KEY (key, lang)
);
CREATE INDEX IF NOT EXISTS idx_strings_lang ON strings(lang);

-- ---------- 页面元信息 ----------
CREATE TABLE IF NOT EXISTS pages (
  slug        TEXT PRIMARY KEY,          -- home | projects | about | comments | 项目 slug
  kind        TEXT NOT NULL,             -- home | index | detail | about | comments
  css         TEXT NOT NULL DEFAULT 'main.css',
  title_key   TEXT NOT NULL,             -- <title> 用，缺省回退到 strings
  eyebrow_key TEXT,
  tagline_key TEXT,
  h1_text     TEXT,                      -- 不翻译的标题（如 "RunProcess"）
  h1_key      TEXT,                      -- 需要翻译的标题
  back_key    TEXT,                      -- 返回链接文案 key
  back_href   TEXT,                      -- 返回链接地址
  sort        INTEGER NOT NULL DEFAULT 0
);

-- ---------- 内容区块（所有页面的正文都由有序区块组成） ----------
-- 同一个区块模型覆盖首页、索引页卡片、详情页、关于页：
--   section = 'page' | 'home-card' | 'card' | 'detail'
--   kind    = hero | header | detail-hero | cta | prose | specs | links
--           | stack-line | stack | projects-bento | project-list | download
--           | download-widget | comments | back
-- 每种 kind 只使用自己那一列，其余留 NULL。
CREATE TABLE IF NOT EXISTS blocks (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  target        TEXT NOT NULL,           -- home | projects | about | comments | 项目 slug
  section       TEXT NOT NULL,           -- page | home-card | card | detail
  sort          INTEGER NOT NULL DEFAULT 0,
  kind          TEXT NOT NULL,
  eyebrow_key   TEXT,
  heading_key   TEXT,
  heading_text  TEXT,                    -- 不翻译的标题，如 "RunProcess"
  subhead_key   TEXT,
  tagline_key   TEXT,
  note_key      TEXT,
  widget        TEXT,                    -- 仅 kind=download-widget，如 fucklang-arch
  fallback_href TEXT                     -- 仅 kind=download-widget
);
CREATE INDEX IF NOT EXISTS idx_blocks_lookup ON blocks(section, target, sort);

-- 区块条目：语义由所属区块的 kind 决定
--   prose:           value_key = 段落 key（可多条）
--   specs:           label_key|label_text + value_key|value_text
--   links:           label_key + href (+ external)
--   download:        label_key + href
--   download-widget: label_key|label_text + href（下拉选项）
CREATE TABLE IF NOT EXISTS block_items (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  block_id   INTEGER NOT NULL REFERENCES blocks(id) ON DELETE CASCADE,
  sort       INTEGER NOT NULL DEFAULT 0,
  label_key  TEXT,
  label_text TEXT,
  value_key  TEXT,
  value_text TEXT,
  href       TEXT,
  external   INTEGER NOT NULL DEFAULT 0,
  /** 非空表示前端按设备自动改写 href，如 fucklang */
  auto_download TEXT
);
CREATE INDEX IF NOT EXISTS idx_block_items_block ON block_items(block_id, sort);

-- ---------- 项目 ----------
CREATE TABLE IF NOT EXISTS projects (
  slug          TEXT PRIMARY KEY,
  title_key     TEXT NOT NULL,
  tagline_key   TEXT NOT NULL,
  category      TEXT NOT NULL,           -- desktop | web | tooling
  status        TEXT NOT NULL DEFAULT 'released', -- released | beta | dev
  show_in_index INTEGER NOT NULL DEFAULT 1,
  index_sort    INTEGER NOT NULL DEFAULT 0,
  home_sort     INTEGER,                 -- NULL = 不上首页
  bento_wide    INTEGER NOT NULL DEFAULT 0,
  bento_theme   TEXT NOT NULL DEFAULT 'auto', -- navy | light | auto
  bento_short   INTEGER NOT NULL DEFAULT 0,
  cover_dark    TEXT,
  cover_light   TEXT,
  -- 页面里优先用 webp；PNG 兜底并给 og:image 用。
  -- 宽高用于 <img width/height> 预留空间，避免 CLS。
  cover_webp    TEXT,
  cover_width   INTEGER,
  cover_height  INTEGER,
  repo_url      TEXT,
  releases_url  TEXT,
  detail_page   INTEGER NOT NULL DEFAULT 0
);

-- ---------- 技术栈 ----------
CREATE TABLE IF NOT EXISTS stack_groups (
  slug       TEXT PRIMARY KEY,
  title_key  TEXT NOT NULL,
  sort       INTEGER NOT NULL DEFAULT 0,
  wide       INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS stack_items (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  group_slug TEXT NOT NULL REFERENCES stack_groups(slug) ON DELETE CASCADE,
  sort       INTEGER NOT NULL DEFAULT 0,
  name       TEXT NOT NULL,
  icon_url   TEXT
);

-- ---------- 导航 ----------
CREATE TABLE IF NOT EXISTS nav_groups (
  slug      TEXT PRIMARY KEY,
  title_key TEXT NOT NULL,
  sort      INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS nav_links (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  -- 'top' | 'big' 是伪分组（顶栏 / mega 左侧大链接），不对应 nav_groups 行，
  -- 因此这里不加外键；其余分组由 scripts/gen-seed.mjs 保证合法。
  group_slug TEXT NOT NULL,
  sort       INTEGER NOT NULL DEFAULT 0,
  label_key  TEXT,
  label_text TEXT,
  href       TEXT NOT NULL,
  external   INTEGER NOT NULL DEFAULT 0,
  big        INTEGER NOT NULL DEFAULT 0,  -- 1 = 左侧大号入口
  top        INTEGER NOT NULL DEFAULT 0   -- 1 = 桌面端顶栏直接展示
);

-- ---------- 账号 ----------
-- 密码只存 PBKDF2-HMAC-SHA256 派生值 + 随机盐；迭代次数按行存储，
-- 以后提高强度时老账号会在下次登录成功后自动重算。
CREATE TABLE IF NOT EXISTS users (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  username            TEXT NOT NULL COLLATE NOCASE UNIQUE,
  display_name        TEXT NOT NULL,
  password_hash       TEXT NOT NULL,
  password_salt       TEXT NOT NULL,
  password_iterations INTEGER NOT NULL,
  role                TEXT NOT NULL DEFAULT 'user',   -- user | admin
  status              TEXT NOT NULL DEFAULT 'active', -- active | disabled
  created_at          TEXT NOT NULL
);

-- 只存 token 的 SHA-256，泄漏库文件也拿不到可用令牌
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  ip_hash    TEXT,
  ua_hash    TEXT
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON sessions(expires_at);

-- ---------- 评论 ----------
-- 作者信息不再冗余存一份，渲染时 join users，改昵称立即全站生效
CREATE TABLE IF NOT EXISTS comments (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  path       TEXT NOT NULL,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  parent_id  INTEGER REFERENCES comments(id) ON DELETE CASCADE,
  body       TEXT NOT NULL,
  status     TEXT NOT NULL DEFAULT 'visible', -- visible | hidden
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_comments_path ON comments(path, id DESC);

-- 简单滑动窗口限流（按 ip + 时间桶）
CREATE TABLE IF NOT EXISTS rate_limits (
  bucket       TEXT NOT NULL,
  window_start INTEGER NOT NULL,
  count        INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (bucket, window_start)
);
