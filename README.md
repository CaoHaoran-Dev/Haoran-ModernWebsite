# Haoran Cao — 个人站（Cloudflare Workers + D1）

把原来 `README/` 里的纯静态站（HTML + 客户端 i18n + Giscus）重写成 **服务端渲染 + D1 + 自研评论** 的 Worker 应用。
旧站完整保留在 `README/` 子模块里，随时可以回退；新站代码全部在仓库根目录。

```
浏览器
  │
Cloudflare Worker（Hono + TypeScript）
  ├─ SSR 页面    /  /projects/  /projects/:slug  /about/  /comments/
  ├─ JSON API    /api/comments (GET/POST/DELETE)  /api/health
  ├─ SEO         /sitemap.xml  /robots.txt
  └─ 静态资产    /assets/*（Workers Static Assets，自动带 ETag 与长缓存）
  │
D1（SQLite）
  ├─ 内容   strings / pages / blocks / block_items / projects / stack_* / nav_*
  └─ 互动   comments / rate_limits
```

## 为什么这样拆

旧站的问题是**内容全部硬编码在 HTML 里、文案靠客户端 `fetch` JSON 回填**：首屏是空的，`<title>`、导航、页脚都要等 JS 跑完才有，SEO 差，12 个页面还各写一遍同样的模板。

新站的取舍：

| 决策 | 原因 |
| --- | --- |
| 服务端渲染，不引 React/Vue | 12 个内容页几乎无状态，SSR 一次装配就能吐出完整 HTML |
| 文案与结构分离 | 所有文字只在 `strings(key, lang)` 一张表，结构只存 key |
| 区块化（`blocks`） | 首页卡片、索引卡片、详情页共用同一套有序区块模型，加页面不用改渲染代码 |
| **内容一次性加载 + 版本化缓存** | 内容小而稳定，放 isolate 内存比每请求 7 次查询快得多 |
| **内容与评论分层** | 内容只读可缓存，评论必写必新鲜，混在一起只能全都不缓存 |
| Hono + Workers Static Assets | 单文件部署，静态资源由 Cloudflare 直接托管，不进 Worker |
| 评论自研 | 数据在自己手里；Giscus 依赖 GitHub Discussions |

## 请求链路与缓存

```
请求
 └─ 中间件 getSiteMeta        版本 + 语言列表（1 次 batch，2 条极小查询）
     ├─ 解析语言              ?lang= → cookie → Accept-Language
     ├─ getSite              命中内存缓存 → 0 查询
     │                       版本变了（重新 seed）→ 1 次 batch（10 条）重建
     └─ 页面渲染              纯内存，无 IO
         ├─ ETag 命中         直接 304，不渲染
         ├─ 评论页            额外 1 次 batch（列表 + 总数）
         └─ 评论 API          直写 D1，不碰内容缓存
```

实测开销（`npm run preview` 里用语句计数器断言，不是估算）：

| 场景 | SQL 语句数 | 说明 |
| --- | --- | --- |
| 首页 / 详情 / 关于 / 索引（热） | **2** | 版本 + 语言 |
| 同上，命中 `If-None-Match` | **2** | 直接 304，连渲染都跳过 |
| 评论页（热） | **4** | + 列表 + 总数 |
| 冷启动首次 | 12 | 2 + 内容 batch(10)，之后每个请求都回到上表 |
| 发一条评论 | 5 | 2 + 限流 2 + 插入 1 |

缓存失效靠 `meta.content_version`：每次 `npm run seed:build` 都会生成新版本号，Worker 发现版本变了就整站重新加载一次。所以**改内容不需要重新部署**，也不会读到旧缓存。

## 分层

```
路由   routes/*        只做「解析 + 取评论 + 渲染 + 缓存头」，没有内容查询
视图   views/*         纯函数：SiteContent + 区块 → HTML，不碰 D1
内容   lib/site.ts     版本校验、isolate 缓存、派生索引（按语言分开缓存）
数据   db/content.ts   内容批量读（唯一读内容的地方）
       db/comments.ts  评论读写 + 限流（唯一写的地方）
```

## 目录结构

