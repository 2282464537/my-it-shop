# 通宵作业日志（overnight-log）

## 2026-11-28 02:15 · 交接准备（由上一任总监写入）

**已完成**
- `docs/director-playbook.md`（80f7137）：项目定位、用户 7 条硬要求、架构铁律、验收标准、11 个踩过的坑、子 agent 实测表、通宵协议、沟通方式
- `docs/director-kickoff.md`（92434cb）：通宵任务清单与硬约束
- 基线：HEAD 含上述两文件；167 测试全绿；`tsc --noEmit` + `vite build` 通过；工作树干净

**配置改动（需重启 DSH 生效）**
- `~/.dsh/profiles/desktop/cordis.patch.yml`：
  - `agent-default-model` → `provider: codearts / model: deepseek-v4.1-flash-1017 / reasoningEffort: max`（原来是 qoder/dfmodel）
  - 子 agent 白名单 +2：`codearts/deepseek-v4.1-flash-1017`、`qoder/dfmodel`（现共 41 条路由）
  - 备份：`cordis.patch.yml.bak-director-20261128`
- 生效条件：DSH 重启一次。**未重启时**，新会话仍用 qoder/dfmodel，子 agent 只有 qoder 可用

**环境**
- 显示器超时已关闭（monitor-timeout-ac 0），睡眠/休眠为"永不"（0x0）→ 机器不会睡
- `corepack pnpm 12.23.0` / `npm 11.19.0` 可用

## Next（下一轮从第 1 项开始）

1. SKU 级库存 / 交期 / 缺货替代（配件级库存、缺货延期、替代件推荐；3 个用例 + 1 图）
2. 员工系统 + 工资固定成本（招 1–2 人；并入 fixedCosts；日报显示人力成本；3 个用例 + 1 图）
3. 二手回收 / 翻新 / 出售（recycle 订单类型；回收→翻新→出售链路；压货贬值）
4. 真实集显性能复核（`?quality=perf` 与默认档；测不到就在 art-direction 写清"待真机验证"）
5. 主线/对手/负面事件骨架（第 5/15/30 天三个节点 + 1 个竞争对手 + 2 个负面事件）
6. 余力：3D 拖拽装配原型、1B 写实叠层

## 硬停手条件（命中即停，只写日志）
- 测试红且 15 分钟未修好
- 同一任务连续 3 次失败
- 单轮改动 >15 文件
- git 冲突或未预期文件删除

## 02:15 · 定时任务已创建（供早班核对）

- schedule id: `schedule-5f62dfa0-9575-4edd-bf13-eff7f4f0a817`
- 标题「我的IT小铺通宵制作」，每 30 分钟一次，共 24 次（约 12 小时，到 2026-11-28 约 14:00）
- target: new_once（同一新会话连续接力，保持上下文）
- prompt 内含：读 playbook/overnight-log、跑基线、逐项做、每项 commit、硬停手条件

## 待用户确认生效的一步

配置改动（默认模型 → codearts/deepseek-v4.1-flash-1017 max；子 agent 白名单 +codearts/+qoder）写在
`~/.dsh/profiles/desktop/cordis.patch.yml`，备份为 `cordis.patch.yml.bak-director-20261128`。

**需要重启 DSH 一次才生效**；重启前新会话仍用 qoder/dfmodel、子 agent 只有 qoder。
重启方式：退出托盘图标 → 重新打开 DeepSeek Agent。重启后新建对话即自动使用 codearts/max 与 41 条子 agent 路由。

## 02:30–02:55 · 夜间批次 1（分支 night/2026-11-28）

**环境发现**：本机沙箱禁止 node 派生进程（`spawn EPERM`），`pnpm test`（vitest→esbuild）与 `vite build` 均无法运行。
绕行：`it-shop/.night-verify/`（gitignore）用 `tsc` 编 CJS + 自制 vitest shim，能跑全部单测；**打包验证只能等早班**。
基线复核：绕行跑出 **167/167**，与上一任记录一致 → 基线可信，才开始改代码。

