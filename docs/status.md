# 项目状态（docs/status.md）

## 2026-11-30 15:35 · 第 8 批复核：T31–T35 全部通过（独立复跑）
- 实跑 **338 例 / 56 文件全绿**；build 通过（JS **406.97 kB gzip**、CSS **12.85 kB gzip**）；`DAY_STATE_VERSION = 7`。
- 复核 `dragAssembly.ts` / `DragAssemblyStage.tsx` / `DragAssemblyPanel.tsx` / `DayLoopDemo.tsx` / `App.tsx`：拖拽状态机确定性、错误卡映射、Workbench 禁用逻辑、键盘模式兜底都在。
- 红线：`git diff 857ec8f..HEAD` 无 fixedCosts / quote / acceptance / pcOrder / reputation / difficulty。
- 备注：T33 单 commit 17 文件超 15 文件软限（已在 shift log 说明）；报告 build 407.00 vs 实测 406.97（取整差）；触屏/减少动效未真机。

## 2026-11-30 15:10 · 第 8 批收口（三面墙灰盒 + 单件拖拽）
- **338 例 / 56 文件全绿**；build 通过（JS **407.00 kB gzip**、CSS **12.85 kB gzip**）；DAY_STATE_VERSION = 7。
- T31 三面墙灰盒 + 左墙配件 / 右墙工具道具；T32 拖拽纯状态机；T33 GPU 单件拖拽 + 螺丝刀 + 错误知识卡；T34 接进日循环 Workbench（未装好禁用、键盘模式兜底）。
- 截图：b8-walls-1280.png / b8-walls-1440.png / b8-drag-lift.png / b8-wrong-slot.png / b8-screwed.png / b8-day-gate.png / b8-day-done.png。
- 性能：D3D11 headless 实测 **138–140 FPS @1280×900**（本机 RTX 3060；?ui=day Workbench，46 calls / 2k tris）；真实桌面建议顾问复核。T33 单 commit 17 文件超 15 文件软限，原因见 docs/shift-log-2026-11-30-batch8.md。

## 2026-11-30 11:55 · 第 8 批任务书下发（三面墙灰盒 + 鼠标真实装配）
- 用户 11:50 确认「体验完了」，按 design-vision 第 9/10 节进入第 8 批。
- 任务书：docs/task-batch-8.md（T31–T35；先灰盒、只验证 GPU 单件、不改存档、不装依赖、不推 gh-pages）。
- 关键验收：鼠标 30 秒完成「墙上取卡 → 拖到 PCIe → 螺丝刀拧好」，装错必须出知识卡；拖拽时不能转相机。
- 当前基线：324 例 / 54 文件，build 402.56 kB gzip，DAY_STATE_VERSION = 7。
- **14:05 子 Agent 模型池**：豆包 DeepSeek Flash + teleai 的 telechat3-438b-a24b / xing4.0-29b-a4b / xing4.0-29b-intent / xing4.1-preview 已写入 DSH desktop profile 的 subagent 白名单；**需重启 DSH 后新会话生效**，详见 docs/subagent-models.md。

## 2026-11-29 20:42 · GitHub Pages 上线（对外试玩）
- 公开仓库：https://github.com/2282464537/my-it-shop（master = 源码，gh-pages = 构建产物）
- 在线试玩：**https://2282464537.github.io/my-it-shop/**（无需安装，浏览器打开即玩）
- 验证：Edge 实开正常渲染并进入第 1 天；Pages 状态 built；发布流程见 [deploy-github-pages.md](docs/deploy-github-pages.md)
- **21:44 修复**：根地址原来只显示可旋转的 3D 空场景（没有游戏 UI），现在裸链接默认进入日循环（开店准备 / 开门营业），已重推 gh-pages（build 402.56 kB gzip）
- 注意：仓库 public（源码 + docs 全部公开，无密钥）；以后每次发版重推 gh-pages 即可

## 2026-11-29 11:36 · 第 7 批补丁验收（T29 急单 + 截图）
- **324 例 / 54 文件全绿**；build 通过（JS **402.54 kB gzip**、CSS **12.44 kB gzip**）；`DAY_STATE_VERSION = 7`。
- **T29 急单**：第 2 天起一天最多 1 次；当天取、报酬 ×1.4（国产屏 660→924）；拒单口碑 −1；未完成次日取消 + 口碑 −5（不叠加普通超期 −2）。
- **第 7 批截图 7 张**已提交（`docs/shots/b7-*.png`），含 1440 宽屏回归；顺手修了便签横向裁切与工作台遮挡。
- 未完成：**用户真人试玩第 1–3 天**（第 8 批前置条件）；第 8 批任务书待写。

