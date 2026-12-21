# 快速开始

## 1. 准备数据库（v0.2.2 起三库可选）

```bash
cp .env.example .env
npm run db:seed    # 按 DB_PROVIDER 建表 + 初始数据（admin / admin123，幂等）
```

| DB_PROVIDER | 说明 | DATABASE_URL |
|---|---|---|
| `sqlite`（默认） | 零外部依赖，库文件 `prisma/dev.db` | 无需设置 |
| `mysql` | 生产推荐（RuoYi 兼容表全量支持） | `mysql://user:pass@host:3306/attention_next` |
| `postgres` | v0.2.2 起支持 | `postgres://user:pass@host:5432/attention_next` |

说明：
- 示例表 `demo_item` 已随 schema 内置（含审计列），seed 会填充示例数据。
- `qrtz_*` 调度表仅 MySQL 母版完整保留（Quartz 遗产，SQLite/PG 变体中为简化类型）。
- ⚠️ 切换 DB_PROVIDER 后必须重跑 `npm run db`（重新生成 Prisma client——provider 在生成时固化）。

## 2. 必要配置

| 变量 | 必填 | 说明 |
|---|---|---|
| `JWT_SECRET` | 生产必填 | ≥32 字符长随机串（`openssl rand -base64 48`）；生产缺失/弱值直接拒绝启动 |
| `SERVICE_TOKEN` | 否 | 留空即关闭机器接口通道 |
## 3. 安装与启动

```bash
npm install          # postinstall 自动执行 prisma generate
npm run dev          # http://localhost:3000
npm test             # 纯逻辑测试，不需要真实数据库
npm run typecheck
npm run build
```

## 4. 验证

| 检查 | 期望 |
|---|---|
| `GET /api/health` | 200，返回 `{ok:true,service:"attention-next",time:...}`，无需登录 |
| `GET /api/system/users` | 未登录返回 401 |
| `GET /api/endpoints` | 登录后返回由注册表生成的端点清单 |
| `/admin/[model]` | 登录后显示对应模块列表页 |

## 5. 接入自己的模块

见 [module-guide.md](module-guide.md)。核心原则：**新增模块 = 新增一条 `ModuleDef`**，
不新增 `route.ts`，不改鉴权代码。

## 常见问题

- **`prisma generate` 报连接错误**：生成只需要 schema，不需要数据库可达；检查 `DATABASE_URL` 格式即可。
- **构建时提示缺少环境变量**：`.env` 仅本地生效，CI 中通过环境变量注入。
- **登录失败**：确认 `sys_user` 表里密码是 bcrypt 哈希，且 `JWT_SECRET` 已配置。
