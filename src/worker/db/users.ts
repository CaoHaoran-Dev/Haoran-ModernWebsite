/**
 * db/users.ts — 账号与会话
 *
 * 安全约定：
 *   - 密码只存 PBKDF2 派生值 + 随机盐（见 lib/auth.ts）
 *   - 会话只存 token 的 SHA-256，cookie 里的原始 token 不落库
 */

import type { SessionRow, UserRow } from './types';

export async function findUserByUsername(db: D1Database, username: string): Promise<UserRow | null> {
  return db.prepare('SELECT * FROM users WHERE username = ?').bind(username).first<UserRow>();
}

export async function findUserById(db: D1Database, id: number): Promise<UserRow | null> {
  return db.prepare('SELECT * FROM users WHERE id = ?').bind(id).first<UserRow>();
}

export async function countUsers(db: D1Database): Promise<number> {
  const row = await db.prepare('SELECT COUNT(*) AS n FROM users').first<{ n: number }>();
  return row?.n ?? 0;
}

export interface NewUser {
  username: string;
  displayName: string;
  passwordHash: string;
  passwordSalt: string;
  passwordIterations: number;
  createdAt: string;
}

export async function createUser(db: D1Database, input: NewUser): Promise<UserRow> {
  const row = await db
    .prepare(
      `INSERT INTO users (username, display_name, password_hash, password_salt, password_iterations, role, status, created_at)
       VALUES (?, ?, ?, ?, ?, 'user', 'active', ?)
       RETURNING *`,
    )
    .bind(
      input.username,
      input.displayName,
      input.passwordHash,
      input.passwordSalt,
      input.passwordIterations,
      input.createdAt,
    )
    .first<UserRow>();
  if (!row) throw new Error('createUser 失败');
  return row;
}

/** 提高哈希强度后，在下次登录时就地升级 */
export async function updatePassword(
  db: D1Database,
  userId: number,
  record: { hash: string; salt: string; iterations: number },
): Promise<void> {
  await db
    .prepare(
      'UPDATE users SET password_hash = ?, password_salt = ?, password_iterations = ? WHERE id = ?',
    )
    .bind(record.hash, record.salt, record.iterations, userId)
    .run();
}

export interface NewSession {
  tokenHash: string;
  userId: number;
  createdAt: string;
  expiresAt: string;
  ipHash: string | null;
  uaHash: string | null;
}

export async function createSession(db: D1Database, input: NewSession): Promise<void> {
  await db
    .prepare(
      `INSERT INTO sessions (token_hash, user_id, created_at, expires_at, ip_hash, ua_hash)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .bind(input.tokenHash, input.userId, input.createdAt, input.expiresAt, input.ipHash, input.uaHash)
    .run();

  // 顺手清理过期会话，避免表无限增长
  await db.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(input.createdAt).run();
}

export interface SessionUser {
  session: SessionRow;
  user: UserRow;
}

export async function findSessionUser(
  db: D1Database,
  tokenHash: string,
): Promise<SessionUser | null> {
  const row = await db
    .prepare(
      `SELECT
         s.token_hash, s.user_id, s.created_at AS session_created_at, s.expires_at,
         s.ip_hash, s.ua_hash,
         u.id AS u_id, u.username, u.display_name, u.password_hash, u.password_salt,
         u.password_iterations, u.role, u.status, u.created_at AS user_created_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`,
    )
    .bind(tokenHash)
    .first<{
      token_hash: string;
      user_id: number;
      session_created_at: string;
      expires_at: string;
      ip_hash: string | null;
      ua_hash: string | null;
      u_id: number;
      username: string;
      display_name: string;
      password_hash: string;
      password_salt: string;
      password_iterations: number;
      role: string;
      status: string;
      user_created_at: string;
    }>();

  if (!row) return null;

  return {
    session: {
      token_hash: row.token_hash,
      user_id: row.user_id,
      created_at: row.session_created_at,
      expires_at: row.expires_at,
      ip_hash: row.ip_hash,
      ua_hash: row.ua_hash,
    },
    user: {
      id: row.u_id,
      username: row.username,
      display_name: row.display_name,
      password_hash: row.password_hash,
      password_salt: row.password_salt,
      password_iterations: row.password_iterations,
      role: row.role,
      status: row.status,
      created_at: row.user_created_at,
    },
  };
}

export async function deleteSession(db: D1Database, tokenHash: string): Promise<void> {
  await db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
}