## 2026-11-29 03:00 · 第 7 批夜间自研（顾问直接执行）
- **318 例 / 54 文件全绿**；build 通过（JS **401.32 kB gzip**、CSS 12.25 kB gzip）；master 已并 `night/2026-11-29-batch7`。
- 新增**委托/寄放制**：接单不再直接开工，进便签（承诺取件日：换屏 +1 / 整机 +2），超期每天口碑 −2、拖满 3 天取消。
- 新增**便签纸 UI**（右侧一叠，四态色）。
- 未完成：急单事件（T29）、真实截图。详见 `docs/shift-log-2026-11-29-batch7.md`。

更新时间：2026-11-29 02:30

## 当前状态（2026-11-29 第七班 · 第 6 批收口）
- **测试：312 例全绿**（53 个测试文件；第 6 批新增 16 例）
- **类型/构建：**`tsc --noEmit` + `vite build` 已在本机真跑通过（JS 400.2 kB gzip / CSS 65.4 kB gzip）；master 基线 `07bb70b`
- **第 6 批完成：T23 手机外壳 / T24 采购 App / T25 左栏瘦身+电脑端 / T26 收口**（分支 `day/2026-11-29-batch6`，`merge --no-ff` 回 master；详见 `docs/shift-log-2026-11-29-batch6.md`）
- **第 5 批完成：T19 暗病回收/验机 / T20 赌坏机盲盒 / T21 拆件卖 / T22 收口**（分支 `day/2026-11-28-batch5`，`merge --no-ff` 回 master；详见 `docs/shift-log-2026-11-28-batch5.md`）
- **第 2 批完成：T6 ROI / T7 系统收益化 / T8 PWA 更新提示 / T9 收口**（详见 `docs/shift-log-2026-11-28-night2.md`）

## Done（第 6 批 · 买：手机 App 下单 + 快递物流）

### T23 手机外壳 + App 启动器
- 新组件 `src/ui/phone/PhoneShell.tsx`：右下角「📱 手机」悬浮按钮，滑出手机；Esc / 再点收起。
- 主屏 4 个 App：采购 / 闲鱼 / 知识本 / 设置；闲鱼复用 `FleaMarketPanel`，知识本复用 `KnowledgeBook`，设置复用 `SettingsPanel`（都加了 embedded/compact 模式，没有复制组件）。
- 尺寸 `min(380px, 100vw - 32px)` × `min(760px, 100vh - 80px)`，≤640px 全屏；PhoneShell 不依赖 Canvas/three、不读业务状态。
- 手机状态（开/关、当前 App）只在 React + URL 参数里，**不入日存档**。

### T24 采购 App：商品 / 下单 / 物流
- `src/ui/phone/PurchaseApp.tsx`：品类折叠；每行型号/现价/交期/加急价/库存（有/无）；点行展开数量 1–5 + 加急，下单前显示「预计第 N 天到货」「届时应付 ¥X」。
- 物流页每行运单号（确定性，如 SF1131-001）/ 状态（已下单 / 运输中 / 明天到 / 已到货）/ 到货日 / 应付金额；顶部固定未付款在途合计 + 赊账额度剩余（第 3 批口径）。
- 下单只 dispatch `BUY_SKU`；价格、交期、额度全部调用 `src/game/inventory.ts` 既有函数，UI 不重算。
- 纯逻辑测试 `tests/ui/phonePurchase.test.ts` 7 例（含 BUY_SKU 落库金额/到货日与 App 预估一致）。

### T25 左栏瘦身 + 电脑端入口
- 左栏只保留当天要做的事：顾客队列 / 报价 / 工作台 / 打烊日报；采购、闲鱼、员工、回收从手机/「💻 电脑」打开。
- 新增 `src/ui/desktop/ComputerShell.tsx`：电脑窗口，App 为采购 / 闲鱼 / 员工 / 回收；采购与手机同一组件、同一份 `DayState.inbound`。
- 打烊后左栏只剩「今日收尾」卡：现金、库存、明天固定成本、手机/电脑提示、「收工进入下一天」。
- 1440×900 实测：左栏滚动高度 = 可视高度 = 212px（不需要滚动）。

### T26 收口
- `--no-ff` 合回 master；本日志 + 截图；测试 296→312（+16），构建通过。

