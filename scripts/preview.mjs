/**
 * preview.mjs — 本地冒烟测试（不需要 wrangler / workerd）
 *
 * 用 Node 内置 SQLite 跑迁移 + seed，再把 D1 包成 shim，
 * 直接调用打包后的 Worker，把每个页面渲染成 HTML 落盘到 .preview/。
 *
 *   node scripts/preview.mjs
 *
 * 需要先打包：见 package.json 的 preview 脚本。
 */

import { DatabaseSync } from 'node:sqlite';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { createD1 } from './lib/d1-shim.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, '.preview');
const SITE_DIR = path.join(OUT_DIR, 'site');
const WORKER_BUNDLE = path.join(OUT_DIR, 'worker.mjs');

/** 真实 URL → 镜像目录里的文件路径（让静态预览服务器能按线上路径访问） */
function sitePathFor(url) {
  if (url === '/') return 'index.html';
  try {
    const { pathname } = new URL(url, 'http://localhost');
    const segments = pathname.split('/').filter(Boolean);
    return `${segments.join('/')}/index.html`;
  } catch {
    return 'index.html';
  }
}

/** 同时写平铺文件和「按真实路由排布」的镜像，后者给 serve-preview 用 */
async function savePage(name, url, body) {
  await writeFile(path.join(OUT_DIR, `${name}.html`), body, 'utf8');
  const rel = sitePathFor(url);
  await mkdir(path.dirname(path.join(SITE_DIR, rel)), { recursive: true });
  await writeFile(path.join(SITE_DIR, rel), body, 'utf8');
}

// ---------------------------------------------------------------------------
// 断言 / 报告
// ---------------------------------------------------------------------------

let failures = 0;
const checks = [];