```
.
├── wrangler.jsonc            Worker / D1 / 静态资产绑定
├── tsconfig.json
├── migrations/
│   ├── 0001_init.sql         建表（手写）
│   └── 0002_seed_content.sql 内容（由 scripts/gen-seed.mjs 生成，勿手改）
├── seed/                     内容源：改内容只动这里
│   ├── site.mjs              语言 / 技术栈 / 导航
│   ├── pages.mjs             路由元信息
│   ├── home.mjs              首页区块（hero / bento / stack / cta）
│   ├── projects-index.mjs    /projects/ 区块
│   ├── about.mjs  comments.mjs
│   ├── strings-extra.mjs     全站新增文案（评论 / 账号 UI）
│   ├── strings/              按项目覆盖文案，优先级高于 locales
│   │   └── runprocess.mjs    RunProcess 3.6.3 的页面文案（中英）
│   └── projects/*.mjs        每个项目一个模块（首页卡片 + 索引卡片 + 详情）
├── scripts/
│   ├── gen-seed.mjs          seed + locales → 0002_seed_content.sql，校验 key / 区块 / 内容版本
│   ├── build-preview.mjs     esbuild 把 Worker 打成单文件
│   ├── preview.mjs           node:sqlite + D1 shim 跑 89 项冒烟断言
│   ├── serve-preview.mjs     静态预览服务器（预览 .preview/site）
│   ├── dev-node.mjs          不依赖 workerd 的本地服务器（推荐）
│   ├── db-query.mjs          直接查本地 SQLite
│   ├── user-role.mjs         本地账号管理（列出 / 提权 / 降权）
│   └── optimize-images.py    PNG → WebP（需要 Pillow）
├── src/worker/
│   ├── index.ts              Hono 入口：语言中间件、内容加载、路由挂载、错误兜底
│   ├── types.ts              Env / 上下文类型
│   ├── db/                   content.ts、comments.ts、users.ts（账号与会话）、types.ts
│   ├── lib/                  site.ts（缓存+索引）、auth.ts（密码/令牌）、session.ts、
│   │                         etag.ts、i18n.ts、html.ts、security.ts
│   ├── routes/               pages.ts、comments-api.ts、auth-api.ts
│   └── views/                layout.ts、blocks.ts、pages.ts、comments-section.ts
├── public/                   Workers 直接托管
│   └── assets/{css,images,js}
├── MAINTENANCE.md            日常维护手册（改内容 / 发布 / 备份 / 故障速查）
├── README/                   旧站（git 子模块，保留不动；locales 仍是文案源）
└── .dev.vars.example         本地 secret 模板
```

## 快速开始

```bash
# 1. 装依赖
npm install

# 2. 建 D1 库，把返回的 database_id 填进 wrangler.jsonc
npx wrangler d1 create haoran-site

# 3. 生成内容 SQL + 在本地建库
npm run db:migrate:local

# 4. 本地跑起来（http://127.0.0.1:8787）
cp .dev.vars.example .dev.vars
npm run dev:node        # 不依赖 workerd；也可以用 npm run dev（wrangler）
```

> 如果 `npm install` 之后 `wrangler dev` 报找不到 workerd / esbuild：
> npm 11 默认会拦截第三方 install script，执行 `npm install-scripts approve workerd esbuild`
> （或 `npm install --foreground-scripts`）后重试。

日常维护（改文案、加项目、备份、回滚、密钥轮换、踩坑清单）见 **[MAINTENANCE.md](MAINTENANCE.md)**。

## 部署到 Cloudflare Workers

```bash
# 首次
npx wrangler d1 create haoran-site          # database_id 填进 wrangler.jsonc
npm run db:migrate:remote                   # 建表 + 灌入内容
npx wrangler secret put TURNSTILE_SECRET_KEY
npx wrangler secret put ADMIN_TOKEN
npx wrangler secret put IP_SALT
npm run deploy                              # 先拿 *.workers.dev 验证

# 验证没问题后，在 wrangler.jsonc 里打开自定义域名再部署一次
# "routes": [{ "pattern": "caohaoran.dpdns.org", "custom_domain": true }]
```

变量与 secret：

| 名称 | 类型 | 说明 |
| --- | --- | --- |
| `SITE_ORIGIN` | var | canonical / og:url / sitemap 用的绝对地址，也用于 CSRF 同源判断 |
| `TURNSTILE_SITE_KEY` | var | 注册表单渲染 Turnstile 组件；留空则关闭人机校验（推荐先留空） |
| `TURNSTILE_SECRET_KEY` | secret | 注册接口的服务端校验；不配置则跳过 |
| `ADMIN_TOKEN` | secret | break-glass 删帖 token；也可以给账号 `role='admin'` |
| `IP_SALT` | secret | IP 哈希盐，保证 `rate_limits` 里的桶名不可逆 |