## Done（phase 3 · 夜间批次 1：SKU 级库存）

### 规则（`src/game/inventory.ts`，纯函数）
- **34 个 SKU 单独计数**，不再用"备件库存 N 件"笼统计数；开局自带 9 件入门机常用件（约 ¥5.4k 货值），中高端件空仓。
- **品类交期**：显卡 3 天；CPU / 主板 / 电源 / 机箱 2 天；内存 / 硬盘 / 散热 1 天。**加急 -1 天，加价 12%**。
- **在途单**：`{ skuId, units, arriveDay }`，到货日（含）才并入库存；同 SKU 同到货日自动合并。
- **替代件**：同品类 + 有现货 + 过 `sim/compatibility` 兼容检查（接口 / DDR 代数 / 限高 / 限长 / 电源瓦数与 12VHPWR）+ 价格不超过原型号 135%，按评分接近度再按价格差排序。
- **接单前三档判定**：`ready`（齐件或能顺手换替代）/ `delayed`（等得起交期）/ `blocked`（缺货且交期赶不上，禁接单）。

### 接进日循环
- `DayState` 新增 `inventory: StockMap` / `inbound: InboundShipment[]`；新动作 `BUY_SKU { skuId, units, expedite }`（扣现金、进在途、算货架占用）。
- `NEXT_DAY` / `START_DAY` 自动收货；`DELIVER` 带 `buildSkus` 时扣 8 件并把**已付采购款从本次现金成本里冲掉**（配件不重复计钱）。
- **开局库存不计每日占用**（`stockUnits` 仍只统计采购量），所以既有难度曲线 / 固定成本模型完全不变；`sim10` 与 `threeDays` 数值未受影响。

### UI
- 新增 `InventoryPanel`（采购页）：按品类折叠，显示库存 / 在途（第 N 天到）/ 交期 / 现价 / 加急价，一键进 1 件。
- 选方案卡片新增「备件 齐 / 等 N 天 / 缺货」；缺货赶不上交期时接单按钮禁用并列出可换型号。
- 结构稿：`docs/shots/sku-inventory.svg`（沙箱无法起浏览器，本轮用 SVG 结构稿代替实机截图）。

### 测试
- `tests/game/inventory.test.ts` 13 例：开局库存、缺件判定、替代兼容性、交期与加急、在途入库、三种判定、交付扣件、日循环四件套。

## Done（phase 3 · 夜间批次 2：员工系统 + 工资固定成本）

### 规则（`src/data/staff.ts` + `src/game/staff.ts`，纯函数）
- 人才市场 4 人：技师（小周 45 / 老何 85）、前台（阿梅 60 / 阿燕 82），标日薪与技能。
- **工时**：装配 60 分钟 → 技师 45→49 分钟、85→40 分钟（封顶 40）；换屏 30 → 最低 22 分钟。
- **前台**：接受度加成 = 技能/100×5%（最高 5%）；**无翻车日**额外 +1 口碑，有翻车不加。
- **钱**：签约费 = 半天工资；日薪计入打烊固定成本（和房租同一条欠款链路）；解雇赔 3 天工资。

### 接进日循环
- `DayState.staff`、`HIRE` / `FIRE` 动作；`ACCEPT_ORDER` / `SETTLE_DONE` 的工时改读 `assemblyMinutes` / `repairMinutes`（技师生效）。
- `settleFixedCosts` 的 `due` 增加 payroll，`lastCosts.payroll` 进日报。

### UI
- 采购页新增 `StaffPanel`：现有员工（解雇带赔偿价）、在招候选（技能/日薪/签约费）、日薪合计。
- 日报新增「员工工资」一行；结构稿 `docs/shots/staff-payroll.svg`。

### 测试
- `tests/game/staff.test.ts` 8 例：工时封顶、接受度上限、录用/重复雇/钱不够、解雇赔偿、工资结算与欠款、前台口碑、接单工时、人才市场自洽。


## Done（phase 3 · 夜间批次 3：二手回收 / 翻新 / 出售）

### 规则（`src/game/recycle.ts`，纯函数）
- 行情 5 条（办公整机 / 网吧整机 / 3060 / iPhone 12 / 碎屏安卓），标市值与成色。
- **收价** = 市价 × (15% + 35% × 成色)；**卖价** = 当前市值 × (55% + 35% × 成色) → 收进当天转手就有 ~50% 毛利。
- **翻新**：成本 = 市值 12%，成色拉到 85，只能做一次；`refurbDecision` 会直接告诉你「修了赚不赚」，低成色机才值当。
- **压货贬值**：每天 −1.5%（四舍五入到元，最低 ¥1）。

