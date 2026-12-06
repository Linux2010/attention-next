# 研究：attention-next 快速接入 Codex / Claude Code 等 Agent 的方案分析

> 创建：2026-11-30 ｜ 状态：分析完成，待拍板 ｜ 影响：v0.2.2-plan 需重排
> 需求原文：「如何快速接入 codex、cc、等这种 agent，我们做的是集成 acp 方案也可以」

## 1. 问题定义：先拆清「接入」的两个方向

「把 Codex / Claude Code 接进平台」实际包含两条**互补而非二选一**的线：

| 线 | 角色 | 形态 | 协议 |
|---|---|---|---|
| **线 1：宿主面（Agent Console）** | 平台作为 **client**，把 agent 拉成子进程托管 | 管理端新增「Agent 会话」页：人 ↔ agent 对话、看工具调用、审批权限 | **ACP**（Agent Client Protocol） |
| **线 2：工具面（MCP Server）** | 平台作为 **MCP server**，被 agent 当工具调 | agent 通过 MCP 工具直接读写平台 CRUD（复用 registry 自描述） | **MCP**（Streamable HTTP） |

两者关系（官方口径）：**ACP 连「界面 ↔ agent」，MCP 连「agent ↔ 工具/数据」，组合使用**。只做线 1，agent 进来只会聊天没有抓手；只做线 2，交互散落在各家 CLI 里。基座的正确形态是两个都提供、分层交付。

## 2. 方案对比

### 2.1 线 1（宿主面）四个候选

| 方案 | Agent 覆盖 | 工程量 | 产品可控性 | 与 Non-goal 边界 | 判定 |
|---|---|---|---|---|---|
| **A1 自研 ACP client**（官方 TS SDK `@agentclientprotocol/sdk` 1.0） | **42+ 认证 agent**：Claude Code（claude-agent-acp 0.76）、Codex（codex-acp 1.11）、Gemini CLI（原生 `--acp`）、OpenCode、Cursor、Copilot CLI、Qwen Code、Kimi CLI、Devin… | 中：SDK 封装了 JSON-RPC framing，需自建 stdio↔WS 桥 + 审批 UI | **高**：流式回复、tool_call/plan 展示、**权限审批（session/request_permission）**、会话恢复、模型/模式配置全在协议面 | ✅ 只做接入平面 | ⭐ **推荐** |
| A2 `@mcpc-tech/acp-ai-provider`（ACP→Vercel AI SDK 桥） | 同 A1 | 小（npm 装完即用） | 中低：AI SDK 抽象**吃掉 permission 审批流、fs/terminal 授权面**；host-side tool 走 TCP callback，复杂度后置 | ⚠️ 接近 runtime 语义 | 备选：M2 前的原型验证 |
| A3 headless CLI（`claude -p --output-format stream-json` / `codex exec --json`） | 每家单独适配，N agent × N 私有 schema | 单 agent 快，规模化差 | 低：权限交互、取消、恢复各家不一，无标准流 | ✅ | ❌ 逆生态：ACP 已把这件事标准化，自己重写适配层就是重复造基座——违背本仓初衷 |
| A4 直连模型 API（Anthropic/OpenAI SDK 自建 loop） | 全部模型，但不是 agent 产品 | 大 | 高 | ❌ **违反 Non-goal**（自建推理循环/上下文/编排 = openhorse 领地） | ❌ 永不 |

### 2.2 线 2（工具面）一个候选

| 方案 | 说明 | 判定 |
|---|---|---|
| **B MCP server（Streamable HTTP）** | 2026-07-28 规范已转**无状态**：单端点 POST、无握手、无 Session-Id、Header 路由（`Mcp-Method`/`Mcp-Name`）、Bearer 认证 | ⭐ **必做**，与 A1 配套。认证直接复用机器 token 通道；工具清单从 `MODULES` registry 生成（每个可写模块 = list/get/create/update/delete 五个工具，inputSchema 从 `FieldDef` 推导） |

## 3. 为什么 ACP 是正解（生态事实，2026-11 核实）

1. **LSP 式收敛已发生**：2025-08 Zed+Gemini 发布 → 2025-10 JetBrains 加入 → 2026 年初 Registry 上线（42 款认证 agent，接入必声明 authMethods，CI 校验握手）→ Zed / JetBrains 全系 / VS Code / Neovim / Emacs / Obsidian 均有 client 实现。
2. **三大主流 agent 全覆盖**：Claude Code 与 Codex 走官方维护的适配器（`@agentclientprotocol/claude-agent-acp`、`@agentclientprotocol/codex-acp`，2026-07 由 Zed 移交 ACP 组织），Gemini CLI 原生支持。接一次 client = 一次接入全部。
3. **协议能力正好覆盖产品需要**：`session/update` 流式（文本/思考/tool_call/plan）、`session/request_permission`（→ 做成管理端审批弹窗 + 审计）、会话恢复（2026-04 稳定）、模型/模式/推理等级配置（2026-02 稳定）、取消。
4. **官方 TS SDK 1.0**：`@agentclientprotocol/sdk`，`client()` API，另有 Rust/Python/Java/Kotlin。
5. **团队知识复用**：orion-studio（Zed fork）侧本就有 ACP 实践，两端打通可共享经验。

