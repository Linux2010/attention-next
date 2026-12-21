# Attention Next

**AI 时代的通用 Agent 产品基座：把注意力放在快速迭代的产品形态，而不是重复造基座。**

这不是一个业务系统：仓库里不含任何具体业务表、业务页面或内部部署信息。它是一份**开源技术内核**——
一套稳定、无聊、可组合的基座，让人与 agent 都能把精力花在产品形态上。

> A universal product base for the agent era. Define a `ModuleDef`, get CRUD API routes,
> list/create/edit pages, RBAC and machine-token access — no boilerplate.

## 为什么值得用

| 能力 | 说明 |
|---|---|
| 声明式模块注册 | 一份 `ModuleDef` 定义表、字段、列、主键、软删、审计字段 |
| 通用 CRUD 引擎 | 列表分页/排序/过滤、创建、更新、单条/批量删除、BigInt 安全序列化 |
| 动态路由 | `/api/system/[model]` 与 `/admin/[model]` 共用一个引擎，新增模块零路由代码 |
| 通用系统表 | 内置 `sys_user` / `sys_role` / `sys_menu` / `sys_dict_*` 等标准模型，开箱即用 |
| 认证与权限 | JWT（jose）+ bcryptjs + RBAC 菜单/权限树 |
| 机器接口通道 | 可选 `X-Service-Token` 放行，常量时间比较；默认关闭 |
| 健康检查 | `/api/health` 免鉴权，容器 HEALTHCHECK 直接可用 |

## 快速开始

```bash
git clone <your-fork-url> && cd attention-next
cp .env.example .env        # 默认 SQLite，零外部依赖；填入 JWT_SECRET
npm install
npm run db:seed             # 建表 + 初始数据（admin / admin123，首登请改密）
npm run dev                 # http://localhost:3000
```

> v0.2.2 起支持三库：`DB_PROVIDER=sqlite（默认）| mysql | postgres`，切换后需重跑
> `npm run db`（重新生成 Prisma client）。详见 [docs/quickstart.md](docs/quickstart.md)。

## 架构

```
src/core/          技术核心（不含业务）：CRUD 引擎、注册表类型、路由工厂、鉴权守卫、通用表单
src/lib/           基础设施与装配：prisma、auth、模块总注册表、单实例 crud
src/modules/       示例模块（演示如何扩展）
src/app/           Next.js App Router：动态 API 路由 + 通用管理页
src/app-config.ts  运行时配置注入点（业务路径、品牌、token 头名）
```

核心只认识 `ModuleDef`，不认识任何业务表名。业务差异通过 `CrudOptions`
（过滤模式、派生钩子、批量删除、审计字段）注入。详见 [docs/module-guide.md](docs/module-guide.md)。

## 安全

- `.env` 已 gitignore；`.env.example` 只含占位符。
- 生产环境**必须**设置 `JWT_SECRET`（≥32 字符）；v0.1.1 起缺失或过弱会 **fail-fast 报错**，不再回落到公开弱密钥。
- 会话 Cookie 默认适配 HTTP 直连部署；**仅当通过 HTTPS 服务时**设置 `COOKIE_SECURE=true`
  （否则浏览器会丢弃 Secure Cookie，出现「登录成功却被踢回登录页」）。
- 依赖安全：`npm run audit:prod` 检查生产依赖漏洞，CI 每次运行都会执行。
- 机器 token 通道默认关闭；启用方式见 [docs/machine-token.md](docs/machine-token.md)。
- 报告漏洞请走 [SECURITY.md](SECURITY.md)，不要开公开 issue。

## 许可

[MIT](LICENSE)