### 接进日循环
- `DayState.recycleStock` + `BUY_USED` / `REFURBISH` / `SELL_USED`；`NEXT_DAY` 自动贬值；卖出计入 `totalProfit`。

### UI
- 采购页 `RecyclePanel`：货架（翻新 / 卖出，带「修了赚不赚」判断）+ 今日行情（收价 / 预估卖出并列）。
- 结构稿 `docs/shots/recycle-loop.svg`。

### 测试
- `tests/game/recycle.test.ts` 7 例：成色定价单调、贬值曲线、翻新值不值、翻新成本随市值、收货/卖出现金、修不了与重复修、跨天贬值。

### 设计位置
- 这门生意不占装配工时，和「接单装机」抢同一个营业日；单台毛利 ¥500–700，低于一单整机（¥1500+），但周转快、不看客户预算。


## Done（phase 3 · 夜间批次 4：主线 / 对手 / 负面事件骨架）

### 数据（`src/data/story.ts`）
- **三个主线节点**（第 5 / 15 / 30 天）：每个节点只问一句「做到了吗」，达标发奖励，**错过不惩罚、不 Game Over**。
  - 第 5 天：累计利润 ¥8,000 → 奖励 ¥600 + 口碑 2
  - 第 15 天：口碑 65 → 奖励 ¥1,200 + 口碑 3
  - 第 30 天：累计利润 ¥60,000 → 奖励 ¥3,000 + 口碑 5
- **对手「快修 3C」（老段）**：第 6 天开张，压订单预算 0.98 → 0.95（第 15 天）→ 0.92（第 30 天），**下限 0.92**，不与 dayProfile 的惩罚叠加成负数压力。
- **两个负面事件**：`poach-staff`（技工被挖角）、`safety-check`（消防检查），已并入事件池（22 → 24），和既有事件同一把尺子：任意两个选项互不占优。

### 规则与接入（`src/game/story.ts` + `dayLoop`）
- `milestoneForDay` / `milestoneProgress` / `rewardFor` / `rivalPressure` 全是纯函数。
- 打烊 `CLOSE_SHOP`：节点达标 → 加钱加口碑、记 `milestoneClaims`（不重复发）、`milestoneHit` 进日报。
- `generateOrders` 的预算系数乘上 `rivalPressure(day).budgetScale`（第 6 天起生效）；**20 种子难度曲线测试仍全绿**，说明压价幅度在模型可承受范围内。

### UI
- 开门卡片：节点日显示主线标题/目标/当前进度；第 6 天起显示对手提示。
- 打烊日报：达成节点显示「主线达成：… 奖励 ¥X + 口碑 Y」。

### 测试
- `tests/game/story.test.ts`（9 例）：节点日映射、进度口径、达标发奖/不重复、未达标不罚、口碑节点、对手压价单调且下限、负面事件入池与不占优、负面事件触发日。

### 没做的
- 主线**结局**、对手的主动行为（抢客/挖人/开分店的具体事件链）留到后续；目前对手只是预算系数 + 文案。


## Done（phase 3 · 夜间批次 5–7：存档迁移 / 自适应画质兜底 / 事件收货）

### 5. 存档迁移 v1 → v2（`2ba6107`）
- 新增 `game/dayMigrations.ts`：`migrateDayState` 把 phase 2 老存档补齐 `inventory / inbound / staff / recycleStock / milestoneClaims`，数组字段一律兜底；坏存档与未来版本返回 null（宁可开新档）。
- `daySaves.ts` 的 IndexedDB 读取、`serializeDayState` / `deserializeDayState` 全部走同一套迁移，版本号 `DAY_STATE_VERSION = 2`。
- **这是上一轮引入的真实风险**：不迁移的话，老存档进游戏会让员工/库存面板直接 `.map` 到 undefined 崩溃。

### 6. 自适应画质判定抽成纯函数 + 开销兜底（`68c6c25`）
- 新增 `game/perfGovernor.ts`：`decideQuality` 纯函数——低帧（<48）连续 6 次降档、高帧（≥58）连续 20 次回升（回升刻意比降档慢），**draw calls > 140 或 tris > 250k 连续 3 次直接降档**（集显兜底：帧率还够但已经贴天花板时提前降）。
- `qualityStore` 只负责读写状态；`FpsProbe` 把 calls/tris 一起上报；`renderParams` 统一 dpr 与阴影口径（App 消费）。
- 这一条**不能替代集显实测**，但能保证换台机器时画面自己往下调，不会一开弹层就掉帧。

