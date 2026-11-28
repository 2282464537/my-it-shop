# 第 1 批任务书（2026-11-28 白天批）

> 读者：itshop 干活会话。**读完直接开工，不要反问**；有歧义取"最简单可行"的方案，并在汇报里写明取舍。
> 依据：`docs/consultant-brief.md`、`docs/director-playbook.md`、`docs/director-log.md`（08:31 基线核实）、`docs/decisions.md`（用户五条拍板）。

---

## 0. 开工前（5 分钟，对不上就停手）

1. `git status` 干净，当前在 `master`（HEAD 应为 `a8bff0e` 或其后）。
2. `corepack pnpm test` → 期望 **233 passed / 36 files**。
3. `corepack pnpm build` → 期望通过，JS gzip ≈ **383 kB**。
4. **若报 `spawn EPERM`**：这是沙箱档位问题（workspace-write 禁止 node 派生子进程），让用户把会话切到 **danger-full-access**，**不要**再搭 tsc + shim 绕行。
5. 建分支 `day/2026-11-28`；本批所有提交在分支上，最后一次性 `merge --no-ff` 回 master。

## 任务总览

| # | 任务 | 工时 | 顺序 |
|---|---|---|---|
| T0 | **阻断 bug：面板遮挡主画面（用户已反馈）** | 2h | **最优先** |
| T0-B | **阻断 bug：报价页拒单软锁（用户第 2 天卡死）** | 3h | **最优先** |
| T1 | 文档一致性收口（4 处失真） | 1h | 先做 |
| T2 | 有系统 vs 无系统 数值对比报告（**只出数，不调参**） | 4h | 第 2 |
| T3 | 知识卡进维修单 + 知识本页面 | 6h | 第 3 |
| T4 | 试玩交付（一键启动 + 实机截图） | 2h | 第 4 |
| T5 | 收口（合并 + 汇报） | 0.5h | 最后 |

---

## T0 · 阻断性 bug：面板遮挡主画面（先修这个，不然用户没法试玩）

**用户 09:01 试玩截图反馈**：`/?ui=day&tutorial=1` 打开后右侧两块面板叠在一起，手机维修面板被压住、「开始拆机」按钮被切掉，**根本没法操作**。

**已定位的病因（顾问核过源码，就是这三处）**

1. `src/ui/layout/Hud.tsx` 的 `<aside className={styles.parts}>`（“画风基准 / 可辨识特征清单”）是**美术验收用的开发面板**，却常驻在玩家界面。它的 `Hud.module.css .parts` 是 `position: fixed; top: 20px; right: 22px; width: 356px; z-index: 10`。
2. `src/ui/game/PhoneRepairScreen.module.css .panel` 是 `position: fixed; top: 88px; right: 24px; width: 470px; z-index: 5`。
   → 两者都贴右边：**356px 的装饰层（z-index 10）压在 470px 的操作层（z-index 5）上面**，维修面板右边约三分之一连按钮一起被吃掉。
3. `470px` 只有 `@media (max-width: 640px)` 兜底，**640–1280px 之间会溢出窗口**，没有 `max-width` 约束。
**因果证据（你自己先验一遍再动代码）**：`/?ui=day&tutorial=1&hud=0` —— `App.tsx` 第 149 行是 `{hud && <Hud />}`，关掉 hud 后画风基准面板消失、维修面板完整可点。**如果 hud=0 时还挡，说明另有面板也贴右边（OrderCard 340px / CustomerQueue 460px），一并查。**

**怎么改**

1. **画风基准面板改成只在 `?debug=1` 时出现**：`App.tsx` 已有 `debug` 参数（`p.get('debug') === '1'`），传给 `<Hud debug={debug} />`，`Hud` 内部条件渲染 `<aside>`。默认玩家界面不出现。
2. **把 z-index 分层写死并写进注释**：装饰层（Hud 的 header/footer）≤ 10；**所有要点的面板 ≥ 20**；弹层 / 引导卡 ≥ 30。
3. **操作面板不许贴边重叠**。推荐做法（若截图证明更差可换，但要在汇报里说明）：`PhoneRepairScreen .panel` 改 `width: min(470px, calc(100vw - 48px))`，并加 `@media (max-width: 1280px) { .panel { left: 24px; right: auto; } }` —— 左侧 `DayLoopDemo .center` 卡只在 `top: 84px` 一带出现，横向错开后不会撞。
4. **顺手改掉玩家会困惑的开发文案**：`Hud.tsx` 第 17 行 “MVP · 日循环 · T4 放置 · 1B 换屏” → 玩家向文案（如 “营业中 · 装机 · 换屏”），或在 debug 下才显示原文案。