**做了**：SKU 级库存 / 交期 / 缺货替代（提交 `7c6f6f2`）
- `src/game/inventory.ts`：34 SKU 计数、品类交期（GPU 3 天…内存 1 天）、加急 -1 天 +12%、在途合并、替代件（兼容性 + 价格上限 135% + 接近度排序）、接单三档判定。
- `dayLoop`：BUY_SKU / 到货入库 / 交付扣件并冲抵已付采购款；开局库存不计占用 → 难度模型不动。
- UI：`InventoryPanel`（采购页）+ 方案卡「备件 齐 / 等 N 天 / 缺货」+ 缺货禁接单。
- 测试 **167 → 180**（新增 `tests/game/inventory.test.ts` 13 例），`tsc --noEmit` 通过。
- 图：`docs/shots/sku-inventory.svg`（结构稿，沙箱起不了浏览器）。

**下一步**：员工系统 + 工资固定成本（Next 第 2 项）。

## 02:55–03:00 · 夜间批次 2：员工系统 + 工资（提交 `adc72c6`）

- `data/staff.ts` / `game/staff.ts`：4 名候选人；技师把装配 60→40 分钟（封顶）、换屏 30→23 分钟；前台接受度最高 +5%、无翻车日 +1 口碑；签约半天工资、解雇赔 3 天。
- `dayLoop`：`staff` 字段 + HIRE/FIRE；工资并入打烊固定成本与欠款链路；接单/交付工时按技师算。
- UI：采购页 `StaffPanel` + 日报「员工工资」行；结构稿 `docs/shots/staff-payroll.svg`。
- 测试 **180 → 188**，`tsc --noEmit` 通过。
- 风险：员工让工时变短，营业时长内可多接 1 单 —— 难度曲线模型（sim10）没雇人，仍是「无员工基线」，实际玩会更宽松。早班若要保难度，可把 `RENT_BUMP` 或订单预算系数微调；本轮不动数值。

**下一步**：二手回收 / 翻新 / 出售（Next 第 3 项）。

## 03:00–03:10 · 夜间批次 3：二手回收（提交 `08c8d1e`）+ 交接点

- `game/recycle.ts`：行情 5 条、收价=市价×(15%+35%×成色)、卖=市值×(55%+35%×成色)、翻新把成色拉到 85（成本 12%，只值当修低成色机）、每天贬值 1.5%。
- `dayLoop`：`recycleStock` + BUY_USED/REFURBISH/SELL_USED，跨天自动贬值；卖出计入累计利润。
- UI：采购页 `RecyclePanel`（货架 + 行情，标注「修了赚不赚」）；结构稿 `docs/shots/recycle-loop.svg`。
- 测试 **188 → 195**，`tsc --noEmit` 通过。

### 本轮累计
| 项 | 结果 |
|---|---|
| 分支 | `night/2026-11-28`（master 未动，仍是最后可玩版本） |
| 提交 | `7c6f6f2` 库存 · `adc72c6` 员工/工资 · `08c8d1e` 回收 · 3 个 docs 提交 |
| 测试 | 167 → **195**（+28，30 文件），`tsc --noEmit` 通过 |
| 打包 | **未验证**（沙箱 `spawn EPERM`，见下） |
| 图 | `docs/shots/sku-inventory.svg`、`staff-payroll.svg`、`recycle-loop.svg` |

### 环境限制（早班必看）
本机沙箱禁止 node 派生任何子进程：`spawn EPERM`。影响：
- `corepack pnpm test`（vitest 要起 esbuild 服务）→ 失败；
- `corepack pnpm build`（vite build）→ 失败；
- Playwright / 浏览器截图 → 无法启动。
绕行：`it-shop/.night-verify/`（已 gitignore）用 `tsc` 编 CJS + 25 行 vitest shim 跑单测，结果与 `pnpm test` 语义等价（只覆盖 7 种断言 API，本项目全部用到）。
**早班第一件事**：在允许派生进程的环境跑一次 `corepack pnpm test && corepack pnpm build`，确认 195 例与打包都过，再决定是否并回 master。