### 通过 Git 自动部署（Workers Builds）

#### 它到底做了什么

```
你 git push
   ↓ GitHub 收到提交
Cloudflare 拉取仓库 → 构建机 npm ci → 执行 Deploy command
   ↓   （构建机自带 Node、wrangler，并自动注入 CLOUDFLARE_API_TOKEN / CLOUDFLARE_ACCOUNT_ID，不需要登录）
wrangler deploy 打包 src/worker/index.ts + public/ → 生成一个新版本 → 全量生效
```

要点：

- **每次构建 = 一个新版本**。`version_metadata.id` 随之变化，而我们把它编进了 ETag，所以用户不会看到旧页面。
- 构建机和你的电脑是两套环境：本地 `.dev.vars` 不会传上去，线上密钥要在面板里配（见附录 B）。
- **它只管代码**。D1 里的数据（内容、账号、评论）不会被 `git push` 改动。
- 免费/付费都有构建次数与时长配额，个人站远够用。

#### 开始之前

| 要准备好的 | 说明 |
| --- | --- |
| GitHub 仓库 | 本地仓库目前**没有 remote**，得先建仓并推上去 |
| Cloudflare 账号 | 已开通 Workers（免费版即可） |
| 一个 D1 数据库 | 必须**手动创建**，Git 构建不会替你建 |
| 域名（可选） | 没有的话先用 `*.workers.dev` 验证 |

#### 第 1 步：本地一次性准备

这些事只能用你的账号做，构建机没有权限「创建数据库」：

1. **建 D1，拿到 ID**

   ```bash
   npx wrangler d1 create haoran-site
   ```

   输出里有一行 `database_id = "xxxx-..."`，抄下来。打开 `wrangler.jsonc`，把
   `"database_id": "REPLACE_WITH_YOUR_D1_DATABASE_ID"` 换成真实 ID。
   **不换的话第一次构建一定失败**，这是最常见的坑。

2. **建表 + 灌内容**（在本地跑，连的是线上库）

   ```bash
   npm run db:migrate:remote
   ```

   它做两件事：执行 `migrations/0001_init.sql` 建表，再执行 `migrations/0002_seed_content.sql` 写入内容。

3. **设置三个 secret**

   ```bash
   npx wrangler secret put IP_SALT
   npx wrangler secret put ADMIN_TOKEN
   npx wrangler secret put TURNSTILE_SECRET_KEY
   ```

   `wrangler secret put` 会要求你输入值。随便给个长随机串也行（`IP_SALT` 只要稳定）；
   `TURNSTILE_SECRET_KEY` 没有 Turnstile 账号的话可以先留空字符串，功能会自动跳过。

4. **把改动推上去**

   ```bash
   git add wrangler.jsonc && git commit -m "chore: 绑定线上 D1" && git push -u origin main
   ```

#### 第 2 步：在 Dashboard 连接仓库

1. 打开 **Workers & Pages → Create → Workers → Connect to Git**（不同时期文案可能是「Import a repository」）
2. 授权 GitHub，选择这个仓库，生产分支选 `main`
3. 构建配置里只填两项，其余留空：

   | 字段 | 值 |
   | --- | --- |
   | Build command | `npm ci` |
   | Deploy command | `npm run deploy:ci` |

   （`deploy:ci` = `seed:build` → `d1 migrations apply --remote` → `wrangler deploy`，
   这样以后加了新迁移会自动执行。全部可选项见附录 A。）
4. 点 **Save and Deploy**

#### 第 3 步：第一次构建

点完之后会立刻触发一次构建。日志里应该依次出现：

```
Cloning repository...
Installing dependencies (npm ci)
npm run deploy:ci
  → ✓ migrations/0002_seed_content.sql
  → Applying migration 0001_init.sql / 0002_seed_content.sql
  → Total Upload: ...
  → Deployed haoran-website
```

成功标志：**Deployments** 里出现新版本，并且页面上给了一个 `https://haoran-website.<子域>.workers.dev` 地址，打开能看到首页。

这一步失败，先看附录 E 的对照表。

#### 第 4 步：绑定域名（可选）

在 `wrangler.jsonc` 末尾把注释掉的那行打开：

```jsonc
"routes": [{ "pattern": "caohaoran.dpdns.org", "custom_domain": true }]
```

