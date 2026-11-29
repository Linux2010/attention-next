# 迭代计划：RuoYi Next → Attention Next 品牌重塑

> 创建：2026-11-29 ｜ 目标版本：v0.2.0 ｜ 分支：`rebrand/attention-next`
> 状态：计划完成，待开发

## 1. 目标与范围

将公开仓 `ruoyi-next` 重塑为 **`attention-next`**（仓库名 / 包名 / 品牌名 / 会话标识）。

**核心原则**：只改「品牌层」和「状态层」，**保留「技术兼容层」**。`sys_*` / `qrtz_*` 表名、RuoYi 接口语义注释是功能资产（零数据迁移卖点），不是品牌，不动。

**命名释义**：attention —— Transformer 的核心机制词；admin 的本质是「聚焦视图」。Tagline：*Register once, focus everywhere.*

## 2. 修改点清单（共 24 个文件，逐行定位）

### A. 品牌层（14 文件，必改）

| 文件 | 行 | 当前 | 改为 |
|---|---|---|---|
| `package.json` | 2 | `"name": "ruoyi-next"` | `"attention-next"` |
| `package.json` | 5 | description 含 "RuoYi admin backend" | "Schema-driven admin backend…" |
| `package-lock.json` | 2, 8 | `"name": "ruoyi-next"` ×2 | `"attention-next"` ×2（**只改根字段，不重算依赖树**） |
| `README.md` | 1 | `# RuoYi Next` | `# Attention Next` |
| `README.md` | 3, 8 | "重写的 RuoYi 管理端骨架" / "for RuoYi-style databases" | 去品牌化表述 |
| `README.md` | 18 | 表格项「RuoYi 兼容」 | 「RuoYi 表兼容」（保留卖点，去品牌前缀） |
| `README.md` | 26 | `cd ruoyi-next` | `cd attention-next` |
| `LICENSE` | 3 | `ruoyi-next contributors` | `attention-next contributors` |
| `CHANGELOG.md` | 3 | "记录 ruoyi-next 的版本变化" | "记录 attention-next 的版本变化" |
| `src/core/config.ts` | 12 | `serviceName: "ruoyi-next"` | `"attention-next"` |
| `src/app/layout.tsx` | 7-8 | title / description 含 "RuoYi" | 去品牌化 |
| `src/app/(app)/page.tsx` | 13, 15 | `<h1>RuoYi Next</h1>` / 描述 | Attention Next |
| `src/app/login/page.tsx` | 51 | `CardTitle` RuoYi Next | Attention Next |
| `src/components/admin-layout.tsx` | 136, 148 | 两处 `RuoYi Next` 链接文字 | Attention Next |

### B. 状态层（5 文件，改后会话/偏好失效一次）

| 文件 | 行 | 当前 | 改为 | 影响 |
|---|---|---|---|---|
| `src/lib/auth/jwt.ts` | 57 | `AUTH_COOKIE_NAME = "ruoyi-next-token"` | `"attention-next-token"` | 所有已登录会话失效 |
| `src/__tests__/cookie-options.test.ts` | 55 | 断言 `ruoyi-next-token` | 同步 | 测试 |
| `src/__tests__/middleware.test.ts` | 3 | mock `AUTH_COOKIE_NAME` | 同步 | 测试 |
| `src/components/theme-switcher.tsx` | 20, 38 | `localStorage "ruoyi-next-theme"` ×2 | `"attention-next-theme"` | 主题偏好重置 |
| `src/__tests__/crud.test.ts` | 5 | 用例名 "exposes RuoYi system modules" | "exposes system modules" | 仅文字 |

### C. 环境/CI 层（3 文件）

| 文件 | 行 | 当前 | 改为 |
|---|---|---|---|
| `jest.setup.ts` | 3 | `ruoyi_next_test` 库名 | `attention_next_test` |
| `.env.example` | 2 | `ruoyi_next` 库名 | `attention_next` |
| `.github/workflows/ci.yml` | env | `ruoyi_next_test` | `attention_next_test` |

### D. 技术兼容层（**保留，不改**）— 6 处

| 文件 | 行 | 内容 | 为何保留 |
|---|---|---|---|
| `src/lib/system-modules.ts` | 1 | "对标 RuoYi-Vue 的 ruoyi-admin" | 说明表来源，是卖点 |
| `src/core/crud/registry.ts` | 41 | "RuoYi '0' 存在 / '2' 删除" | 逻辑删除语义 |
| `src/core/crud/engine.ts` | 270 | "对齐 RuoYi DELETE /{ids}" | 接口语义 |
| `src/core/ui/use-dict.ts` | 18 | "对齐 RuoYi GET /system/dict" | 接口语义 |
| `src/app/api/dict/type/[dictType]/route.ts` | 6 | 同上 | 接口语义 |
| `src/lib/auth/password.ts` | 5 | "Compatible with RuoYi Java backend BCrypt" | 兼容性说明 |
| `README.md` | 18 / `docs/quickstart.md` 5-6 / `CHANGELOG.md` 63 | RuoYi 表兼容说明 | 零迁移卖点 |

