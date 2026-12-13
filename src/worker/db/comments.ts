/**
 * db/comments.ts — 评论读写（不可缓存，与内容层分开）
 *
 * 评论作者不再冗余存储：渲染时 join users，改昵称立刻全站生效。
 */

import type { CommentRow, CommentWithUser } from './types';

const MAX_LIST = 100;

export interface CommentList {
  rows: CommentWithUser[];
  count: number;
}

/** 评论页一次往返取「列表 + 总数」 */
export async function loadComments(
  db: D1Database,
  path: string,
  limit = MAX_LIST,
): Promise<CommentList> {
  const [rowsResult, countResult] = await db.batch([
    db
      .prepare(
        `SELECT c.id, c.path, c.user_id, c.parent_id, c.body, c.status, c.created_at,
                u.username, u.display_name
         FROM comments c
         JOIN users u ON u.id = c.user_id
         WHERE c.path = ? AND c.status = 'visible'
         ORDER BY c.id DESC
         LIMIT ?`,
      )
      .bind(path, limit),
    db
      .prepare(`SELECT COUNT(*) AS n FROM comments WHERE path = ? AND status = 'visible'`)
      .bind(path),
  ]);

  return {
    rows: (rowsResult?.results ?? []) as CommentWithUser[],
    count: (countResult?.results?.[0] as { n?: number } | undefined)?.n ?? 0,
  };
}

export interface NewComment {
  path: string;
  userId: number;
  body: string;
  createdAt: string;
}

export async function insertComment(db: D1Database, input: NewComment): Promise<CommentRow> {
  const row = await db
    .prepare(
      `INSERT INTO comments (path, user_id, body, created_at)
       VALUES (?, ?, ?, ?)
       RETURNING *`,
    )
    .bind(input.path, input.userId, input.body, input.createdAt)
    .first<CommentRow>();
  if (!row) throw new Error('insertComment 失败');
  return row;
}

export async function getCommentPath(db: D1Database, id: number): Promise<string | null> {
  const row = await db.prepare('SELECT path FROM comments WHERE id = ?').bind(id).first<{ path: string }>();
  return row?.path ?? null;
}

export async function hideComment(db: D1Database, id: number): Promise<boolean> {
  const result = await db.prepare(`UPDATE comments SET status = 'hidden' WHERE id = ?`).bind(id).run();
  return (result.meta.changes ?? 0) > 0;
}

/**
 * 固定时间桶自增，返回本次计数。
 * 桶第一次写入时顺手清掉两小时前的旧桶，避免表无限增长。
 */
export async function bumpRateLimit(
  db: D1Database,
  bucket: string,
  windowStart: number,
  nowSeconds: number,
): Promise<number> {
  const row = await db
    .prepare(
      `INSERT INTO rate_limits (bucket, window_start, count) VALUES (?, ?, 1)
       ON CONFLICT(bucket, window_start) DO UPDATE SET count = count + 1
       RETURNING count`,
    )
    .bind(bucket, windowStart)
    .first<{ count: number }>();

  const count = row?.count ?? 1;
  if (count === 1) {
    await db
      .prepare('DELETE FROM rate_limits WHERE window_start < ?')
      .bind(nowSeconds - 7200)
      .run();
  }
  return count;
}

/** 页面是否存在（评论归属校验），只查内容表不加载整站 */
export async function pageExists(db: D1Database, slug: string): Promise<boolean> {
  const row = await db.prepare('SELECT 1 AS ok FROM pages WHERE slug = ?').bind(slug).first<{ ok: number }>();
  return row !== null;
}