commit + push，构建完成后 Cloudflare 会自动建 DNS 记录和证书。验证：

```bash
curl -I https://caohaoran.dpdns.org/          # 200 + text/html
curl -s https://caohaoran.dpdns.org/api/health # 看 contentVersion 是否有值
```

> 记得把 `wrangler.jsonc` 里的 `SITE_ORIGIN` 改成最终域名，否则 canonical、sitemap、CSRF 判断都会错。

#### 第 5 步：日常迭代

| 你改了什么 | 要做的事 | 生效时间 |
| --- | --- | --- |
| 页面 / 样式 / 前端脚本 / 图片 | `git push` | 构建完成（1–2 分钟） |
| 文案 / 项目 / 导航（`seed/`） | `git push` **之后**跑 `npm run db:seed:remote` | 下一个请求（`content_version` 变了） |
| 数据库结构（新增 migration 文件） | `git push`（`deploy:ci` 会先 apply） | 构建完成 |
| 账号提权 / 封禁 | 面板查库或 `wrangler d1 execute --remote` | 立即 |

**为什么内容不跟着 push 走**：内容在 D1 里，不在仓库里。仓库里只有「生成内容的脚本」。
如果你希望 push 就同步内容，把 Deploy command 换成附录 A 里的「含 seed」版本。

#### 第 6 步：回滚

1. **代码**：Workers 页面 → Deployments → 找到上一个正常版本 → **Rollback**（或本地 `npx wrangler rollback`）
2. **内容**：`git checkout <旧提交> -- seed/ && npm run db:seed:remote`
3. **数据**：用 `wrangler d1 export` 的备份恢复（见 MAINTENANCE.md）

> 注意：回滚代码**不会**回滚表结构。迁移是单向的，改表前先备份。

---

#### 附录 A：构建配置

| 字段 | 推荐值 | 说明 |
| --- | --- | --- |
| Build command | `npm ci` | 必须跑，否则 Deploy 时没有依赖 |
| Deploy command | `npm run deploy:ci` | 迁移 + 部署 |
| Deploy command（更省事，含内容） | `npm run seed:build && npx wrangler d1 execute DB --remote --file=migrations/0002_seed_content.sql && npm run deploy` | 每次 push 重建内容表 |
| Deploy command（最小） | `npm run deploy` | 迁移在本地手动跑 |
| Root directory | 留空 | 仓库根目录 |
| 生产分支 | `main` | 其他分支会生成预览 URL |
| 环境变量 | `NODE_VERSION=22` | 防止构建机 Node 太旧 |

#### 附录 B：变量与 secret 放哪

| 名称 | 放哪 | 说明 |
| --- | --- | --- |
| `SITE_ORIGIN` | `wrangler.jsonc` 的 `vars` | 随代码走；改域名时一起改 |
| `TURNSTILE_SITE_KEY` | `wrangler.jsonc` 的 `vars` | 留空 = 关闭注册人机校验 |
| `TURNSTILE_SECRET_KEY` | Dashboard secret | 或 `wrangler secret put` |
| `ADMIN_TOKEN` | Dashboard secret | break-glass 删帖 |
| `IP_SALT` | Dashboard secret | IP 哈希盐 |

原则：**不是密钥的放仓库，是密钥的放面板**。`wrangler.jsonc` 的 `vars` 会随部署覆盖同名面板变量，别两边都设。

#### 附录 C：`wrangler.jsonc` 与部署相关的字段

| 字段 | 当前值 | 作用 |
| --- | --- | --- |
| `name` | `haoran-website` | Worker 名字，决定 `*.workers.dev` 子域 |
| `main` | `src/worker/index.ts` | 入口，wrangler 用它打包 |
| `compatibility_date` | `2026-11-01` | Workers 运行时行为版本 |
| `assets` | `public/` | 静态资源目录，平台直接托管 |
| `d1_databases` | `DB` → `haoran-site` | 绑定名要和代码里的 `c.env.DB` 一致 |
| `version_metadata` | `CF_VERSION_METADATA` | 部署版本，参与 ETag |
| `routes` | 注释状态 | 打开后绑自定义域名 |

#### 附录 D：可选 · 用 GitHub Actions 代替