### 7. 事件「二手捡漏」接回收货架（本批）
- `EventEffects` 新增 `usedListing`：事件收进来的机器按回收货架计价（市值 1400 / 成色 60），不再只涨一个泛用 `stock` 计数。
- 现金仍只按事件写的 `-450` 扣，**不额外计采购款**；平衡测试的价值轴补了 `recycle` 一档，否则「花钱收货」会被误判成严格劣势。

### 测试
- 204 → **217**（迁移 6 例 + 自适应画质 6 例 + 事件收货 1 例），31 → 33 个测试文件。


## Done（phase 3 · 夜间批次 8：三十天阶段评价 + 对手主动事件链）

### 三十天阶段评价（`game/story.ts`）
- `stageReviewFor({ day, totalProfit, reputation })`：**第 31 天起**给一次「三十天小结」，按成绩分三档——
  - `survive` 稳住了（没暴富也没关张）｜`known` 小有名气（≥¥60k 且口碑 ≥65）｜`peak` 人生巅峰（≥¥120k 且口碑 ≥85）。
- **不是通关、不是剧情锁**：没有"关卡/通关"字样，评价出现后继续开门做生意（测试里有专门一条断言不许出现这两个词）。

### 对手主动事件链（`data/story.ts`）
- 3 个只跟对手有关的事件，按天逐步解锁：`rival-poach-customers`（第 8 天起，挖客户）、`rival-buy-parts`（第 10 天起，扫货）、`rival-second-shop`（第 20 天起，开第二家店）。
- 每个都是「花钱/让价 vs 丢顾客/丢时间」的二选一，**没有全赢选项**（与既有 22 个事件同一把尺子）。
- 事件池 24 → 27；`rivalPressure` 的预算系数（0.98/0.95/0.92）继续独立生效。

### 测试
- 217 → **222**（对手事件 2 例：解锁日与不占优；阶段评价 3 例：生效日、三档边界、口径不含关卡词）。


## Done（phase 3 · 夜间批次 9：知识卡系统）

### 为什么做这条
体验支柱 3 是「真能学到技术知识」。项目此前只有 `sim/compatibility.ts` 里的 14 条 hint（撞规则时弹一句），**没有成体系的卡**，翻车记录也只写原因不解释。这一条把它补上。

### 结构
- `src/data/knowledge.ts`：**13 张卡**，覆盖 sim 里全部 **17 个规则码** + 换屏 / 验收 / 毛利三张业务卡。每张 = 标题 + 一句话结论（大字）+ 2–4 句白话。
  - 兼容：CPU 插槽、DDR 代数、板型；功耗：电源瓦数、12VHPWR/8pin；散热：限高、TDP；空间：显卡限长；存储：M.2 槽数、PCIe 代际；业务：换屏流程、验收标准、毛利 vs 加价率。
- `src/game/knowledge.ts`（纯函数）：`cardByCode` / `coverageReport` / `pickCardForFlop`（关键词优先、kind 兜底、已看过不重复但教学优先）/ `dailyCard`（按天确定性轮换）/ `cardsByTag`。

### 入口（三处）
1. 开门卡片「今日小知识」：每天按天轮换一张（刷新页面同一天不变）。
2. 装配拦截：`AssemblyPanel` 的每条 issue 下方按规则码直接挂对应卡（标题 + 一句话结论），撞墙的当下就解释清楚。
3. 翻车收藏：每条记录下方直接给出对应的知识卡（换屏事故 → 换屏卡；验收返工 → 验收卡）。

### 边界（硬要求 7）
- 只讲原理与游戏内操作，不写真实漏洞利用 / 固件下载 / 绕过锁；测试里有专门一条断言卡文案不含这些词，也不含「通关 / 关卡」。

### 测试
- 222 → **229**（7 例：卡池自洽、17 码全覆盖且卡的 code 真实存在、查码、挑卡与去重、轮换确定性、按标签取卡、文案边界）。
- 结构稿：`docs/shots/knowledge-cards.svg`。

## Known issues（本轮环境）
- `spawn EPERM` 只在 **workspace-write** 档位出现（沙箱禁止 node 派生子进程）；切到 **danger-full-access** 后 `vitest` 与 `vite build` 都能在本机直接跑，不需要 shim。
- `.night-verify/`（已 gitignore）的 tsc + 25 行 vitest 兼容 shim 仅作为无权限环境的后备，不是正式验证手段。