### 风险与交接
1. **难度漂移**：库存/员工/回收都让实际经营比 sim10 基线宽松（sim10 仍是「无库存无员工」模型）。若早班实测太容易，先调 `RENT_BUMP`/订单预算系数，别动工时。
2. **配件成本冲抵**：只有 UI 传 `buildSkus` 时才会从结算成本里扣已付采购款；若以后新增直接 `DELIVER` 的路径，记得一起传，否则配件会被算两次钱。
3. **开局 9 件库存是白送的**（¥5.4k 货值），第 1–3 天利润会比旧基线高，这是有意的「店铺启动资产」。
4. **回收放在打烊后的采购页**，白天不能收货——如果之后要做「白天有人上门卖旧机」，需要新的日间事件入口。

### Next（下一轮从这里挑）
1. 主线 / 对手 / 负面事件骨架（第 5/15/30 天节点 + 1 个竞争对手 + 2 个负面事件）——**没动过，仍是空白**。
2. 集显 60fps 复核（`docs/art-direction.md` 第 9 节写了可直接照做的规程，需要真机 + 浏览器）。
3. 3D 拖拽装配原型、1B 写实叠层（长期后置）。
4. 把「事件系统里的收货（stock +1）」接到 `recycleStock`，让随机事件真正影响回收线。

### 停手条件核查
- 测试红 15 分钟未修：未发生（唯一一次红是我自己写错测试断言，3 分钟内改掉）。
- 同任务 3 次失败：未发生。
- 单轮改动 >15 文件：未发生（最大一批 8 个文件）。
- git 冲突 / 误删文件：未发生。

## 03:10–03:25 · 夜间批次 4：主线 / 对手 / 负面事件骨架

- `data/story.ts`：3 个主线节点（第 5/15/30 天，达标发奖、错过不罚）、对手「快修 3C」（第 6 天起压预算 0.98→0.92）、2 个负面事件（技工被挖角 / 消防检查）。
- `game/story.ts`：`milestoneForDay` / `milestoneProgress` / `rewardFor` / `rivalPressure` 纯函数。
- 接入：打烊发奖（`milestoneClaims` 防重复）+ `generateOrders` 乘对手预算系数（第 6 天起，真实生效）。
- UI：开门卡片显示节点目标与进度、第 6 天起显示对手文案；日报显示「主线达成 + 奖励」。
- 测试 **195 → 204**（新增 story 9 例），20 种子难度曲线测试仍全绿。
- 注意：`rivalPressure` 只压预算，不改验收；下限 0.92 是刻意留的（再压会和 dayProfile 的 0.9 叠成负体验）。

**下一步**：集显复核需要真机/浏览器（规程在 `docs/art-direction.md` 第 9 节）；3D 拖拽装配与 1B 写实叠层仍是长期项。

## 03:30–03:50 · 夜间批次 5–7（提交 `2ba6107` / `68c6c25` / 事件收货）

**基线**：204/204（绕行单测）→ 本轮结束 **217/217**，`tsc --noEmit` 通过。

- **存档迁移 v1 → v2**：`dayMigrations.ts` 补齐 phase 3 新字段，旧存档不再崩面板；坏存档/未来版本返回 null。这是上一轮我自己埋的坑，先补。
- **自适应画质**：把 qualityStore 的判定抽成纯函数 `perfGovernor.ts` 并补 6 例测试；新增 **draw calls / tris 超预算连续 3 次直接降档**（集显兜底）。App 的 dpr/阴影口径也收到 `renderParams` 一处。
- **事件接回收**：`used-deal` 收货改成进回收货架（带市值/成色），不再是泛用 stock 计数；平衡测试价值轴补 `recycle`。
- 环境限制不变：`pnpm test` / `pnpm build` / 浏览器截图在本沙箱都跑不了，早班务必补跑。

**下一步**：集显复核（真机）、主线结局与对手主动事件链、PWA 更新提示、3D 拖拽装配（长期）。

## 03:55–04:10 · 夜间批次 8：三十天阶段评价 + 对手主动事件链（测试 222）