如果你更想在 GitHub 侧控制流水线，`.github/workflows/deploy.yml` 用
`cloudflare/wrangler-action@v3`，`command: deploy`，仓库 secrets 配
`CLOUDFLARE_API_TOKEN`、`CLOUDFLARE_ACCOUNT_ID`。
效果一样，只是构建日志在 GitHub 里，且要自己维护 Action 版本。

#### 附录 E：排错

| 现象 | 原因 / 处理 |
| --- | --- |
| 构建失败，日志提到 `database_id` / binding 无效 | `wrangler.jsonc` 还是占位符，换成真实 ID 再 push |
| `wrangler: command not found` | Build command 没跑 `npm ci` |
| 迁移报权限不足 | Deploy command 改 `npm run deploy`，迁移本地手动跑 |
| Node 语法/版本报错 | 加环境变量 `NODE_VERSION=22` |
| 部署成功但页面是旧的 | 内容没 seed：看 `/api/health` 的 `contentVersion` 是否变了 |
| 域名 522 / 证书没下来 | DNS 还没生效，等 1–5 分钟；确保证书状态是 Active |
| 预览分支也发到生产 | 检查生产分支设置，确认只有 `main` 是 production |
| 注册区出现 `Invalid sitekey` | `TURNSTILE_SITE_KEY` 填的不是 **Site Key**（常见：把 Secret Key 粘进去了），或该 widget 的域名列表不含当前域名。留空 = 关闭组件 |

## 改内容

1. 改 `seed/` 下对应模块（项目就改 `seed/projects/<slug>.mjs`）
2. 改文案就改 `README/locales/en.json`、`zh-Hans.json`，或 `seed/strings-extra.mjs`
3. `npm run seed:build` 重新生成 SQL（会校验所有被引用的 key 是否存在、翻译是否有缺口）
4. `npm run db:seed:local` / `npm run db:seed:remote` 应用

`0002_seed_content.sql` 以 `DELETE` 开头，可以重复执行覆盖内容；**纯内容改动只需要重新 seed，不需要重新 deploy 代码**。

每次生成都会写入一个新的 `meta.content_version`，Worker 靠它让 isolate 内容缓存失效，所以重新 seed 之后线上最长一个请求周期内就会看到新内容。

文案分三处，优先级从低到高：`README/locales/*.json`（旧站文案）→ `seed/strings-extra.mjs`（全站 UI）→ `seed/strings/<项目>.mjs`（单项目覆盖）。所以某个项目要改文案时，新建一个 `seed/strings/<slug>.mjs` 就行，不用动旧站的文件。

换截图时：把 PNG 放进 `public/assets/images/`，跑 `python scripts/optimize-images.py` 生成同名 WebP，再在项目 seed 的 `bento` 里写 `coverDark` / `webp` / `width` / `height`（宽高让 `<img>` 预留空间，避免布局抖动）。

添加一个项目：新建 `seed/projects/<slug>.mjs` → 在 `seed/index.mjs` 的 `projects` 数组里加一行。导航、首页卡片、索引卡片、详情路由、sitemap 会一起生效（导航分组里加链接则改 `seed/site.mjs`）。

`gen-seed` 会做构建期校验，内容写错直接失败而不是线上渲染成空白：未知的区块类型、`specs` 行缺 label/value、`links` 缺 href、`detail-hero` 缺标题、被引用但 en 里不存在的 i18n key，都会报错并指出是哪个文件。

区块类型（`blocks.kind`）：

| kind | 用途 | 用到的列 |
| --- | --- | --- |
| `hero` / `header` / `detail-hero` | 三种页头 | eyebrow / heading / subhead / tagline |
| `prose` | 小标题 + 段落（段落可带尾部链接） | heading_key + items.value_key |
| `specs` | 规格表 / 快捷键表 | items: label + value |
| `links` | 一组按钮链接 | heading_key + items(label, href) |
| `download` | 单个下载按钮 + 说明 | items(label, href) + note_key |
| `download-widget` | 主按钮 + 架构下拉（FuckLang） | widget + items(选项) + fallback_href |
| `stack-line` | 索引卡片里的技术栈行 | items.value_key |
| `stack` / `projects-bento` / `cta` / `project-list` / `back` / `comments` | 页面级布局原语 | 见 `src/worker/views/blocks.ts` |

## 账号与登录

评论需要登录，账号就是本站的：用户名 + 密码，没有邮箱（因此也没有自助找回密码）。

