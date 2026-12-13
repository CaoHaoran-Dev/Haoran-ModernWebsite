/**
 * dev-node.mjs — 不依赖 wrangler / workerd 的本地开发服务器
 *
 * 用途：当 wrangler dev 因为 workerd 起不来（例如
 *   kj/filesystem-disk-win32: CreateDirectory #5 拒绝访问 miniflare-email-store）
 * 时，仍然能完整地本地联调：真实 SSR、真实评论写入、真实限流、真实语言切换。
 *
 *   npm run dev:node      # http://127.0.0.1:8787
 *   npm run dev:node -- --reset         # 删掉本地库重来
 *   npm run dev:node -- --no-turnstile  # 强制跳过人机校验，方便连发评论测限流
 *
 * 实现：esbuild 打包出的 Worker + node:sqlite（文件库 .local/site.db）+ node:http，
 * 静态资源直接从 public/ 读，环境变量从 .dev.vars 读。
 */

import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { createReadStream, existsSync } from 'node:fs';
import { mkdir, readFile, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { createD1 } from './lib/d1-shim.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUNDLE = path.join(ROOT, '.preview', 'worker.mjs');
const PUBLIC_DIR = path.join(ROOT, 'public');
const DB_DIR = path.join(ROOT, '.local');
const DB_PATH = path.join(DB_DIR, 'site.db');
const MIGRATIONS = path.join(ROOT, 'migrations');
const PORT = Number(process.env.PORT ?? 8787);
const RESET = process.argv.includes('--reset');
const RESEED = process.argv.includes('--reseed');
const NO_TURNSTILE = process.argv.includes('--no-turnstile');

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.woff2': 'font/woff2',
};

/** 极简 .dev.vars 解析（KEY=VALUE，# 注释） */
async function loadDevVars() {
  const vars = {};
  const file = path.join(ROOT, '.dev.vars');
  if (!existsSync(file)) return vars;
  const text = await readFile(file, 'utf8');
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    vars[key] = value;
  }
  return vars;
}