## Previous（phase 2 修正批次）

## Done（phase 2 修正批次）

### 1. 难度曲线多种子检验
- `src/game/sim10.ts` 重写为 `simulateManySeeds(seeds, days)`：每种子独立订单种子（`day×7919+17+seedOffset`）与事件种子（`day×977+13+seedOffset`），返回每天的**中位数 / 第 10 百分位 / 最差**与固定成本占比。
- `node scripts/sim10.mjs --seeds 20` 跑 20 种子；`tests/game/difficultyCurve.test.ts` 断言：
  - 第 6 天固定成本比第 5 天高 ≥¥400（实测 +¥436）。
  - 第 6–10 天中位日利润比第 3–5 天**低 ≥30%**（实测 ¥1596 → ¥444，降幅 **72%**）。
  - 固定成本占营收比第 6 天后抬升 ≥10%；所有种子最差现金 > 0。
- 可视化：`/?ui=curve` 折线图（中位 / P10 / 最差三线 + 第 6 天标记 + 数据表），截图 `docs/shots/p2b-curve.png`。

### 2. 方案期望值（真实取舍）
- 新增 `src/game/reputation.ts`：
  - 口碑 → 订单预算 `repBudgetFactor = 1 + (rep−50)×0.5%`（钳 0.7–1.35），已接进 `generateOrders`。
  - `REP_TO_CASH = 120`（4 单/天 × 0.5% × ¥9000 × 18% × 4 天 ≈ ¥130）。
  - 返修真实现金损失 = 赔件 12% + 返修工时 ¥120 + 口碑 −3（折 ¥360）。
  - `expectedNetProfit()`：接受度 × [(1−返修率)(利润+小费) − 返修率×返修损失] + 接受度 ×(1−返修率)× 口碑加成 × ¥120。
- `pcOrder` 改为：先定性价比方案作 EV 基准 → 其余两套在**利润量级可比**的候选里选 EV 最接近的；报价用 `bestQuoteFor` 在 EV 曲线上取最优（不再固定毛利率）。
- `STYLE_TUNING` 参数表（风险 0.08/0.06/0.07、口碑 0/+1/+2、接受度修正 +0.02/+0.02/−0.02）写进 `docs/balance.md`。
- 报价页每张卡新增「期望净利」，截图 `docs/shots/p2b-ev.png`。
- 测试（`optionBalance.test.ts`）：8000/10000/12000/16000 四档 **EV 极差 ≤15%**（实测 0.9%–5.5%），且四轴两两不严格占优；公式手算核对。

### 3. 教学日
- `TEACHING_DAY = 1`，房租减半（¥310 vs ¥620），日报标题显示「（教学日）」，开门卡片绿字提示。
- 第 1 天订单预算上浮 ×1.12–1.20，且测试逐个断言 20 个种子的第 1 天订单**都能赚钱**（PC 必有达标方案、维修预算覆盖报价）。
- 截图 `docs/shots/p2b-teaching.png`。

### 4. 收口
- **收口时测试全绿**（新增 teachingDay 3、optionBalance 7、difficultyCurve 重写 5；当时的用例总数见 git 历史）。
- `tsc --noEmit` 与 `pnpm build` 通过；`docs/balance.md` 新增，README 与 status 已更新。

## Blocked / 未达验收
- **真实集显未验证**（本机仅 RTX 3060）。
- **3D 拖拽装配**、**1B 写实叠层**继续后置。
- 库存仍是「备件库存」单一入口，未做 SKU 级库存与交期。

## Next
1. SKU 级库存 / 交期 / 缺货替代方案。
2. 员工系统与工资固定成本。
3. 真实集显 60fps 复核。
4. PWA 后台更新提示与版本迁移。

## 截图 / GIF
- 本批：`docs/shots/p2b-curve.png`（多种子曲线）· `p2b-ev.png`（方案期望净利）· `p2b-teaching.png`（教学日日报）
- 上一批：`p2-options.png` · `p2-costs.png` · `p2-pressure.png`
- 既有：`tutorial-01.png` · `queue-01.png` · `settle-01.png` · `report-01.png` · `shop-01.png` · `mobile-day.png` · `mobile-repair.png` · `perf-hero.png` · `settings-01.png` · `t4-placement.gif` · `1b-repair.gif`
