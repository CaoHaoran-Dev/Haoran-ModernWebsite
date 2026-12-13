/** D1 行的 TypeScript 形状，与 migrations/0001_init.sql 一一对应 */

export interface LocaleRow {
  lang: string;
  label: string;
  sort: number;
}

export interface PageRow {
  slug: string;
  kind: string;
  css: string;
  title_key: string;
  sort: number;
}

export interface BlockRow {
  id: number;
  target: string;
  section: string;
  sort: number;
  kind: string;
  eyebrow_key: string | null;
  heading_key: string | null;
  heading_text: string | null;
  subhead_key: string | null;
  tagline_key: string | null;
  note_key: string | null;
  widget: string | null;
  fallback_href: string | null;
}

export interface BlockItemRow {
  id: number;
  block_id: number;
  sort: number;
  label_key: string | null;
  label_text: string | null;
  value_key: string | null;
  value_text: string | null;
  href: string | null;
  external: number;
  auto_download: string | null;
}

export interface Block extends BlockRow {
  items: BlockItemRow[];
}

export interface ProjectRow {
  slug: string;
  title_key: string;
  tagline_key: string;
  category: string;
  status: string;
  show_in_index: number;
  index_sort: number;
  home_sort: number | null;
  bento_wide: number;
  bento_theme: string;
  bento_short: number;
  cover_dark: string | null;
  cover_light: string | null;
  cover_webp: string | null;
  cover_width: number | null;
  cover_height: number | null;
  repo_url: string | null;
  releases_url: string | null;
  detail_page: number;
}

export interface StackGroupRow {
  slug: string;
  title_key: string;
  sort: number;
  wide: number;
}

export interface StackItemRow {
  id: number;
  group_slug: string;
  sort: number;
  name: string;
  icon_url: string | null;
}

export interface NavGroupRow {
  slug: string;
  title_key: string;
  sort: number;
}

export interface NavLinkRow {
  id: number;
  group_slug: string;
  sort: number;
  label_key: string | null;
  label_text: string | null;
  href: string;
  external: number;
  big: number;
  top: number;
}

export interface CommentRow {
  id: number;
  path: string;
  user_id: number;
  parent_id: number | null;
  body: string;
  status: string;
  created_at: string;
}

/** 渲染用：评论 + 作者信息（join users） */
export interface CommentWithUser extends CommentRow {
  username: string;
  display_name: string;
}

export interface UserRow {
  id: number;
  username: string;
  display_name: string;
  password_hash: string;
  password_salt: string;
  password_iterations: number;
  role: string;
  status: string;
  created_at: string;
}

export interface SessionRow {
  token_hash: string;
  user_id: number;
  created_at: string;
  expires_at: string;
  ip_hash: string | null;
  ua_hash: string | null;
}

export interface MetaRow {
  key: string;
  value: string;
}

/** 聚合形状：供内容构建层拼装 */
export interface StackGroupWithItems {
  group: StackGroupRow;
  items: StackItemRow[];
}

export interface NavGroupWithLinks {
  group: NavGroupRow;
  links: NavLinkRow[];
}