**验收（必须贴截图，不能只写“改好了”）**
- 四档窗口宽度各截一张 `/?ui=day&tutorial=1`：**1280×720 / 1600×900 / 1920×1080 / 本机 2548×1382**，存 `docs/shots/layout-1280.png` 等。
- 每张图自查三条：① 屏幕中央 60% 没有面板压着 3D 画面 ② 维修面板的「开始拆机」等按钮完整可见可点 ③ 没有面板越出窗口边界。
- 补一张 `?debug=1` 的对比截图（证明画风基准清单只在 debug 下出现）。
- 补一张 `?hud=0` 的对比截图（证明关掉 hud 后维修面板完整可点，因果对得上）。
- 测试至少 +1：把显隐规则抽成纯函数（如 `shouldShowBenchmarkPanel(debug)`），断言 `debug=false` 不显示。UI 布局本身不做单测，**用截图作证据**。
- commit：`fix(ui): 面板遮挡主画面 + 画风基准清单改 debug 门控`

---

## T0-B · 阻断性 bug 二：报价页「拒单」后原地打转（用户第 2 天卡死）

**现象（用户 09:11 截图反馈）**：第 2 天 12:00，订单「送方案 · 小林同学」预算 ¥4100，页面自己写着“这个预算挑不出达标且能赚钱的配置，建议拒单”，但「这单接不了」是灰的、点「拒单」又回到同一位顾客 —— **这一天永远走不完，玩家被软锁**。

**病因（源码已核）**

1. `src/game/dayLoop.ts` 的 `REJECT_ORDER`（约 216 行）只写了 `{ ...state, current: undefined, phase: 'CustomerQueue' }`，**没有把这位顾客从 `state.queue` / `state.queueOrders` 里移除**。
   对比同文件 `DELIVER`（约 266 行）是有移除的：`queue.filter(c => c.id !== served)` + 同步 `queueOrders`。
   → 结果：拒掉的单永远留在队列里，同一单可以无限次接待、无限次拒，**形成软锁**。
2. 第 2 天就生成出「预算 ¥4100、`planOptions` 无任何达标方案」的整机单。手册与 README 的口径是「前两天是教学期」，教学期出现无解单与定位不符。

**怎么改**

1. `REJECT_ORDER` 按 `DELIVER` 的写法移除当前顾客（`queue` 与 `queueOrders` 同步 filter），并**给拒单定一个成本**（推荐：时间 +30 分钟、口碑不变；写进 `docs/balance.md`）。
2. **任何情况下都留一条能走完的路**：拒单后若 `queue` 空了或 `clock >= CLOSE_MINUTES`，直接进 `DayEndReport`（照抄 `DELIVER` 第 268 行的判定）。
3. **教学期（第 1–2 天）的 PC 单必须可行**：要么在 `generateOrders` 里把教学期预算下限抬到“最便宜达标配置的报价”，要么在无解时自动换成能做的单（维修单 / 降低要求）。**二选一，别两套都做**。
4. **加防软锁不变量**：任何动作序列下 `queue.length === queueOrders.length`；并补回归用例 `PICK_CUSTOMER → REJECT_ORDER` 之后队列少 1、同一 id 不能再被接待。

**验收**
- 回归用例必须复现原始 bug：第 2 天只有一单且不可行 → 拒单 → 队列空 → 进入 `DayEndReport`（**不允许停在 CustomerQueue**）。
- 20 种子 × 前 2 天：不出现“整机单无可行方案”（若某种子确实出现，测试里要写明为什么可接受）。
- 手动：`/?ui=day&tutorial=1&hud=0` 连玩到第 3 天不出死循环，截图 `docs/shots/softlock-fixed.png`。
- commit：`fix(dayloop): 拒单移除队列条目 + 教学期保底可行单 + 防软锁不变量`