## 4. 边界裁决：不破 Non-goal

goal 文档规定本仓不做 Agent runtime（推理循环、工具编排、上下文管理）。ACP 方案的边界：

**做（接入平面）**：agent 进程生命周期管理、stdio↔WebSocket 传输桥、权限审批 UI、会话审计、MCP 工具面、agent registry 配置（command/args/env 模板）。

**不做**：任何 model API 调用、prompt 模板、上下文窗口管理、工具编排逻辑、agent 间协作。推理全部发生在 agent 二进制（claude/codex/gemini）内。

**裁决口令**：`src/` 里不出现模型 API key、prompt 字符串、agent loop —— 出现即越界（与「出现业务名即警报」同级的反指标）。

## 5. 架构

```
浏览器「Agent 会话」页 ⇄ WebSocket ⇄ Next.js ACP Host（spawn 子进程 + JSON-RPC 桥 + 审批弹窗 + 审计表）
                                          ⇅ ACP (JSON-RPC over stdio)
                        [claude-agent-acp] [codex-acp] [gemini --acp] [opencode acp] …
                                          ⇅ MCP (Streamable HTTP + Bearer 机器 token)
                        attention-next MCP server（/api/mcp，工具从 MODULES 生成）→ CRUD engine
```

## 6. 风险清单

| 风险 | 处置 |
|---|---|
| ACP v2 仍是草案，远程 HTTP/WS 未定稿 | 只做**本地 stdio spawn**（v1 稳定面）；锁 SDK/协议版本；忽略未知字段；远程模式等 v2 定稿另立 plan |
| 服务器侧进程托管（僵尸、并发失控、资源泄漏） | 进程池 + 会话租约（TTL 自动回收）+ 单用户并发上限 + 崩溃自动清理；不 keep-alive 空会话 |
| agent CLI 登录态在服务器侧（claude /login、codex login、Google 登录） | 平台**不碰 agent 凭据**：由部署者各自登录，env 注入路径文档化；平台只管进程不管账号（参考 GUO editor 先例） |
| Gemini 不支持动态 MCP（须预配置） | MCP 注入按 agent 分档支持矩阵写进文档；不支持的平台提示部署者预配置 |
| 适配器路线滞后原生一层（CC/Codex 都是适配器） | 接受；版本跟随适配器 release，Registry 有每小时自动更新机制 |
| WS 会话认证 | 复用现有 JWT 登录态；机器 token 通道服务 MCP server；`PUBLIC_PATHS` 不新增任何 agent 路径 |

## 7. 分层落地建议

| 里程碑 | 内容 | 工程特征 |
|---|---|---|
| **M1 工具面** | `/api/mcp`（Streamable HTTP + 机器 token）+ registry→tools 生成器 + 工具级 RBAC | 纯增量、不碰核心；原 v0.2.2-plan P2（`?schema=full`）并为此的 schema 源 |
| **M2 Console MVP** | ACP Host（spawn + stdio↔WS 桥 + agent registry 配置）+ 会话页（流式聊天/tool_call/plan）+ 权限审批弹窗 + 会话审计表（新 `agent_session` 类表进 core schema） | 官方 SDK；核心引擎零改动，新增独立模块 |
| **M3 产品化** | 会话恢复/历史、多 agent 并发管理、配置页、fs/terminal 授权策略 | 按真实使用反馈排期 |

## 8. 对 v0.2.2-plan 的影响（待拍板）

| 选项 | 内容 | 取舍 |
|---|---|---|
| **选项 1（推荐）** | v0.2.2 重聚焦为「Agent 接入」= M1 + M2 MVP；原 plan 的 P0 生成器、P1 hooks 顺延 v0.2.3 | 直接兑现用户意图；P2 的 schema 工作并入 M1 不浪费 |
| 选项 2 | v0.2.2 维持脚手架原案，v0.2.3 = M1，v0.2.4 = M2 | 稳但慢两拍，且与本次需求错位 |

**需要拍板的决策点**：
1. 选项 1 还是 2？
2. M2 Console 形态：管理端新菜单「Agent 会话」（推荐）还是独立页面？
3. agent 凭据策略：部署者配置（推荐）还是平台托管登录态？
4. 首发支持哪些 agent：建议 claude-agent-acp + codex-acp + gemini --acp 三条预设，其余走自定义 command。

## 9. 事实来源（核实于 2026-11-30）

- ACP 协议/Registry/SDK：agentclientprotocol.com、acpserver.org（42 agent、5 语言 SDK、v2 草案边界）
- Claude Code 适配器：`@agentclientprotocol/claude-agent-acp`（原 @zed-industries/claude-code-acp）；Codex 适配器：`@agentclientprotocol/codex-acp`（原 @zed-industries/codex-acp，2026-07 归档移交）
- MCP 无状态规范（2026-07-28）：Streamable HTTP 单端点、Header 路由、弃用 HTTP+SSE（mcp-docs.cn / learnagent.org）
- Web 宿主 ACP 先例：@mcpc-tech/acp-ai-provider（ACP→AI SDK 桥）
