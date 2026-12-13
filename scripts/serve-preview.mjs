/**
 * serve-preview.mjs — 离线静态预览服务器
 *
 * 把 npm run preview 生成的 .preview/site（按真实路由排布）+ public/assets 一起托管，
 * 用来在没装 wrangler、没有 Cloudflare 账号的情况下看真实页面。
 *
 *   npm run preview:serve        # http://127.0.0.1:4173
 *   PORT=8080 npm run preview:serve
 *
 * 注意：这是纯静态服务器，所以
 *   - 语言切换（?lang=）不会生效，看中文请直接开 .preview/site 下对应文件
 *   - 评论提交会失败（没有 /api/comments），用来验证表单交互和错误提示
 */

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE_DIR = path.join(ROOT, '.preview', 'site');
const PUBLIC_DIR = path.join(ROOT, 'public');
const PORT = Number(process.env.PORT ?? 4173);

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

async function readFileIfFile(filePath, rootDir) {
  const resolved = path.resolve(filePath);
  // 防目录穿越：只允许读 rootDir 之内
  if (resolved !== rootDir && !resolved.startsWith(rootDir + path.sep)) return null;
  try {
    const info = await stat(resolved);
    if (!info.isFile()) return null;
    return await readFile(resolved);
  } catch {
    return null;
  }
}

function send(res, status, body, type) {
  res.writeHead(status, {
    'content-type': type ?? 'text/plain; charset=utf-8',
    'cache-control': 'no-store',
  });
  res.end(body);
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://127.0.0.1:${PORT}`);
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    send(res, 400, 'bad request');
    return;
  }

  // 静态资产走 public/（/assets/*、/favicon.svg 等）
  if (pathname !== '/' && !pathname.endsWith('/')) {
    const body = await readFileIfFile(path.join(PUBLIC_DIR, pathname), PUBLIC_DIR);
    if (body) {
      send(res, 200, body, CONTENT_TYPES[path.extname(pathname).toLowerCase()]);
      console.log(`200 ${pathname}`);
      return;
    }
  }

  // 页面走镜像目录
  let rel = pathname.replace(/^\/+/, '');
  if (rel === '') rel = 'index.html';
  else if (pathname.endsWith('/')) rel += 'index.html';

  let filePath = path.join(SITE_DIR, rel);
  let body = await readFileIfFile(filePath, SITE_DIR);

  // /projects/runprocess（无尾斜杠）也给它 index.html
  if (!body && !path.extname(rel)) {
    filePath = path.join(SITE_DIR, rel, 'index.html');
    body = await readFileIfFile(filePath, SITE_DIR);
  }

  if (!body) {
    const notFound = await readFileIfFile(path.join(SITE_DIR, '404.html'), SITE_DIR);
    send(res, 404, notFound ?? 'Not found\n', CONTENT_TYPES['.html']);
    console.log(`404 ${pathname}`);
    return;
  }

  send(res, 200, body, CONTENT_TYPES['.html']);
  console.log(`200 ${pathname}`);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`\n静态预览已启动：http://127.0.0.1:${PORT}`);
  console.log('  /                     首页');
  console.log('  /projects/            项目索引');
  console.log('  /projects/fucklang/   项目详情（含下载下拉）');
  console.log('  /about/  /comments/');
  console.log('提示：静态模式下 ?lang= 不生效，评论提交会报错，属预期。\n');
});
