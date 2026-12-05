# 子 Agent 模型池（DSH 桌面版）

> 2026-11-30 13:20 用户新增豆包 DeepSeek Flash 与 teleai 模型；本文件记录可用路由、配置位置和使用规则。

## 1. 已加入白名单的路由

DSH 桌面版配置：C:/Users/Administrator/.dsh/profiles/desktop/cordis.patch.yml 的
subagent-model-selection-settings.allowedModels 已追加：

| Provider | Model | 用途 |
|---|---|---|
| doubao | person-deepseek-v4-1-flash-261017 | 豆包 DeepSeek V4.1 Flash；快速小任务、批量检查 |
| teleai | telechat3-438b-a24b | 长上下文分析、资料整理 |
| teleai | xing4.0-29b-a4b | 通用实现/审查备选 |
| teleai | xing4.0-29b-intent | 意图/需求整理备选 |
| teleai | xing4.1-preview | 预览模型，代码/分析备选 |

原有可用 provider：qoder、codearts、our-free-model（OFM 的全部免费模型保持原状）。

## 2. 生效条件（重要）

- DSH 的「子 Agent 模型白名单」是**启动时加载**的；编辑 config 后，当前已打开的会话不会热更新。
- **重启 DSH 桌面版**后新开的会话才会在 list_subagent_models 里看到 doubao / teleai。
- 重启后在干活会话里先调用 list_subagent_models()；若仍看不到，说明该会话的 Agent 预设没有加载这份 desktop 配置，先报告，不要硬试 provider。

## 3. 派工规则（沿用 playbook 第 7 节）

- 只把**独立、单文件、验收明确**的小任务派给子 agent：读文件、跑搜索、生成规格、单测补齐、截图核对。
- **核心逻辑自己写**：日循环、结算、存档迁移、数值、拖拽状态机（T32）不派子 agent。
- 每个子任务 60 秒 smoke 先行；失败 1 次换模型，连续 2 次主 agent 自己做。
- 子 agent 不许改 package.json / vite.config / tsconfig / lockfile，不许装依赖。
- 派工记录写进 docs/agent-log.md（沿用旧规矩）。

## 4. 2026-12-06 实测（lead 会话）

| Provider / Model | 结果 |
|---|---|
| codearts / deepseek-v4.1-flash-1017 | ✅ 子 agent 正常完成，closing message = OK |
| codearts / openpangu-2.1-pro | ✅ 子 agent 正常完成，closing message = OK |
| qoder / dfmodel | ❌ 2 次都激活但无 closing message（失败） |
| our-free-model / big-pickle | ❌ 无 closing message（失败） |
| our-free-model / deepseek-v4.1-flash-free | ❌ 无 closing message（失败） |
| our-free-model / nemotron-3.5-lightning-free | ❌ 无 closing message（失败） |
| our-free-model / stepfun-ai/step-5-preview | ⏱ 3 分钟未结束，已手动停止 |
| doubao / person-deepseek-v4-1-flash-261017 | ❌ child LLM route not allowed for this Session |
| teleai / telechat3-438b-a24b | ❌ child LLM route not allowed for this Session |

**结论**
- 当前 lead 会话实际可用：**codearts 两个模型**；qoder 与 OFM 的多个模型能激活但无产出；doubao / teleai 被会话策略拒绝。
- 截图里的「接手 it-shop 项目第七批任务」会话自报同样只有 qoder / codearts / our-free-model，且两次 OFM 审查子 agent 都无 closing message；结论一致。
- NekoAPI 是生图渠道，不是 LLM 子 agent provider，list_subagent_models 不会列出，不能作为子 agent 调用。
- 虽然 ~/.dsh/profiles/desktop/cordis.patch.yml 已写入 doubao/teleai allowedModels，但运行中的会话策略没有加载它（可能被当前 Agent 预设覆盖）。要真正放开，需要在「Agent 预设 / 子 Agent 模型」里把这两组模型加入当前预设，重启 DSH 后新会话生效。

## 5. 当前状态

- 2026-11-30 14:03 已写入 desktop profile patch；当前会话仍只显示 qoder / codearts / our-free-model（未重启）。
- 重启后由干活会话用 list_subagent_models() 复核一次，并把结果写进 docs/agent-log.md。