### E. 仓库级操作（不在文件内）

1. **GitHub 仓库名**：`gh repo rename attention-next` —— 旧 URL 自动 301 重定向，star / issue / Release 保留
2. **本地目录**：`/Users/hope/hope-project/ruoyi-next` → `attention-next`
3. **git remote**：自动跟随 GitHub 改名；本地手动核对
4. **版本**：package.json `0.1.2` → **`0.2.0`**（cookie 名变化属破坏性变更，SemVer minor for 0.x）
5. **Release**：tag `v0.2.0` + GitHub Release（Latest），保留 v0.1.x 历史
6. **双仓同步**：`scripts/sync-core-from-upstream.sh` 中的上游路径要更新（在 hope-admin 仓）

## 3. 验收标准（DoD）

| # | 标准 | 验证方式 |
|---|---|---|
| 1 | 仓库名、包名、品牌名统一为 `attention-next` | `gh repo view` + `package.json` + 页面标题 |
| 2 | `src/` 内**零** `ruoyi-next` 品牌字样（Grep 大小写不敏感） | Grep `ruoyi-next\|RuoYi Next`，仅允许 D 类兼容说明 |
| 3 | D 类技术兼容说明**全部保留**（6 处） | Grep 逐条核对 |
| 4 | Cookie 名 = `attention-next-token`，theme key = `attention-next-theme` | 测试断言 + 运行时 Set-Cookie 头 |
| 5 | 双仓 6 个共享 core 文件**零漂移** | `sync-core-from-upstream.sh --check` |
| 6 | 本地 main = 远程 main = tag v0.2.0，工作区 clean | `git status` + `git ls-remote` |
| 7 | GitHub CI success，匿名 HTTP 200 | `gh run list` + `curl` |
| 8 | v0.2.0 为 Latest Release，旧 URL 重定向可用 | `gh release list` + `curl -I` 旧 URL |

## 4. 测试方案

### 4.1 静态门禁（本地，全绿才提交）

```
npm ci                      # lock 一致性（只改根 name 字段）
npx prisma validate         # schema 未受影响
npx next lint               # 零告警
npm run typecheck           # 0 错误
npm test -- --runInBand     # 24 用例全过
npm run build               # 成功
npm run audit:prod          # 0 漏洞
```

### 4.2 改名专项测试（新增）

1. **品牌残留扫描**：Grep 全仓 `ruoyi-next`（大小写不敏感），白名单仅 D 类 6 处 + CHANGELOG 历史版本条目
2. **Cookie 契约**：`cookie-options.test.ts` 断言新名；运行时登录测试检查 `Set-Cookie: attention-next-token=...`
3. **主题契约**：浏览器设主题 → 检查 `localStorage["attention-next-theme"]` 写入，`ruoyi-next-theme` 不再出现
4. **health 自描述**：`GET /api/health` 返回 `"service":"attention-next"`
5. **数据库名**：CI 用 `attention_next_test`，`npm test` 在 CI 环境通过

### 4.3 发布后验证（线上）

- `gh repo view Linux2010/attention-next` 可见、public
- 匿名 `curl` 旧 URL `Linux2010/ruoyi-next` 返回 301 → 新 URL
- CI success、Release Latest
- 双仓 core 同步脚本 `--check` 通过（上游路径已更新）

## 5. 风险与回滚

| 风险 | 处置 |
|---|---|
| GitHub 改名影响 CI badge / 外链 | 旧 URL 301 重定向；仓库内无硬编码 badge |
| Cookie 名变更导致会话失效 | 属预期；Release notes 明确告知重新登录一次 |
| package-lock 重算导致依赖漂移 | **只改根两处 name 字段**，禁止 `npm install` 重算 |
| 双仓 core 漂移 | 改完后跑 `--check`；上游路径在 hope-admin 同步脚本更新 |
| 回滚 | `git revert` 单个提交；GitHub 改名可逆（`gh repo rename ruoyi-next`） |

## 6. 执行顺序

1. ✅ 切分支 `rebrand/attention-next`
2. 按 A → B → C 三层替换（D 层不动）
3. 更新 `scripts/sync-core-from-upstream.sh`（hope-admin 仓）
4. 跑静态门禁 + 专项测试
5. 本地提交（不 push）
6. 待用户确认后：GitHub 改名 → push → tag → Release → 线上验证