| 环节 | 做法 |
| --- | --- |
| 密码存储 | PBKDF2-HMAC-SHA256（25000 次）+ 每用户 16 字节随机盐，只存派生值 |
| 强度升级 | 迭代次数写在用户行里，提高常量后老账号下次登录成功时自动重算 |
| 会话 | 30 天，cookie `sid` 带 `HttpOnly; SameSite=Lax`；HTTPS 下自动加 `Secure` |
| 会话存储 | 库里只存 token 的 SHA-256，库文件泄漏也拿不到可用令牌 |
| 表单 | 普通 HTML 表单 → 302 + Set-Cookie，**不依赖前端 JS** |
| 注册限流 | 每 IP 每小时 5 次 |
| 登录限流 | 每 IP 每 15 分钟 10 次；同一用户名 15 分钟内 5 次失败 |
| 评论限流 | 同一用户每分钟 1 条、每小时 5 条 |
| 注册人机校验 | 配置了 `TURNSTILE_SECRET_KEY` 才启用，默认关闭（限流已挡大部分刷注册） |
| CSRF | 同源校验（Origin）+ SameSite=Lax |

路由：

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `POST` | `/auth/register` | 表单字段 `username`、`password`、`display_name?` |
| `POST` | `/auth/login` | 表单字段 `username`、`password` |
| `GET` | `/auth/logout` | 清会话并回跳 `/comments/` |

失败一律 302 回 `/comments/?auth=<code>`，由服务端渲染错误文案。code 有
`bad_credentials`、`username_taken`、`invalid_input`、`rate`、`origin`、`disabled`、`captcha`、`generic`。

第一次用：

```bash
npm run dev:node
# 打开 http://127.0.0.1:8787/comments/ 注册一个账号（用户名 3–20 位，密码至少 8 位）
npm run user:role -- <用户名> admin    # 可选：把自己提成管理员，用来删帖
```

### 管理员

两种删帖凭据，任一即可：

1. **管理员账号**（推荐）：给账号加 `role='admin'`

   ```bash
   # 本地（Node 版数据库）
   npm run user:role -- <username> admin
   npm run user:role -- --list

   # 线上
   npx wrangler d1 execute DB --remote --command "UPDATE users SET role='admin' WHERE username='<username>'"
   ```

2. **`ADMIN_TOKEN`**（break-glass）：`Authorization: Bearer <token>`，适合还没建管理员账号时先用 curl 删帖

> 第一个注册的人不会自动成为管理员 —— 自动提权意味着谁先注册谁是站长，风险比省一条命令大。

## 评论 API

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `GET` | `/api/comments?path=/comments/` | 返回 `{ ok, path, count, comments[] }`，仅 `visible`，不需要登录 |
| `POST` | `/api/comments` | **需要登录**；body：`{ path, body }`，作者取自会话 |
| `DELETE` | `/api/comments/:id` | 管理员账号或 `Authorization: Bearer <ADMIN_TOKEN>`，软删除（status=hidden） |

约定与限制：

- `path` 必须是 D1 里真实存在的页面，服务端会重新归一化成 `/comments/`、`/projects/<slug>/` 这种形式
- 正文 ≤ 2000 字符，控制字符会被剥掉；客户端传的 `author` 一律忽略
- 限流：同一用户 **每分钟 1 条、每小时 5 条**（`rate_limits` 固定时间桶，桶起点用秒级时间戳，便于统一清理）
- 错误码：`auth` (401)、`origin` (403)、`validation` (400)、`rate` (429)、`unauthorized` (401)
- IP 不落库，只存加盐哈希前 32 位

## 语言

- 优先级：`?lang=` → Cookie `lang` → `Accept-Language` → `en`
- `?lang=zh-Hans` 会写 Cookie 并 **302** 回原路径（URL 干净、可分享）
- 服务端按语言取 `strings`，`<html lang>` 正确，页脚语言切换就是普通链接
- 支持的语言来自 `locales` 表；加语言 = 加 `locales` 行 + `README/locales/<lang>.json`

## 测试

### 第 1 层：不需要 Cloudflare 账号（离线，10 秒）

```bash
npm install
npm run check           # typecheck + seed 校验 + 89 项冒烟断言
npm run preview:serve   # 然后打开 http://127.0.0.1:4173
```

`npm run check` 做三件事：`tsc --noEmit` 类型检查；`gen-seed` 校验文案 key、翻译缺口、区块结构与内容版本；
`preview` 用 Node 内置 SQLite 跑真实迁移 + seed，把 D1 包一层 shim 直接调用 Worker，覆盖：

