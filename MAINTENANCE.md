# 维护手册

给未来的自己看的操作手册。架构和设计取舍在 [README.md](README.md)，这里只讲「怎么改、怎么发、怎么救」。

## 一、先记住三条

1. **三份东西，三种生命周期**

   | 东西 | 存在哪 | 怎么改 |
   | --- | --- | --- |
   | 内容（文案 / 项目 / 导航 / 技术栈） | `seed/` → D1 内容表 | 改 seed → `npm run db:seed:remote`，**不用部署** |
   | 代码（路由 / 视图 / 接口） | `src/worker/`、`public/` | 改完 `npm run deploy` |
   | 用户数据（账号 / 会话 / 评论） | D1 的 `users` / `sessions` / `comments` | 只在线上产生，seed **永远不会**碰它们 |

2. **内容走 D1，静态资源走部署**：换文案不用部署；换图片（`public/` 里的文件）**要**部署。
3. **表结构只能加新迁移**：`0001_init.sql` 对已经建好的库不会再执行，所以加列/加表一律新建 `migrations/000N_xxx.sql`。

## 二、常见任务 → 怎么做

| 我想… | 改哪里 | 之后跑什么 | 要部署吗 |
| --- | --- | --- | --- |
| 改某段文案 | `seed/strings/<项目>.mjs`（项目）或 `seed/strings-extra.mjs`（全站） | `npm run db:seed:remote` | 否 |
| 改旧站文案 | `README/locales/en.json` / `zh-Hans.json` | 同上 | 否 |
| 加 / 改项目 | `seed/projects/<slug>.mjs` + `seed/index.mjs` 注册 | 同上 | 否 |
| 调项目排序 / 是否上首页 | 项目里的 `indexSort` / `homeSort` | 同上 | 否 |
| 导航加链接 | `seed/site.mjs` 的 `nav` | 同上 | 否 |
| 换截图 | 图放 `public/assets/images/`，seed 的 `bento` 写四个字段 | `python scripts/optimize-images.py` → seed → **deploy** | **是** |
| 加新语言 | `seed/site.mjs` 的 `locales` + `README/locales/<lang>.json` | `db:seed:remote` | 否 |
| 加新区块类型 | `seed` + `gen-seed.mjs` 的 `BLOCK_KINDS`/校验 + `views/blocks.ts` | `npm run check` → deploy | 是 |
| 加新页面类型 | `pages.kind` + `routes/pages.ts` 分发 + `views/pages.ts` 渲染器 | 同上 | 是 |
| 删帖 | 管理员账号（`DELETE /api/comments/:id`） | — | 否 |
| 提权 / 停用账号 | `npm run user:role -- <用户名> admin`；停用用 SQL 改 `status='disabled'` | — | 否 |
| 加数据库列 | 新建 `migrations/000N_*.sql` + `db/types.ts` + 查询语句 | `db:migrate:remote` → deploy | 是 |

账号管理线上写法：

```bash
npx wrangler d1 execute DB --remote --command "UPDATE users SET role='admin' WHERE username='xxx'"
npx wrangler d1 execute DB --remote --command "UPDATE users SET status='disabled' WHERE username='xxx'"
```

## 三、发布流程

**接的是 Git 自动部署（Workers Builds）时**：

| 改了什么 | 要做的事 |
| --- | --- |
| 代码 / 视图 / 样式 / 图片 | `npm run check` → `git push`（Cloudflare 自动构建部署） |
| 内容（文案 / 项目 / 导航） | `git push` **之后**再跑 `npm run db:seed:remote`（D1 数据不会随部署更新） |
| 表结构（新 migration） | `git push` 即可，`deploy:ci` 会先 `d1 migrations apply --remote` |

**手动部署时**：

```bash
npm run check          # typecheck + seed 校验 + 89 项断言，全绿再继续
npm run dev:node       # 手测：中英文、登录、发评论、下载下拉
npm run db:seed:remote # 只有内容改过才需要
npm run deploy         # 先看 *.workers.dev 的结果
```

线上验收 5 条：12 个 URL 200 → 页脚切中文 / `<html lang>` → 登录发一条评论 → 再发一条看到限流 → `/sitemap.xml` 正常。

## 四、备份与恢复

```bash
# 备份（含密码哈希和评论，别放到公开仓库）
npx wrangler d1 export DB --remote --output backup-$(date +%Y%m%d).sql

# 恢复（会与现有数据冲突，先确认再执行）
npx wrangler d1 execute DB --remote --file=backup-20260101.sql
```

建议：**每次改表结构之前先备份**，因为迁移是单向的。

## 五、密钥轮换