---

## T1 · 文档一致性收口

**为什么**：08:31 核实发现 4 处活文档写的数字/状态已经和代码不符，会误导下一个接手的人。

1. **`docs/balance.md` 第 4 节曲线表**重写。数据来源二选一：
   - 优先 `node scripts/sim10.mjs --seeds 20`；
   - 若该脚本跑不动，就用 `corepack pnpm vitest run tests/game/difficultyCurve.test.ts` —— 它会 console.table 打印 20 种子的逐日表，那**就是**实跑值。
   表格列保持：天 / 接单中位 / 营收中位 / 固定成本 / 利润中位 / 利润 P10 / 利润最差 / 固定占比。
   表下那句"第 3–5 天均值 → 第 6–10 天均值、降幅 %"**必须用重算后的数字**（08:31 实测约 ¥1596.7 → ¥172 / 89%，以你这次跑出来的为准）。第 5 节"库存与人力使实际更宽松"的口径**保留不删**。
2. **`docs/status.md`** 顶部"当前状态"改成：**233 例 / 36 文件全绿；`tsc --noEmit` + `vite build` 已在本机真跑通过（JS 383 kB gzip）；已并入 master（f720021）**。把"Known issues（沙箱 spawn EPERM）"改写成：该限制只在 workspace-write 档位出现，用 danger-full-access 可直接跑，`.night-verify/` 仅是后备。
3. **`README.md`**：测试数 167 例 / 229 例 → **233 例**；删掉"night/2026-11-28 分支，未并 master"这类过期说法；性能段落补一句"**集显未实测，按决策 D1 由 perfGovernor 自动降档兜底**"。
4. **`docs/handover.md`** 第 3 节（环境问题）按第 2 条同口径改写；第 1 节的"期望 229"改 233。5. **`docs/director-playbook.md` 第 6 节坑表补一行**："开发/验收面板常驻玩家界面（画风基准清单压住维修面板）→ 开发类面板一律 `?debug=1` 门控，可操作面板 z-index ≥ 20"。

**验收**
- `grep -rn "167 例\|229 例\|预计 229\|未并 master" README.md docs/status.md docs/balance.md docs/handover.md` 无命中。
- `overnight-log.md` / `director-log.md` **不许改**（历史流水保留原貌）。
- 测试仍 233 绿、build 过。
- 单独 commit：`docs: 修四处失真（曲线表/状态/README/交接）`

---

## T2 · 有系统 vs 无系统的数值对比（**本批只出数**）

**为什么**：`sim10` 的口径仍是"没库存、没员工、没回收"，所以"实际玩比表宽松"一直是定性猜测。用户决策 D2：**先把数字跑出来，再谈要不要调参**。

**做什么**
1. 新增纯函数 `src/game/simSystems.ts`：`simulateWithSystems(seeds, days)`，返回 `{ baseline, withSystems }` 两套逐日统计（口径与 sim10 一致：中位 / P10 / 最差 / 固定成本 / 现金）。
   - **必须复用** `inventory.ts` / `staff.ts` / `recycle.ts` / `economy` 的既有规则，**不许复制规则、不许改这些文件的行为**。
   - `baseline` = 现有 `simulateManySeeds` 的结果，直接调用，别重写。
2. 固定剧本（写死在函数里，不要做成参数面板）：
   - **B 场景（有系统）**：第 3 天签老何（日薪 300，签约费 450）；每天开店前按"下一单缺件"用现成 ready/delayed/blocked 判定决定采购（缺件且有现货替代就换，没有就加急买 1 件）；每周收 1 台办公整机（成色 60），翻新后第 6 天卖出。
   - 剧本若某天现金不够就**跳过该动作**（自然形成"穷则拖单"），不许贷款、不许负现金。
3. 新增 `scripts/sim-systems.mjs --seeds 20`（照抄 sim10.mjs 的调用方式），能复跑。
4. 新增 `docs/balance-with-systems.md`，**必须出现这三个数**：
   - A（无系统）20 种子中位累计利润
   - B（有系统）20 种子中位累计利润
   - 差值百分比 =（B − A）/ A
   附逐日对比表。
