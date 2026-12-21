# Changelog

本文件记录 attention-next 的版本变化。版本号遵循 SemVer。

## [Unreleased] — 多数据库支持（待并入 v0.2.2）

- ⭐ **三库矩阵**：SQLite（默认，零外部依赖开箱即跑）+ MySQL（不变）+ PostgreSQL（新增）。
- `prisma/schema.prisma` 为 MySQL 母版，`scripts/prisma-schema.mjs` 按库生成变体（注解映射：
  sqlite 全剥离 / postgres DateTime→Timestamp、Blob 移除）；`npm run db / db:seed / db:generate` 统一入口，
  `DB_PROVIDER` 一个开关切换。
- 新增 `prisma/seed.mjs` 初始数据（admin / admin123 + 角色 + 菜单树 + 字典 + 示例数据，幂等）。
- SQLite 兼容修正：schema 移除非主键 autoincrement；demo_item 表补审计列（对齐引擎 timestamps 约定，
  顺带修复 sample 模块创建失败）。
- 原生 SQL 三库一致性测试 `native-sql.test.ts`（RBAC JOIN / 事务往返 / BigInt / del_flag）。
- CI 三 job 矩阵：verify-mysql（主门禁不变）+ verify-sqlite + verify-postgres（service container）。
- 三库差异记录：createMany skipDuplicates 仅 MySQL/PG 支持。

## [0.2.1] - 2026-12-06

定位落地与首个崩溃修复版本。原 v0.2.1 计划（测试补全与工程 hygiene）顺延至后续版本。

### 修复

- **权限管理页崩溃**：`/api/auth/roles` 返回分页对象 `{ list: [...] }`，权限管理页
  却按裸数组消费，`roles.filter()` 抛 TypeError 导致整页白屏（所有登录用户均触发）。
  已改为防御性解包，与用户管理页保持一致。

### 定位

- ⭐ **定位升级为「AI 时代的通用 Agent 产品基座」**。见 `docs/goal/README.md`。
  愿景：让构建者把注意力放在快速迭代的产品形态，而不是重复造基座。
- 对外描述全面去旧平台字样：README、package.json description、页面 meta、
  GitHub 仓库描述与 topics（`ruoyi` → `agent` / `ai`）。
- 代码注释保留技术语义、去掉品牌来源标注；`sys_*` / `qrtz_*` 标准表模型不变。
- 历史版本条目（v0.1.x / v0.2.0）中的旧名保留为事实记录，不作为当前定位表述。

### 规划

- 路线图扩充：`docs/goal/README.md` 迭代表补 v0.2.2（Agent 接入：ACP 宿主面 + MCP 工具面）
  与 v0.2.3（Agent Scaffold 顺延）。方案分析见 `docs/research/agent-integration-analysis.md`，
  版本计划见 `docs/plan/v0.2.2-plan.md` / `docs/plan/v0.2.3-plan.md`。

## [0.2.0] - 2026-11-29

品牌重塑版本：仓库由 `ruoyi-next` 更名为 **`attention-next`**。

> attention —— Transformer 的核心机制；管理端的本质是「聚焦视图」。
> Tagline: *Register once, focus everywhere.*

### 变更

- 仓库名 / 包名 / 品牌名统一为 `attention-next`（GitHub 旧 URL 自动 301 重定向）。
- 会话 Cookie 名 `ruoyi-next-token` → **`attention-next-token`**。
- 主题偏好键 `ruoyi-next-theme` → **`attention-next-theme`**。
- 测试数据库名 `ruoyi_next_test` → `attention_next_test`（CI / jest.setup / .env.example 同步）。
- 首页、登录页、布局、侧边栏、health 自描述的品牌字样全部更新。

### 保留

- **通用系统表模型不变**：`sys_*` / `qrtz_*` 表模型、逻辑删除 `'0'/'2'` 语义、
  dict 接口对齐说明、BCrypt 兼容性说明全部保留 —— 标准模型开箱即用。
- v0.1.x 的 tag 与 Release 历史保留。

### 升级注意

- ⚠️ Cookie 名与主题键变更 → 升级后**需重新登录一次**，主题偏好重置一次。
- npm 包名变化：依赖本仓库的消费者需更新 package.json 中的依赖名。
- 本次为品牌与标识变更，无 API / schema 破坏性改动；版本号按 0.x minor 递增。

### 附带安全修复