async function openDatabase({ reset }) {
  await mkdir(DB_DIR, { recursive: true });
  if (reset && existsSync(DB_PATH)) {
    await rm(DB_PATH, { force: true });
    console.log('· 已删除本地数据库，重新建库');
  }

  const sqlite = new DatabaseSync(DB_PATH);
  sqlite.exec('PRAGMA foreign_keys = ON');

  const hasTable = (name) =>
    sqlite
      .prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?`)
      .all(name).length > 0;

  if (!hasTable('strings')) {
    const init = await readFile(path.join(MIGRATIONS, '0001_init.sql'), 'utf8');
    sqlite.exec(init);
    console.log('· 已执行 0001_init.sql');
  }

  // 结构升级保护：评论改成外键到 users 之后，旧库不能直接跑
  if (hasTable('comments') && !hasTable('users')) {
    throw new Error(
      '本地数据库是旧结构（缺少 users 表）。请运行：npm run dev:node -- --reset',
    );
  }

  // 兼容更早版本的本地库：meta 表可能不存在，内容版本也可能缺失
  sqlite.exec(`CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)`);

  const countOf = (table) => sqlite.prepare(`SELECT COUNT(*) AS n FROM ${table}`).all()[0]?.n ?? 0;
  const hasVersion = () =>
    sqlite.prepare(`SELECT 1 FROM meta WHERE key = 'content_version'`).all().length > 0;

  const seedFile = path.join(MIGRATIONS, '0002_seed_content.sql');
  if (!existsSync(seedFile)) {
    throw new Error('缺少 migrations/0002_seed_content.sql，先运行 npm run seed:build');
  }

  if (RESEED || countOf('strings') === 0 || !hasVersion()) {
    sqlite.exec(await readFile(seedFile, 'utf8'));
    console.log(
      RESEED ? '· 已重新灌入内容（content_version 已更新）' : '· 已灌入/同步内容（0002_seed_content.sql）',
    );
  }

  console.log(
    `· 数据库 ${path.relative(ROOT, DB_PATH)}：${countOf('strings')} 条文案 / ${countOf('projects')} 个项目 / ${countOf('comments')} 条评论`,
  );

  return sqlite;
}

function toHeaders(nodeHeaders) {
  const headers = new Headers();
  for (const [key, value] of Object.entries(nodeHeaders)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) headers.set(key, value.join(', '));
    else headers.set(key, String(value));
  }
  return headers;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function serveAsset(pathname, res) {
  const resolved = path.resolve(PUBLIC_DIR, `.${pathname}`);
  if (!resolved.startsWith(PUBLIC_DIR + path.sep)) {
    res.writeHead(403, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('forbidden');
    return true;
  }
  try {
    const info = await stat(resolved);
    if (!info.isFile()) return false;
    res.writeHead(200, {
      'content-type': CONTENT_TYPES[path.extname(resolved).toLowerCase()] ?? 'application/octet-stream',
      'content-length': info.size,
      'cache-control': 'no-store',
    });
    createReadStream(resolved).pipe(res);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  if (!existsSync(BUNDLE)) {
    throw new Error('缺少 .preview/worker.mjs，请先运行 npm run preview:build');
  }

  const vars = await loadDevVars();
  const sqlite = await openDatabase({ reset: RESET });
  const { default: app } = await import(pathToFileURL(BUNDLE).href);

  const env = {
    DB: createD1(sqlite),
    ASSETS: { fetch: async () => new Response('not found', { status: 404 }) },
    SITE_ORIGIN: vars.SITE_ORIGIN || `http://127.0.0.1:${PORT}`,
    TURNSTILE_SITE_KEY: NO_TURNSTILE ? '' : vars.TURNSTILE_SITE_KEY || '',
    TURNSTILE_SECRET_KEY: NO_TURNSTILE ? undefined : vars.TURNSTILE_SECRET_KEY || undefined,
    ADMIN_TOKEN: vars.ADMIN_TOKEN || undefined,
    IP_SALT: vars.IP_SALT || 'local-node-salt',
    ENVIRONMENT: 'local-node',
  };

  const server = createServer(async (req, res) => {
    const host = req.headers.host ?? `127.0.0.1:${PORT}`;
    let url;
    try {
      url = new URL(req.url ?? '/', `http://${host}`);
    } catch {
      res.writeHead(400).end('bad request');
      return;
    }

    try {
      // 与线上 Workers Static Assets 对齐：public/ 下任何存在的文件都优先直接托管
      if (url.pathname !== '/' && !url.pathname.endsWith('/')) {
        const served = await serveAsset(url.pathname, res);
        if (served) return;
      }

      const init = { method: req.method ?? 'GET', headers: toHeaders(req.headers) };
      if (init.method !== 'GET' && init.method !== 'HEAD') init.body = await readBody(req);

      const response = await app.fetch(new Request(url, init), env);

      res.statusCode = response.status;
      const cookies = response.headers.getSetCookie?.() ?? [];
      for (const [key, value] of response.headers.entries()) {
        if (key.toLowerCase() === 'set-cookie') continue;
        res.setHeader(key, value);
      }
      if (cookies.length) res.setHeader('set-cookie', cookies);

      const body = Buffer.from(await response.arrayBuffer());
      res.end(body);

      const flag = response.status >= 400 ? '✗' : '·';
      console.log(`${flag} ${response.status} ${init.method} ${url.pathname}`);
    } catch (err) {
      console.error('请求处理失败：', err);
      res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('Internal error（详见终端输出）');
    }
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`端口 ${PORT} 已被占用。换一个：$env:PORT=8788; npm run dev:node`);
    } else {
      console.error(err);
    }
    process.exitCode = 1;
  });

  server.listen(PORT, '127.0.0.1', () => {
    console.log(`\n本地开发服务器（Node 版，无需 workerd）：http://127.0.0.1:${PORT}`);
    console.log('  /                     首页');
    console.log('  /projects/            项目索引');
    console.log('  /projects/fucklang/   详情 + 下载下拉');
    console.log('  /comments/            评论（可真的发评论、会触发限流）');
    console.log('  /api/comments         评论 API');
    console.log('  /sitemap.xml          站点地图');
    console.log(
      `\nTurnstile：${env.TURNSTILE_SITE_KEY ? '已配置（用 .dev.vars 的密钥）' : '未配置（跳过人机校验）'}`,
    );
    console.log(`管理 token：${env.ADMIN_TOKEN ? '已配置' : '未配置（删帖接口返回 503）'}`);
    console.log('查库：npm run db:query -- "SELECT * FROM comments"');
    console.log('退出：Ctrl+C\n');
  });
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
