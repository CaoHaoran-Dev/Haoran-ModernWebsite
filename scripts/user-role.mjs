/**
 * user-role.mjs — 本地账号管理（不需要 wrangler / workerd）
 *
 *   node scripts/user-role.mjs --list
 *   node scripts/user-role.mjs <username> admin
 *   node scripts/user-role.mjs <username> user
 *
 * 线上库请用 wrangler：
 *   npx wrangler d1 execute DB --remote --command "UPDATE users SET role='admin' WHERE username='xxx'"
 */

import { DatabaseSync } from 'node:sqlite';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DB_PATH = process.env.LOCAL_DB ?? path.join(ROOT, '.local', 'site.db');

if (!existsSync(DB_PATH)) {
  console.error(`还没有本地数据库：${path.relative(ROOT, DB_PATH)}`);
  console.error('先跑一次 npm run dev:node 会自动建库。');
  process.exit(1);
}

const db = new DatabaseSync(DB_PATH);
const args = process.argv.slice(2);

try {
  if (args[0] === '--list' || args.length === 0) {
    const rows = db
      .prepare(
        `SELECT id, username, display_name, role, status, created_at,
                (SELECT COUNT(*) FROM comments c WHERE c.user_id = users.id) AS comments
         FROM users ORDER BY id`,
      )
      .all();
    if (!rows.length) console.log('(还没有账号)');
    else console.table(rows);
  } else if (args.length === 2 && ['admin', 'user'].includes(args[1])) {
    const [username, role] = args;
    const user = db.prepare('SELECT id FROM users WHERE username = ?').all(username).at(0);
    if (!user) {
      console.error(`找不到用户：${username}`);
      process.exitCode = 1;
    } else {
      db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, user.id);
      console.log(`✓ ${username} → ${role}`);
    }
  } else {
    console.error('用法：node scripts/user-role.mjs <username> admin|user   （或 --list）');
    process.exitCode = 1;
  }
} finally {
  db.close();
}