- 🔴 `effect@3.21.0` 的 ReDoS 漏洞（GHSA-7589-6fvf-x4pw，经 `@prisma/config` → `prisma` 传递，
  3 high）通过 `overrides` 锁定至 `^3.22.5` 清零。`npm audit --omit=dev` 恢复 0 漏洞，
  Prisma 保持 6.x 未跨大版本。此漏洞为发布后 npm advisory 库新增，非品牌改名引入。

## [0.1.2] - 2026-11-09

修复一个会导致 **HTTP 部署无法登录** 的会话 Cookie 问题。无破坏性 API 变更，可直接从 0.1.1 升级。

### 修复

- 🔴 **Secure Cookie 被浏览器丢弃**：`getCookieOptions()` 原先把 `secure` 绑定为
  `NODE_ENV === "production"`，导致以 `npm run build && npm start`（或任何 HTTP 直连）
  部署时，登录接口虽然返回成功并签发了会话，浏览器却会按规范丢弃带 `Secure` 标志的
  Cookie，用户被立刻重定向回登录页，表现为「账号密码正确却登不进去」。
  现改为**默认不设置 Secure**，仅在显式设置 `COOKIE_SECURE=true` 时开启（HTTPS 部署）。
- `.env.example` 增加 `COOKIE_SECURE` 可选注释，说明何时才应开启。

### 新增

- `src/__tests__/cookie-options.test.ts`：5 个用例锁住 Cookie 契约（含「生产模式下也不得
  默认 secure」的回归断言），全仓测试由 19 增至 24。

### 升级注意

- 通过 **HTTPS** 提供服务的部署，请在 `.env` 中显式设置 `COOKIE_SECURE="true"`；
  HTTP / 局域网 IP 直连保持默认即可。
- 升级后重新构建并重启服务即可，无需数据迁移或依赖更新。

## [0.1.1] - 2026-11-08

首个维护版本，聚焦**安全加固**。无破坏性 API 变更，可直接从 0.1.0 升级。

### 修复

- 🔴 **JWT 默认密钥风险**：`NODE_ENV=production` 下缺少 `JWT_SECRET` 或长度不足 32 字符时
  直接抛错，不再静默回落到仓库内公开的弱密钥（此前任何人都可据此伪造管理员 token）。
  配置错误也不会被 `verifyToken` 的 `catch` 吞掉而伪装成「token 无效」。
  开发 / 测试环境仍保留回退值，纯逻辑测试不受影响。
- 🔴 **依赖漏洞 9 项清零**（1 critical / 7 high / 1 moderate）：
  `next` 升至 `^15.5.29`（修复 App Router Server Actions DoS / SSRF / 缓存投毒、
  Image Optimization RCE 等），`postcss` 升至 `^8.5.32`；通过 `overrides` 锁定
  `nanoid` / `qs` / `sharp` / `source-map-js` / `deepmerge-ts` 的安全版本。
  `npm audit --omit=dev` 现为 **0 漏洞**，Prisma 6 未跨大版本升级，`prisma validate` 通过。

### 新增

- `src/lib/auth/secret.ts`：独立的密钥解析与 fail-fast 逻辑。
- `src/__tests__/jwt-secret.test.ts`：9 个用例覆盖密钥分支与错误传播（全仓共 19 个测试）。
- `npm run audit:prod`；CI 增加 `prisma validate` 与生产依赖审计门禁，防止漏洞回归。

### 升级注意

- 生产部署**必须**设置长度 ≥32 字符的强随机 `JWT_SECRET`，否则请求会直接报错
  （这是有意为之的 fail-fast，不是回归）。
- 升级后执行一次 `npm install` 应用 `overrides`，并确认 `npm run audit:prod` 通过。

## [0.1.0] - 2026-11-04

首个公开版本：从内部管理端项目中抽取并重新初始化的技术内核。

- 声明式 `ModuleDef` 注册表 + 参数化通用 CRUD 引擎
- 动态路由 `/api/system/[model]` 与通用管理页 `/admin/[model]`
- RuoYi `sys_*` / `qrtz_*` 表模型（28 个）+ 一个示例模块
- JWT / bcryptjs / RBAC 菜单与权限树
- 可配置 service token 机器接口通道（默认关闭）
- 免鉴权 `/api/health` 与自描述 `/api/endpoints`
- 全新文档、MIT 许可与 CI 流水线

本仓库为全新初始化，不继承任何历史提交，也不包含任何业务代码或真实凭据。