- 12 个页面全部 200，且关键结构在（bento 卡片、快捷键表、架构下拉、登录表单…）
- 图片：`<picture>` 有 WebP source、PNG 兜底和 width/height
- 内容：RunProcess 页对齐 3.6.3（版本、macOS 13.0+、远程执行章节、19 行规格/快捷键），中文版同步
- 语言：`?lang=` 的 302 + Set-Cookie、Cookie 生效、`Accept-Language: zh-CN` 自动中文
- SEO：sitemap 12 条、robots、og:image
- 404 有完整 layout
- 账号：注册 → 会话 cookie → 页面切换成已登录形态；重复用户名（大小写不敏感）、用户名/密码不合规、跨站 Origin 注册、密码错误都按预期拒绝且不发会话
- 评论：未登录发帖 401；登录后 201 且作者来自会话；同用户 1 分钟内再发 429；普通用户删帖 401；提权后同一会话可删；`ADMIN_TOKEN` 也能删；退出后旧会话失效
- 缓存：ETag 稳定、`If-None-Match` → 304、评论页 `no-store`、改内容版本后强制刷新
- 开销：首页/详情热路径 2 条语句、评论页 4 条、304 命中 2 条（用语句计数器实测，不是估算）

`npm run preview:serve` 把 `.preview/site/`（按真实路由排布）和 `public/assets` 一起托管，
可以像线上一样点导航、看响应式、试下载下拉。
静态模式下 **`?lang=` 不生效、评论提交会报错**，这是预期的（没有中间件和 API）。

### 第 2 层：本地跑真服务

有两个选择，**先用 A**（不依赖 workerd，任何环境都能起）：

**A. Node 版开发服务器（推荐）**

```bash
cp .dev.vars.example .dev.vars   # 只第一次需要
npm run dev:node                 # http://127.0.0.1:8787
```

它用 esbuild 打好的 Worker + Node 内置 SQLite（`.local/site.db`）+ `node:http`，行为和生产一致：
真 SSR、真写评论、真限流、真语言切换。数据库是文件，直接查：

```bash
npm run db:query -- "SELECT * FROM comments ORDER BY id DESC LIMIT 5"
npm run db:query -- "SELECT * FROM rate_limits"
npm run db:query -- "SELECT key, value FROM strings WHERE key LIKE 'home.%'"
```

两个开关：`npm run dev:node -- --reset` 清库重来；`-- --reseed` 只重灌内容（版本号会变，Worker 缓存自动失效）；
`-- --no-turnstile` 强制跳过人机校验，方便连发几条评论验证限流。

**B. 真 workerd（wrangler dev）**

```bash
npm run db:migrate:local      # 建本地 D1 + 灌内容
npm run dev                   # http://127.0.0.1:8787
```

查库：`npx wrangler d1 execute DB --local --command "SELECT * FROM comments"`。
重新灌内容：`npm run db:seed:local`；从零重来：删掉 `.wrangler/state` 再 migrate。

> 如果这一步报 `kj/filesystem-disk-win32: CreateDirectory #5 拒绝访问 miniflare-email-store`，
> 说明 workerd 起不来（见下面「常见问题」），直接用 A 即可，功能等价。

### 第 3 层：API 手测

```bash
# 发一条
curl -s -X POST http://127.0.0.1:8787/api/comments \
  -H 'content-type: application/json' \
  -d '{"path":"/comments/","author":"测试","body":"你好"}'

# 列表
curl -s 'http://127.0.0.1:8787/api/comments?path=/comments/'

# 1 分钟内再发一条 → 429 {"error":"rate"}
curl -s -X POST http://127.0.0.1:8787/api/comments \
  -H 'content-type: application/json' \
  -d '{"path":"/comments/","author":"测试","body":"再来"}'

# 越权删帖 → 401
curl -s -X DELETE http://127.0.0.1:8787/api/comments/1

# 管理员删帖 → 200
curl -s -X DELETE http://127.0.0.1:8787/api/comments/1 \
  -H 'Authorization: Bearer dev-admin-token'
```

> Windows PowerShell 里把 `curl` 写成 `curl.exe`，否则是 `Invoke-WebRequest` 的别名。
> 本地 `.dev.vars` 用的是 Turnstile 官方「永远通过」测试密钥，所以不需要真的过人机验证。