- **阶段评价**：第 31 天起显示三档小结（稳住 / 小有名气 ≥¥60k+口碑 65 / 人生巅峰 ≥¥120k+口碑 85）。刻意不写"通关/关卡"，评价后继续经营（有测试断言这两个词不许出现）。
- **对手事件链**：\`rival-poach-customers\`（第 8 天）、\`rival-buy-parts\`（第 10 天）、\`rival-second-shop\`（第 20 天），事件池 24 → 27，均无全赢选项。
- 测试 **217 → 222**，\`tsc --noEmit\` 通过。
- 说明：对手的"主动行为"目前只到事件 + 预算系数两层；若要更狠（真抢单/真开分店抢客），需要日循环层面加队列竞争，属下一阶段大改，本轮不动。

**下一步**：PWA 后台更新提示与版本迁移（playbook 第 8 项）→ 3D 拖拽装配（长期）。集显复核仍需真机。

## 04:30–04:50 · 夜间批次 9：知识卡系统（提交 `d54d0be`，测试 229）

**为什么**：四大支柱里「真能学到技术知识」一直是缺口——只有 14 条规则 hint，翻车记录又只写原因不解释。

- `data/knowledge.ts`：13 张卡覆盖 **sim 全部 17 个规则码** + 换屏 / 验收 / 毛利三张业务卡；每张一句话结论 + 2–4 句白话。
- `game/knowledge.ts`：查码、覆盖率报告、翻车挑卡（关键词优先 / kind 兜底 / 已看过不重复）、今日小知识按天轮换。
- UI：开门卡片「今日小知识」+ 翻车收藏每条记录下方直接挂对应卡。
- 测试 **222 → 229**，`tsc --noEmit` 通过；图 `docs/shots/knowledge-cards.svg`。
- 边界：卡文案经测试断言不含「漏洞利用 / 固件下载 / 绕过锁 / CVE- / 通关 / 关卡」。

**下一步**：把 `cardByCode` 接进装配拦截面板（RuleIssue 旁边直接展开卡片）；PWA 更新提示；3D 拖拽（长期）。集显复核仍需真机。

## 04:50–05:00 · 装配拦截接知识卡（测试仍 229）

- `AssemblyPanel` 每条 issue 下方按 `code` 挂知识卡（标题 + 一句话结论），撞规则当场就能看到「为什么」。
- 三处入口至此全部打通：开门小知识 / 装配拦截 / 翻车收藏。
- 测试 229/229，`tsc --noEmit` 通过。

**上下文提醒**
## 05:00 · 本轮停止新增改动（上下文接近上限）

**基线**：229/229 全绿，`tsc --noEmit` 通过，工作树干净，分支 `night/2026-11-28`。

**为什么停**：本会话已连续跑 6 轮，上下文接近上限；`compress` 连续三次返回「外部分摘要候选全部失败 / exhausted」（服务额度耗尽，非配置问题），历史无法折叠。继续加功能的风险（改到一半上下文断掉、留下半成品）大于收益，因此本轮只做收口，不再动代码。

**尚未完成（都在等外部条件，不是进度问题）**
1. 集显 60fps 实测——需真机 + 浏览器，规程见 `docs/art-direction.md` 第 9 节。
2. `pnpm test` / `pnpm build` 真机验证——本沙箱禁止 node 派生子进程，只能绕行跑单测。
3. PWA 后台更新提示、3D 拖拽装配、1B 写实叠层——需要浏览器/美术资源，建议白天做。


## 06:30–06:45 · 事件池体检（提交见下，测试 232）

- `events.ts` 新增 `eventPoolStats(ctx)`：可选事件数 / 总权重 / 对手与负面事件占比。
- 3 例守卫生效：第 1 天池子 ≥8 且新事件尚未解锁；第 30 天全池开放但**对手 <20%、负面 <15%**（防止以后加事件把池子带偏）；无重名、权重全为正。
- 测试 **229 → 232**，`tsc --noEmit` 通过。

**说明**：这是本轮能做的最后一项"不需要浏览器/真机"的活儿（数值卫生）。剩下三项（集显实测 / PWA 更新提示 / 3D 拖拽与 1B 写实）都必须有浏览器或美术资源，沙箱里做不了。

**上下文**：`compress` 累计 9 次返回 `reason=exhausted`（外部分摘要服务额度耗尽），换范围、加 `summaryMaxChars` 都不行，已停止重试。**后续轮次请开新会话**，读 `docs/handover.md` 一页纸即可接手。


## 07:00–07:20 · 30 天跨系统集成马拉松（提交 `c578ccf`，测试 233）

**动机**：夜里六个新系统是分四轮加进去的，彼此耦合（库存→交付扣件→结算冲抵；员工→工时→接单；回收→跨天贬值；事件→回收货架）。单测都只测自己那一块，缺一条"跑满 31 天不出事"的兜底。

- 新增 `tests/game/marathon.test.ts`：31 天循环，依次走开门收货 → 事件选择 → 第 3 天雇技师 → 第 5/12 天收货翻新卖出 → 接单（缺件加急采购）→ 交付扣 8 件 → 打烊结算（含工资/欠款/主线）→ 次日贬值。
- 每个阶段断言不变量：现金有限且非负、口碑 0–100、库存非负、员工不超池、回收市值>0、主线奖励不重复、`delivered ≥ 1` 且 `purchased > 3`（现金有限时本来就会拖单，这条用例考的是不变量不是经营成绩）。
- 测试 **232 → 233**，`tsc --noEmit` 通过。

**压缩状态**：`compress` 已累计 11 次 `reason=exhausted`（含单独压 1.1K 的极小范围），确认是外部分摘要服务额度耗尽，非范围过大。后续轮次请开新会话。


## 07:30–07:50 · 确定性回正（提交见下，测试 233）

- 审计 `src/sim` / `src/game` 里的随机与时间调用：持久化时间戳（`packDaySave` / `flops.createdAt`）可接受；**发现 `sim/quote.ts` 的 `roll ?? Math.random()` 让 sim 层自带随机**，违反手册里「sim 全是纯函数、确定性、可单测」。
- 修法：`NegotiationInput.roll` 改为必填，随机性移到调用方（`QuoteScreen` 传 `Math.random()`），测试本来就注入固定值 → 233/233 全绿、`tsc --noEmit` 通过。
- 其余 `Math.random` 只出现在 UI 层（`PhoneRepairScreen` / `DayLoopDemo`），符合分层。

**压缩**：`compress` 已 14 次 `reason=exhausted`（含 1.1K 极小范围），确认服务额度耗尽，停止重试。

**给下一任/早班的三句话**
- 先跑 `corepack pnpm test && corepack pnpm build`，再决定是否并回 master（分支未合，master 仍是最后可玩版本）。
- 若要继续加功能，**开新会话**读 `overnight-log.md` + `status.md`，别在这个会话里接着改。
- 难度偏松的根因是 sim10 基线不含库存/员工/回收；要收紧先调 `RENT_BUMP` 与订单预算系数。
：本会话已跑 5 轮，累计上下文很大，且 `compress` 连续两次返回「外部分摘要候选全部失败/exhausted」（不是配置问题，是服务额度耗尽），历史无法折叠。**下一轮建议直接开新会话**，先读 `docs/overnight-log.md` + `docs/status.md` 再接活；所有进度、环境限制、风险都已写在文档里。





## 08:20 · 早班核实与并分支（由上一任总监执行）

- 夜间批次实际已跑完：`night/2026-11-28` 共 **28 个提交**（phase 3：SKU 库存 / 员工 / 回收 / 主线 / 存档 v2 / 自适应画质 / 知识卡）
- 实测 **233 测试全绿**（36 文件）、`tsc --noEmit` + `vite build` 通过（JS 383 KB gzip）
- 已执行 `git merge --no-ff night/2026-11-28` → **master = f720021**，工作树干净
- 夜间定时任务 `schedule-5f62dfa0` 已**暂停**（它每 30 分钟重复派活会造成重复开工）；需要再跑时用 `docs/next-shift-plan.md` 重新建
- 新增 `docs/consultant-brief.md`：给 it-shop 工作区新开的顾问会话的启动材料

**给顾问会话的第一句话**：读 `docs/consultant-brief.md` + `docs/director-playbook.md`，然后跑一遍 `corepack pnpm test && corepack pnpm build` 确认基线 233 绿。