| secret | 什么时候动 | 注意 |
| --- | --- | --- |
| `ADMIN_TOKEN` | 怀疑泄漏 | `wrangler secret put` 会自动发新版本，立即生效 |
| `IP_SALT` | 可选，半年一次 | 轮换后限流计数会“重置”（旧桶名对不上），无副作用 |
| `TURNSTILE_SECRET_KEY` | 换 Turnstile 密钥 | 同时改 `wrangler.jsonc` 里的 `TURNSTILE_SITE_KEY` 再部署 |
| `SITE_ORIGIN` | 换域名 | canonical / og:url / sitemap / CSRF 判断都依赖它 |

## 六、回滚

| 回滚什么 | 命令 | 限制 |
| --- | --- | --- |
| 代码 | `npx wrangler rollback` | 回滚代码不会回滚表结构 |
| 内容 | `git checkout <旧提交> -- seed/ && npm run db:seed:remote` | 内容全在 git 里，可随时重建 |
| 数据 | 用备份文件恢复 | 会覆盖当前数据 |

## 七、踩过的坑（别再踩）

1. **只改代码没改内容**：ETag 曾经只跟内容版本走，部署后浏览器还在用旧 ETag → 一直看旧页面。现在 ETag 里带上了 `version_metadata.id`（每次部署都变），并加了两条断言守着。
2. **改 `0001_init.sql`**：对已有库无效，只是「新库的初始状态」。加列请新建迁移。
3. **改项目 slug**：评论的 `path` 是字符串（`/projects/<slug>/`），改名后旧评论还在库里但页面上看不到。真要改名就先改评论：

   ```sql
   UPDATE comments SET path = '/projects/新slug/' WHERE path = '/projects/旧slug/';
   ```

4. **删项目**：区块会随 seed 一起消失，评论不会（同上，按 path 找）。要清就手动删。
5. **seed 不会动用户数据**：`0002` 只 `DELETE` 内容表，账号和评论是安全的。
6. **Windows 文件锁**：残留的 node 进程会锁住 `.local/site.db`，`--reset` 报“文件被占用”时先 `Get-Process node | Stop-Process -Force`。
7. **`wrangler d1 execute --local` 依赖 workerd**：当前机器上 workerd 起不来，本地查库用 `npm run db:query -- "SQL"`。
8. **图片改了必须部署**：`public/` 是随 Worker 版本发布的，不是 D1 数据。

## 八、故障速查

| 现象 | 先查 |
| --- | --- |
| 整站 500 | `npx wrangler tail`；`/api/health` 是否还正常 |
| 内容改了线上没变 | `/api/health` 里的 `contentVersion` 是否变了；是不是漏了 `db:seed:remote` |
| 刚登录又被踢下线 | 用 `http://` 访问但 cookie 带了 `Secure`；检查 `SITE_ORIGIN` 协议 |
| 评论发不出去 | 401=没登录 / 429=限流 / 400=正文为空或页面不存在 |
| 图片 404 | 是否部署过；`public/assets/images/` 路径大小写 |
| 注册一直 `auth=rate` | 注册限流 5 次/小时/IP，本地测试可以用 `--no-turnstile` + 换 IP 思路绕过 |
| 管理员删帖 401 | 账号 `role` 是否为 `admin`；或 `ADMIN_TOKEN` 是否配置 |

## 九、定期维护

| 频率 | 做什么 |
| --- | --- |
| 每次改动 | `npm run check` |
| 每周 | 扫一眼 `wrangler tail` 有没有 500；看看待审评论 |
| 每月 | `wrangler d1 export` 备份一次 |
| 每季度 | `npm outdated`；升级 wrangler 后先跑 `npm run check` 和 `preview` |
| 上新图片后 | `python scripts/optimize-images.py` |

## 十、代码扩展点

- **新项目**：`seed/projects/<slug>.mjs` + `seed/index.mjs` 注册（导航要再加就去 `seed/site.mjs`；索引页、详情路由、sitemap 会自动出现）
- **新区块类型**：`gen-seed.mjs` 的 `BLOCK_KINDS` 和 `validateBlock` → `views/blocks.ts` 加一个 `case`
- **新页面类型**：`pages.kind` 新增值 → `routes/pages.ts` 分发 → `views/pages.ts` 加渲染函数
- **新语言**：`seed/site.mjs` 的 `locales` + `README/locales/<lang>.json`（注意 `lang` 用 BCP 47，比如 `zh-Hant`）
- **换密码强度**：`lib/auth.ts` 的 `PBKDF2_ITERATIONS`，老账号会在下次登录成功时自动重算
- **调限流阈值**：`routes/auth-api.ts`（注册/登录）、`routes/comments-api.ts`（评论）

## 十一、改完记得

- 改行为 → 顺手在 `scripts/preview.mjs` 里加一条断言（现在 89 条，就是靠这个慢慢堆出来的）
- 改内容 → 确认中英文都改了（`gen-seed` 会报翻译缺口）
- 改结构 → 更新本文档对应行