### 第 4 层：部署后线上验收

1. 12 个 URL 全部 200：`/`、`/projects/`、8 个详情页、`/about/`、`/comments/`
2. 页脚点「简体中文」→ 地址栏变干净（302 已去掉 `?lang`）、`<html lang="zh-Hans">`、刷新后仍是中文
3. 评论：发一条 → 立刻再发 → 报「评论太频繁」；用另一个网络/设备能再发
4. 删帖：`curl -X DELETE https://你的域名/api/comments/<id> -H 'Authorization: Bearer <ADMIN_TOKEN>'`
5. `/sitemap.xml`、`/robots.txt` 正常
6. 手机宽度（375px）：汉堡抽屉、下滑隐藏顶栏、bento 单列
7. 实时日志：`npx wrangler tail`


## 常见问题

### `wrangler dev` / `d1 --local` 报 `CreateDirectory #5 拒绝访问 miniflare-email-store`

不是配置问题。wrangler 4.173 起，每次本地启动 workerd 都会在临时目录里建
`email-store/miniflare-email-store`（miniflare 的本地邮件模拟，无条件创建），
你的机器上这个目录建不出来，于是 workerd 起不来；`wrangler d1 execute --local` 同样要起
workerd，所以也会挂。

按顺序试：

1. **用 `npm run dev:node`** —— 完全绕开 workerd，功能等价（真 SSR、真评论、真限流），数据在 `.local/site.db`
2. **把临时目录指到可写位置**再重试：

   ```powershell
   New-Item -ItemType Directory -Force .tmp | Out-Null
   $env:TMP = "$PWD\.tmp"; $env:TEMP = "$PWD\.tmp"; $env:TMPDIR = "$PWD\.tmp"
   npx wrangler d1 migrations apply DB --local
   ```

3. **换一个不受沙箱限制的终端**（Windows Terminal / VS Code 外部终端），
   如果是在 IDE 内嵌终端或受限环境里跑，workerd 的原生文件操作可能被拦

### `npm install` 之后找不到 workerd / esbuild 可执行文件

npm 11 默认拦截第三方 install script：

```bash
npm install-scripts approve workerd esbuild
```

### 端口 8787 被占用

`$env:PORT=8788; npm run dev:node`（或 `npm run dev -- --port 8788`）。

### `本地数据库是旧结构（缺少 users 表）`

评论改成外键到 `users` 之后，旧版本的 `.local/site.db` 不能直接复用：

```bash
npm run dev:node -- --reset
```

（Node 在 Windows 上有时会残留占用数据库文件的进程，若 `--reset` 提示文件被占用，
先 `Get-Process node | Stop-Process` 清掉，或直接删除 `.local` 目录。）

### 部署时提示 D1 database_id 无效

`wrangler.jsonc` 里还是占位符 `REPLACE_WITH_YOUR_D1_DATABASE_ID`，
先 `npx wrangler d1 create haoran-site` 再把返回的 id 填进去。

## 已知取舍 / 后续可做

- **没有邮箱 / 自助找回密码**：账号只有用户名 + 密码；忘记密码只能你改库（`UPDATE users SET password_hash=...`）或让他重新注册
- **PBKDF2 迭代次数受 Workers CPU 限制**：默认 25000 次（免费版单请求 10ms CPU 的折中）。升级到 Paid 后把 `lib/auth.ts` 里的常量调到 210000，老账号会在下次登录成功时自动重算
- **没有 CDN 级缓存**：已经做了 isolate 内容缓存（热路径 2 条语句）+ ETag/304，个人站够用；真要再加一层就上 `caches.default`，key 用 `URL + 语言`，并按 `content_version` 清
- **内容缓存是每 isolate 一份**：首次请求会多一次 batch（12 条语句），之后才降到 2 条
- **图片已转 WebP**：`<picture>` 优先给 WebP，PNG 只做兜底和 `og:image`（RunProcess 截图 201KB → 36KB）。加新图后跑一次 `python scripts/optimize-images.py`
- **评论单层**：`comments.parent_id` 已经留好，UI 还没做回复
- **无管理后台**：删帖走 API；要图形界面可以加一个带 `ADMIN_TOKEN` 的 `/admin/` 页面
- **限流是固定时间桶**，不是严格滑动窗口；对个人站足够
- **旧站未删**：`README/` 子模块保留，作为回退和文案来源；确认新站稳定后可以单独归档