5. **判定线**：差值 ≤40% → 结论写"**不需要调参**，本批结束"；>40% → 在报告里给**建议值**（改 RENT_BUMP 420 → X、订单预算系数），**但本批一行数值都不许改**。

**验收**
- 报告里有上面三个数 + 逐日表。
- 测试 233 → **≥236**，新增用例至少 3 条：① 同种子两次调用结果完全相同（确定性）② B 场景每天现金 >0 ③ 两套都跑满 10 天且每天都有统计行。
- `node scripts/sim-systems.mjs --seeds 20` 能跑出表。
- build 过。commit：`feat(sim): 有系统/无系统数值对比 + 报告（只出数不调参）`

**边界**：不改 RENT_BUMP、不改订单预算系数、不改工时与验收标准。改了就是超范围。

---

## T3 · 知识卡进维修单 + 知识本页面

**T3a · 维修单当场出卡（1h）**
- `PhoneRepairScreen` 的风险事件提示、以及翻车的记录处，用现成 `pickCardForFlop` / `cardByCode` 挂换屏知识卡（标题 + 一句话结论），口径与"翻车收藏"完全一致。
- **不许写新文案**（卡池只有 13 张，用现成的）。
- 测试 +1：换屏翻车后能取到对应卡。

**T3b · 知识本页面（4h）**
- 新页面 `KnowledgeBook`：13 张卡按标签分组浏览；每张可展开看完整白话；**可标已读，未读有标记**。
- 入口两处：设置页一个「知识本」按钮 + 日循环"今日小知识"卡片点进去。
- 已读集合进**日存档**：新增 `readCards` 数组字段，存档版本 `DAY_STATE_VERSION` 升到 **3**，附带 v2 → v3 迁移（老存档补空数组），迁移必须有测试。
- 验收：13 张卡都在；点开即已读、刷新后还在；v2 老存档进游戏不崩。
- 测试 +3（迁移、已读持久化、标签分组）。
- commit：`feat(knowledge): 维修单挂卡 + 知识本页面（存档 v3）`

**不许做**：改卡文案、删任何现有测试、把知识本做成"通关收集"（不许出现"关卡/通关"字样，测试里已有这条边界，保持）。

---

## T4 · 试玩交付

1. `package.json` **只允许**加一行脚本：`"play": "node scripts/play.mjs"`。新增 `scripts/play.mjs`：若 `dist/` 不存在先提示跑 build，然后起静态服务（端口 5178）并打印 `http://127.0.0.1:5178/?ui=day&tutorial=1`。
2. 用真浏览器把 4 个结构稿换成实机截图（**新增 .png，不删 .svg**）：`docs/shots/inventory.png` / `staff.png` / `recycle.png` / `knowledge.png`，另加 `docs/shots/knowledge-book.png`。
3. `README.md` 的"怎么玩"补三行小白指引：打开 → 点「开门」→ 跟着首日引导走；不知道点什么就点亮的按钮。

**验收**：`corepack pnpm play` 能打印 URL 并起服务；5 张 PNG 存在且不是空白图；README 有那三行。

---

## T5 · 收口

- `git checkout master && git merge --no-ff day/2026-11-28`（**先确认测试 233+ 全绿、build 过**）。
- 写 `docs/shift-log-2026-11-28-day.md`：时间线 / 每任务做了什么 / 测试数变化 / 提交哈希 / 剩余问题。
- 给用户的汇报用这张表：逐条 ✅/❌ + 一句说明 + 提交哈希 + 截图路径 + Blocked。

---

## 纪律（违反一条整批退回）

- 测试只增不减；不许删已有测试、不许 force push、不许改历史。
- 不许改 `vite.config.ts` / `tsconfig.json` / lockfile；不许装新依赖。
- 每个任务**单独 commit**，一个 commit 只干一件事；单轮改动超 15 个文件就停手写日志。
- 数值：**本批不许调任何平衡参数**（T2 只出报告）。
- 卡住超过 30 分钟 → 写进 `docs/status.md` 的 Blocked 段，继续下一任务，别硬磕。
