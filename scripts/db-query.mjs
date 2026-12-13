/**
 * db-query.mjs — 直接查本地 Node 数据库（不需要 wrangler / workerd）
 *
 *   npm run db:query -- "SELECT * FROM comments ORDER BY id DESC LIMIT 5"
 *   npm run db:query -- "SELECT COUNT(*) AS n FROM strings"
 *
 * 读的是 scripts/dev-node.mjs 用的 .local/site.db。
 */

import { DatabaseSync } from 'node:sqlite';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DB_PATH = process.env.LOCAL_DB ?? path.join(ROOT, '.local', 'site.db');

const sql = process.argv.slice(2).join(' ').trim();

if (!sql) {
  console.error('用法：npm run db:query -- "SELECT ..."');
  process.exitCode = 1;
} else if (!existsSync(DB_PATH)) {
  console.error(`还没有本地数据库：${path.relative(ROOT, DB_PATH)}`);
  console.error('先跑一次 npm run dev:node（会自动建库并灌内容）。');
  process.exitCode = 1;
} else {
  const db = new DatabaseSync(DB_PATH, { readOnly: true });
  try {
    const rows = db.prepare(sql).all();
    if (!rows.length) console.log('(0 行)');
    else console.table(rows);
  } catch (err) {
    console.error('SQL 出错：', err.message);
    process.exitCode = 1;
  } finally {
    db.close();
  }
}