function check(name, condition, detail) {
  if (condition) {
    checks.push({ name, ok: true });
    console.log(`  ✓ ${name}`);
  } else {
    failures += 1;
    checks.push({ name, ok: false, detail });
    console.log(`  ✗ ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

// ---------------------------------------------------------------------------
// 主流程
// ---------------------------------------------------------------------------

async function main() {
  await mkdir(SITE_DIR, { recursive: true });

  if (!(await readFile(WORKER_BUNDLE).catch(() => null))) {
    throw new Error('缺少 .preview/worker.mjs，请先运行 npm run preview:build');
  }

  const sqlite = new DatabaseSync(':memory:');
  for (const file of ['0001_init.sql', '0002_seed_content.sql']) {
    const sql = await readFile(path.join(ROOT, 'migrations', file), 'utf8');
    sqlite.exec(sql);
  }

  const { default: app } = await import(pathToFileURL(WORKER_BUNDLE).href);

  // 统计每条 SQL 语句，用来验证「热路径几乎没有查询开销」
  let statements = 0;
  const d1 = createD1(sqlite);
  const countingDb = {
    prepare(sql) {
      statements += 1;
      return d1.prepare(sql);
    },
    batch(prepared) {
      return d1.batch(prepared);
    },
  };

  const env = {
    DB: countingDb,
    ASSETS: { fetch: async () => new Response('not found', { status: 404 }) },
    SITE_ORIGIN: 'https://caohaoran.dpdns.org',
    TURNSTILE_SITE_KEY: '',
    ADMIN_TOKEN: 'test-admin-token',
    IP_SALT: 'test-salt',
    ENVIRONMENT: 'preview',
  };

  const pages = [
    ['/', 'index'],
    ['/projects/', 'projects'],
    ['/projects/runprocess/', 'project-runprocess'],
    ['/projects/processsh/', 'project-processsh'],
    ['/projects/swift-zip-manager/', 'project-swift-zip'],
    ['/projects/taskview/', 'project-taskview'],
    ['/projects/fucklang/', 'project-fucklang'],
    ['/projects/fucklang-vscode/', 'project-fucklang-vscode'],
    ['/projects/remotelinkkit/', 'project-remotelinkkit'],
    ['/projects/runprocess-webdemo/', 'project-webdemo'],
    ['/about/', 'about'],
    ['/comments/', 'comments'],
  ];

  console.log('\n[页面渲染]');
  const html = new Map();
  for (const [url, name] of pages) {
    const res = await app.request(url, {}, env);
    const body = await res.text();
    html.set(name, body);
    await savePage(name, url, body);
    check(`GET ${url} → ${res.status} (${body.length}B)`, res.status === 200, `status=${res.status}`);
  }

  console.log('\n[结构校验]');
  const home = html.get('index') ?? '';
  const projects = html.get('projects') ?? '';
  const runprocess = html.get('project-runprocess') ?? '';
  const fucklang = html.get('project-fucklang') ?? '';
  const commentsPage = html.get('comments') ?? '';
  const about = html.get('about') ?? '';

  check('首页有 hero 标题', home.includes('<h1>Hi! I&#39;m Haoran Cao</h1>'), 'h1 未找到');
  check('首页有 5 张 bento 卡片', (home.match(/class="bento-card/g) ?? []).length >= 5);
  check('首页 FuckLang 按钮带 data-download-auto', home.includes('data-download-auto="fucklang"'));
  check('首页有技术栈胶囊', (home.match(/class="stack-pill"/g) ?? []).length >= 18);
  check('首页导航是服务端渲染的', home.includes('class="desktop-nav"') && home.includes('mega-col-title'));
  check('索引页有 6 个项目卡片', (projects.match(/<article class="project">/g) ?? []).length === 6);
  check('RunProcess 详情有快捷键表', (runprocess.match(/class="row"/g) ?? []).length >= 18);
  check(
    '首页图片用 picture + WebP，保留 PNG 兜底',
    home.includes('<source type="image/webp" srcset="/assets/images/RunProcessDemo-Dark.webp">') &&
      home.includes('src="/assets/images/RunProcessDemo-Dark.png"'),
  );
  check('图片带宽高（避免 CLS）', home.includes('width="882" height="346"'));
  check(
    'RunProcess 内容对齐 3.6.3',
    runprocess.includes('3.6.3') && runprocess.includes('macOS 13.0+'),
  );
  check(
    'RunProcess 有远程执行章节',
    runprocess.includes('Go remote') && runprocess.includes('protocol v2'),
  );
  check('RunProcess 规格 6 行 + 快捷键 13 行', (runprocess.match(/class="row"/g) ?? []).length === 19);
  const rpZh = await (
    await app.request('/projects/runprocess/', { headers: { Cookie: 'lang=zh-Hans' } }, env)
  ).text();
  await writeFile(path.join(OUT_DIR, 'project-runprocess.zh-Hans.html'), rpZh, 'utf8');
  check(
    'RunProcess 中文版同步更新',
    rpZh.includes('远程 Mac') && rpZh.includes('3.6.3') && rpZh.includes('macOS 13.0+'),
  );
  check('FuckLang 详情有架构下拉', fucklang.includes('data-download-widget="fucklang-arch"'));
  check('FuckLang 详情有 8 个下载选项', (fucklang.match(/<option value="https/g) ?? []).length === 8);
  check('评论页（未登录）有登录入口', commentsPage.includes('action="/auth/login"'));
  check('评论页有服务端渲染的空态', commentsPage.includes('还没有评论') || commentsPage.includes('No comments yet'));
  check('评论页不会重复标题', (commentsPage.match(/<h1>Comments<\/h1>/g) ?? []).length === 1);
  check('About 页有 detail-body', about.includes('class="detail-body"'));
  check(
    '页脚有两种语言切换',
    home.includes('?lang=en') && home.includes('?lang=zh-Hans'),
  );

  console.log('\n[语言]');
  const zhRes = await app.request('/projects/fucklang/?lang=zh-Hans', {}, env);
  check('?lang=zh-Hans 触发 302', zhRes.status === 302, `status=${zhRes.status}`);
  check(
    '302 带 Set-Cookie lang',
    (zhRes.headers.get('set-cookie') ?? '').includes('lang=zh-Hans'),
    zhRes.headers.get('set-cookie') ?? 'none',
  );
  check('302 去掉 lang 参数', zhRes.headers.get('location') === '/projects/fucklang/', zhRes.headers.get('location') ?? 'none');

  const zhPage = await app.request('/projects/fucklang/', { headers: { Cookie: 'lang=zh-Hans' } }, env);
  const zhHtml = await zhPage.text();
  await writeFile(path.join(OUT_DIR, 'project-fucklang.zh-Hans.html'), zhHtml, 'utf8');
  check('Cookie 生效：<html lang="zh-Hans">', zhHtml.includes('<html lang="zh-Hans">'));
  check('中文文案出现', zhHtml.includes('下载') || zhHtml.includes('架构'));

  const acceptRes = await app.request('/', { headers: { 'Accept-Language': 'zh-CN,zh;q=0.9' } }, env);
  const acceptHtml = await acceptRes.text();
  check('Accept-Language: zh-CN → 简体中文', acceptHtml.includes('<html lang="zh-Hans">'));

  console.log('\n[SEO]');
  const sitemap = await app.request('/sitemap.xml', {}, env);
  const sitemapBody = await sitemap.text();
  check('sitemap 200', sitemap.status === 200);
  check('sitemap 含 12 个 url', (sitemapBody.match(/<url>/g) ?? []).length === 12);
  const robots = await app.request('/robots.txt', {}, env);
  check('robots 200', robots.status === 200);

  console.log('\n[404]');
  const notFound = await app.request('/no-such-page/', {}, env);
  const notFoundBody = await notFound.text();
  check('未知路径 → 404', notFound.status === 404);
  check('404 页面有 layout', notFoundBody.includes('class="site-footer"'));
  await writeFile(path.join(SITE_DIR, '404.html'), notFoundBody, 'utf8');

  console.log('\n[账号]');
  const form = (fields) => new URLSearchParams(fields).toString();
  const register = (username, password, opts = {}) =>
    app.request(
      '/auth/register',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/x-www-form-urlencoded',
          ...(opts.ip ? { 'CF-Connecting-IP': opts.ip } : {}),
          ...(opts.origin ? { Origin: opts.origin } : {}),
        },
        body: form({
          username,
          password,
          ...(opts.displayName ? { display_name: opts.displayName } : {}),
        }),
      },
      env,
    );
  const login = (username, password, ip) =>
    app.request(
      '/auth/login',
      {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded', 'CF-Connecting-IP': ip },
        body: form({ username, password }),
      },
      env,
    );
  const sidOf = (res) => {
    const raw = res.headers.get('set-cookie') ?? '';
    const match = /(?:^|;\s*)sid=([^;]+)/.exec(raw);
    return match ? match[1] : null;
  };

  const anonPage = await app.request('/comments/', {}, env);
  const anonHtml = await anonPage.text();
  check(
    '未登录：显示登录 / 注册表单',
    anonHtml.includes('action="/auth/login"') && anonHtml.includes('action="/auth/register"'),
  );
  check('未登录：不渲染评论输入框', !anonHtml.includes('data-comment-form'));

  const anonPost = await app.request(
    '/api/comments',
    {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'CF-Connecting-IP': '203.0.113.20' },
      body: JSON.stringify({ path: '/comments/', body: 'hi' }),
    },
    env,
  );
  check('未登录发评论 → 401', anonPost.status === 401, `status=${anonPost.status}`);

  const reg = await register('ada', 'correct horse', { displayName: 'Ada', ip: '203.0.113.7' });
  const adaToken = sidOf(reg);
  check(
    '注册 → 302 + 会话 cookie',
    reg.status === 302 && !!adaToken && reg.headers.get('location') === '/comments/',
    `status=${reg.status} location=${reg.headers.get('location')}`,
  );

  const adaPage = await app.request('/comments/', { headers: { Cookie: `sid=${adaToken}` } }, env);
  const adaHtml = await adaPage.text();
  await writeFile(path.join(OUT_DIR, 'comments-signed-in.html'), adaHtml, 'utf8');
  check(
    '已登录：显示评论表单、不再显示登录表单',
    adaHtml.includes('data-comment-form') && !adaHtml.includes('action="/auth/login"'),
  );
  check('已登录：显示身份与退出入口', adaHtml.includes('Ada') && adaHtml.includes('/auth/logout'));

  const dup = await register('ADA', 'another password', { ip: '198.51.100.30' });
  check(
    '用户名重复（大小写不敏感）→ username_taken',
    dup.headers.get('location') === '/comments/?auth=username_taken',
    dup.headers.get('location') ?? 'none',
  );
  check('用户名重复不会拿到会话', sidOf(dup) === null);

  const shortUser = await register('ab', 'longenoughpass', { ip: '198.51.100.31' });
  check(
    '用户名过短 → invalid_input',
    shortUser.headers.get('location') === '/comments/?auth=invalid_input',
    shortUser.headers.get('location') ?? 'none',
  );
  const shortPass = await register('carol', '123', { ip: '198.51.100.32' });
  check(
    '密码过短 → invalid_input',
    shortPass.headers.get('location') === '/comments/?auth=invalid_input',
    shortPass.headers.get('location') ?? 'none',
  );

  const crossSite = await register('evil', 'whatever long', {
    ip: '198.51.100.33',
    origin: 'https://evil.example',
  });
  check(
    '跨站 Origin 注册被拒',
    crossSite.headers.get('location') === '/comments/?auth=origin' && sidOf(crossSite) === null,
    crossSite.headers.get('location') ?? 'none',
  );

  const wrongPass = await login('ada', 'wrong-password', '203.0.113.40');
  check(
    '密码错误 → bad_credentials 且不给 cookie',
    wrongPass.headers.get('location') === '/comments/?auth=bad_credentials' && sidOf(wrongPass) === null,
    wrongPass.headers.get('location') ?? 'none',
  );

  const loginOk = await login('ada', 'correct horse', '203.0.113.41');
  const adaToken2 = sidOf(loginOk);
  check('登录成功 → 302 + cookie', loginOk.status === 302 && !!adaToken2);

  console.log('\n[评论 API]');
  const postComment = (token, payload, ip = '203.0.113.7') =>
    app.request(
      '/api/comments',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json', Cookie: `sid=${token}`, 'CF-Connecting-IP': ip },
        body: JSON.stringify(payload),
      },
      env,
    );

  const initial = await app.request('/api/comments?path=/comments/', {}, env);
  const initialJson = await initial.json();
  check('初始 0 条评论', initialJson.count === 0, `count=${initialJson.count}`);

  const firstComment = await postComment(adaToken2, { path: '/comments/', body: 'Nice site!\n第二行' });
  const firstJson = await firstComment.json();
  check('登录后发评论 → 201', firstComment.status === 201, `status=${firstComment.status}`);
  check('作者来自会话而不是客户端', firstJson.comment?.author === 'Ada', JSON.stringify(firstJson.comment));
  check('评论 id 存在', typeof firstJson.comment?.id === 'number');

  const afterList = await app.request('/api/comments?path=/comments/', {}, env);
  check('列表里多了 1 条', (await afterList.json()).count === 1);

  const renderedPage = await app.request('/comments/', { headers: { Cookie: `sid=${adaToken2}` } }, env);
  const renderedHtml = await renderedPage.text();
  await writeFile(path.join(OUT_DIR, 'comments-with-data.html'), renderedHtml, 'utf8');
  check('SSR 出评论与作者', renderedHtml.includes('Ada') && renderedHtml.includes('Nice site!'));

  const tooFast = await postComment(adaToken2, { path: '/comments/', body: '再来一条' });
  check('同用户 1 分钟内第二条 → 429', tooFast.status === 429, `status=${tooFast.status}`);

  const bobReg = await register('bob', 'correct horse', { displayName: 'Bob', ip: '198.51.100.9' });
  const bobToken = sidOf(bobReg);
  const bobPost = await postComment(bobToken, { path: '/comments/', body: '另一个用户' }, '198.51.100.9');
  check('换用户可发 → 201', bobPost.status === 201, `status=${bobPost.status}`);

  const badPath = await postComment(bobToken, { path: '/no-such/', body: 'y' }, '198.51.100.9');
  check('不存在的页面被拒绝 → 400', badPath.status === 400, `status=${badPath.status}`);

  const emptyBody = await postComment(bobToken, { path: '/comments/', body: '   ' }, '198.51.100.9');
  check('空内容被拒绝 → 400', emptyBody.status === 400, `status=${emptyBody.status}`);

  const userDelete = await app.request(
    '/api/comments/1',
    { method: 'DELETE', headers: { Cookie: `sid=${adaToken2}` } },
    env,
  );
  check('普通用户删帖 → 401', userDelete.status === 401, `status=${userDelete.status}`);

  // 提权成管理员后，同一个会话立刻能删
  sqlite.exec(`UPDATE users SET role = 'admin' WHERE username = 'ada'`);
  const adminDelete = await app.request(
    '/api/comments/1',
    { method: 'DELETE', headers: { Cookie: `sid=${adaToken2}` } },
    env,
  );
  check('管理员账号删帖 → 200', adminDelete.status === 200, `status=${adminDelete.status}`);

  const tokenDelete = await app.request(
    '/api/comments/2',
    { method: 'DELETE', headers: { Authorization: 'Bearer test-admin-token' } },
    env,
  );
  check('ADMIN_TOKEN 删帖（break-glass）→ 200', tokenDelete.status === 200, `status=${tokenDelete.status}`);

  const delNoAuth = await app.request('/api/comments/2', { method: 'DELETE' }, env);
  check('无凭据删帖 → 401', delNoAuth.status === 401, `status=${delNoAuth.status}`);

  const hiddenList = await app.request('/api/comments?path=/comments/', {}, env);
  check('被删的评论不再出现在列表', (await hiddenList.json()).count === 0);

  const logout = await app.request('/auth/logout', { headers: { Cookie: `sid=${adaToken2}` } }, env);
  check(
    '退出 → 302 且清 cookie',
    logout.status === 302 && /sid=;|sid=($|;)/.test(logout.headers.get('set-cookie') ?? ''),
    logout.headers.get('set-cookie') ?? 'none',
  );
  const afterLogout = await postComment(adaToken2, { path: '/comments/', body: 'x' }, '203.0.113.50');
  check('退出后旧会话发评论 → 401', afterLogout.status === 401, `status=${afterLogout.status}`);

  console.log('\n[Turnstile 配置一致性]');
  const TEST_SITE_KEY = '1x00000000000000000000AA';
  const TEST_SECRET = '1x0000000000000000000000000000000AA';

  // 只配 secret、没配 sitekey：页面上没有组件 → 拿不到 token → 必须自动关闭校验，
  // 否则注册会被永久堵死（这是线上最常见的配置错误）
  const secretOnlyEnv = { ...env, TURNSTILE_SITE_KEY: '', TURNSTILE_SECRET_KEY: TEST_SECRET };
  const pageSecretOnly = await (await app.request('/comments/', {}, secretOnlyEnv)).text();
  check('只配 secret 时不渲染 Turnstile 组件', !pageSecretOnly.includes('cf-turnstile'));

  const regSecretOnly = await app.request(
    '/auth/register',
    {
      method: 'POST',
      headers: {
        'content-type': 'application/x-www-form-urlencoded',
        'CF-Connecting-IP': '198.51.100.60',
      },
      body: form({ username: 'nokey', password: 'correct horse' }),
    },
    secretOnlyEnv,
  );
  check(
    '只配 secret 时注册不被 captcha 阻断',
    !!sidOf(regSecretOnly),
    `location=${regSecretOnly.headers.get('location') ?? 'none'}`,
  );

  // 两端都配好：组件出现，且 sitekey 被 trim（粘贴时常带空格/换行）
  const fullEnv = {
    ...env,
    TURNSTILE_SITE_KEY: ` ${TEST_SITE_KEY} `,
    TURNSTILE_SECRET_KEY: TEST_SECRET,
  };
  const pageFull = await (await app.request('/comments/', {}, fullEnv)).text();
  check(
    'sitekey 规范化后渲染组件',
    pageFull.includes(`data-sitekey="${TEST_SITE_KEY}"`),
    'data-sitekey 未按预期 trim',
  );

  const regNoToken = await app.request(
    '/auth/register',
    {
      method: 'POST',
      headers: {
        'content-type': 'application/x-www-form-urlencoded',
        'CF-Connecting-IP': '198.51.100.61',
      },
      body: form({ username: 'notoken', password: 'correct horse' }),
    },
    fullEnv,
  );
  check(
    '两端都配置时，无 token 注册被拒',
    regNoToken.headers.get('location') === '/comments/?auth=captcha',
    regNoToken.headers.get('location') ?? 'none',
  );

  console.log('\n[健康检查]');
  const health = await app.request('/api/health', {}, env);
  const healthJson = await health.json();
  check(
    'health 报告内容版本与规模',
    healthJson.ok === true &&
      typeof healthJson.contentVersion === 'string' &&
      healthJson.contentVersion.length > 0 &&
      healthJson.strings > 300 &&
      healthJson.pages === 12 &&
      healthJson.projects === 8,
    JSON.stringify(healthJson),
  );

  console.log('\n[缓存与协商]');
  const first = await app.request('/', {}, env);
  const etag = first.headers.get('etag');
  check('HTML 带弱 ETag', typeof etag === 'string' && etag.startsWith('W/"'), String(etag));
  check('HTML 带 Vary', (first.headers.get('vary') ?? '').includes('Accept-Language'));
  check(
    'HTML 可重验证',
    (first.headers.get('cache-control') ?? '').includes('must-revalidate'),
    first.headers.get('cache-control') ?? 'none',
  );

  const notModified = await app.request('/', { headers: { 'If-None-Match': etag ?? '' } }, env);
  check('If-None-Match 命中 → 304', notModified.status === 304, `status=${notModified.status}`);

  const again = await app.request('/', {}, env);
  check('同版本 ETag 稳定', again.headers.get('etag') === etag);

  const commentsCached = await app.request('/comments/', {}, env);
  check('评论页不缓存', commentsCached.headers.get('cache-control') === 'no-store');
  check('评论页无 ETag', !commentsCached.headers.get('etag'));

  // 模拟重新 seed：改内容 + 撞版本号 → 隔离缓存必须失效
  const beforeHtml = await (await app.request('/', {}, env)).text();
  sqlite.exec(`UPDATE strings SET value = 'CACHE-INVALIDATED' WHERE key = 'home.h1' AND lang = 'en'`);
  sqlite.exec(`UPDATE meta SET value = 'next-version' WHERE key = 'content_version'`);
  const afterRes = await app.request('/', {}, env);
  const afterHtml = await afterRes.text();
  check(
    '内容版本变化后强制刷新',
    afterHtml.includes('CACHE-INVALIDATED') && !beforeHtml.includes('CACHE-INVALIDATED'),
  );
  check('ETag 随版本变化', afterRes.headers.get('etag') !== etag);

  // 模拟「只改代码、内容没变」的重新部署：ETag 必须变，否则用户会一直看到旧页面
  const deployedEnv = { ...env, CF_VERSION_METADATA: { id: 'deploy-2' } };
  const afterDeploy = await app.request('/', {}, deployedEnv);
  const deployEtag = afterDeploy.headers.get('etag');
  check('重新部署后 ETag 变化', deployEtag !== afterRes.headers.get('etag'), String(deployEtag));

  const staleRevalidate = await app.request(
    '/',
    { headers: { 'If-None-Match': afterRes.headers.get('etag') ?? '' } },
    deployedEnv,
  );
  check(
    '旧 ETag 不会误命中 304',
    staleRevalidate.status === 200,
    `status=${staleRevalidate.status}`,
  );

  console.log('\n[查询开销]');
  statements = 0;
  await app.request('/', {}, env);
  const homeStatements = statements;
  check('首页热路径 2 条语句（版本 + 语言）', homeStatements === 2, `实际 ${homeStatements}`);

  statements = 0;
  await app.request('/projects/fucklang/', {}, env);
  check('详情页热路径 2 条语句', statements === 2, `实际 ${statements}`);

  statements = 0;
  await app.request('/comments/', {}, env);
  check('评论页热路径 4 条语句（+列表 +总数）', statements === 4, `实际 ${statements}`);

  const freshEtag = (await app.request('/', {}, env)).headers.get('etag') ?? '';
  statements = 0;
  const revalidated = await app.request('/', { headers: { 'If-None-Match': freshEtag } }, env);
  check(
    '304 命中：2 条语句、不渲染',
    revalidated.status === 304 && statements === 2,
    `status=${revalidated.status} 语句=${statements}`,
  );

  // 汇总
  const okCount = checks.filter((c) => c.ok).length;
  console.log(`\n${failures === 0 ? '✓' : '✗'} ${okCount}/${checks.length} 项通过`);
  console.log(`  HTML 产物：${path.relative(ROOT, OUT_DIR)}\\*.html`);

  if (failures > 0) {
    console.log('\n失败项：');
    for (const c of checks.filter((x) => !x.ok)) console.log(`  - ${c.name}${c.detail ? ` (${c.detail})` : ''}`);
    process.exitCode = 1;
  }
}

main().catch(async (err) => {
  console.error(err);
  process.exitCode = 1;
});
