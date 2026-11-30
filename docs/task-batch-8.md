# 第 8 批任务书（2026-11-30 · 手感 + 场景：三面墙灰盒 + 鼠标真实装配）

> 读者：it-shop 干活会话。依据 docs/design-vision-2026-11-28.md 第 9/10 节、docs/design-drag-assembly.md、决策 D6 / D9。
> **本批是全项目最重的一次交互改造**。原则：**先灰盒、单件验证、能跑再铺开**。不要一次把 8 个零件全改成拖拽。

---

## 0. 为什么有这一批

现在日循环里的「本单装配」只是一张卡 + 一个「装配完成」按钮；3D 工作台是背景，PlacementAnim 只在预览路由里自动播放。用户要的是：

> 三面墙的小屋；工具、零件、待修机都放在墙上；干活时自己去墙上取工具和零件到工作台；鼠标拖动零件，装错 / 顺序错 / 用力过猛会损坏机器，失误要能归因。

本批只回答一个问题：**「自己从墙上拿一张显卡、拖到机箱、选螺丝刀拧好」这件事，手感成立吗？**
成立 → 下一批再铺开 CPU / 内存 / 散热 / 电源；不成立 → 只改交互，不返工全部场景。

| # | 任务 | 工时 | 顺序 |
|---|---|---|---|
| T31 | 三面墙灰盒 + 墙面道具（待修墙 / 工具墙 / 工作台墙） | 6h | 1 |
| T32 | 拖拽装配纯状态机 src/game/dragAssembly.ts | 3h | 2 |
| T33 | 3D 单件拖拽（GPU）+ 选工具 + 吸附 / 错误 + 知识卡 | 8h | 3 |
| T34 | 接进日循环 Workbench + 无障碍兜底 | 4h | 4 |
| T35 | 收口（测试 / build / 截图 / 日志） | 1h | 5 |

**开工前先跑** corepack pnpm test + corepack pnpm build，基线应为 **324 例 / 54 文件**、JS **402.56 kB gzip**；对不上先报告，不要改。

---

## 1. 本批硬边界（违反一条整批退回）

- **只做灰盒**：盒子 + 色块，不贴新材质、不做木纹 / 贴图 / PBR、不建写实模型。现有 StudioRoom / Workbench 的材质保留即可。
- **只验证一张显卡（GPU）**：其余 7 个槽位继续走现有流程（自动 / 点击）；本批不做 CPU、内存、散热、电源的拖拽。
- **不改存档**：DAY_STATE_VERSION 保持 **7**；装配进度是会话内 UI 状态，刷新重来，不写 DayState。
- **不装依赖**：不改 package.json / vite.config / tsconfig / lockfile。
- **不动平衡数值**：房租、预算、验收、工时、回收 / 闲鱼 / 盲盒 / 拆件全部不许动。
- **不删旧交互**：现有 2D AssemblyPanel 点击装配保留为键盘 / 无障碍 / 减少动效兜底。
- **不推 gh-pages**：本批 build 通过后由顾问验收、统一发布在线版。

---

## 2. T31 · 三面墙灰盒

**文件**：src/three/scene/StudioRoom.tsx（必要时微调 Workbench.tsx）

**结构**
- 现有后墙（带窗、工作台）保留；新增左右两面墙，形成一个 **U 形小屋**：
  - 左墙 x ≈ **-1.65**，右墙 x ≈ **+1.65**；从 z ≈ -1.0 延伸到 z ≈ +0.65；高 2.3–2.5m。
  - 墙体用 box / plane + 低饱和暖灰材质（不要大面积纯灰）；地面与墙交界不能漏缝。
- **左墙 = 待修 / 配件墙**：两层木架 + 6–8 个纸箱 / 手机盒色块（只是占位，不代表真实库存）。
- **右墙 = 工具 / 零件墙**：复用现有洞洞板，加：
  - 一把螺丝刀色块（T33 要能点选）；
  - 一个小托盘 / 盒子放显卡（T33 的拖拽起点）；
  - 2–3 个工具 / 零件占位物。
- 本次**墙面只做静态**：不要求点击取待修机、不要求库存联动；那是后续批次。

**验收**
- /?ui=day 与 /?view=hero 默认视角能看到三面围合，不是只有一张背景板。
- /?debug=1：draw calls **≤140**、tris **≤250k**；RTX 3060 上 /?ui=day ≥55fps。
- 1280×900 与 1440×900 各一张截图（docs/shots/b8-walls-1280.png / b8-walls-1440.png）。
- 现有截图路由 /?view=gpu|mb|case|stage 不被侧墙挡住；若必须调相机，在日志说明。
- commit：feat(scene): 三面墙灰盒（待修/工具/工作台）

---

## 3. T32 · 拖拽装配纯状态机

**新文件**：src/game/dragAssembly.ts（纯函数，不 import React / three）

    export type DragPart = 'gpu'
    export type DragTool = 'screwdriver' | 'tweezers'
    export type DragPhase = 'idle' | 'dragging' | 'snapped' | 'screwed' | 'error'
    export type DragError = 'wrong-slot' | 'no-tool' | 'wrong-tool' | 'dropped-outside'

    export interface DragState {
      phase: DragPhase
      part: DragPart | null
      tool: DragTool | null
      error: DragError | null
      slot: 'gpu' | null
      attempts: number
    }

    export function beginDrag(part: DragPart): DragState
    export function selectTool(s: DragState, tool: DragTool): DragState
    export function dropAt(s: DragState, slot: string | null, distance: number): DragState
    export function screw(s: DragState): DragState
    export function resetDrag(): DragState

**规则**
- 只有 gpu 是合法零件；合法落点是 gpu 槽（PCIe x16），距离阈值 **0.06m**（实现可微调，测试锁行为）。
- 落在别的槽（cpu / mem / m2 / psu…）→ error: 'wrong-slot'，零件回墙上，可重试。
- 落在桌面空白 → 'dropped-outside'（本批不摔坏，只是回原位）。
- 未拿工具就拧螺丝 → error: 'no-tool'；拿镊子拧 → 'wrong-tool'；拿十字螺丝刀 → 'screwed'。
- **禁止随机失败**：所有失败由输入决定，同输入同结果。

**测试（≥8 例，tests/game/dragAssembly.test.ts）**
1. 拿起 GPU → dragging；
2. drop 在 gpu 槽且距离 ≤0.06 → snapped；
3. drop 在 cpu 槽 → wrong-slot；
4. drop 在空处 → dropped-outside 且回 idle；
5. 无工具 screw → no-tool；
6. 镊子 screw → wrong-tool；
7. 螺丝刀 screw → screwed；
8. reset 回到 idle；9. 同输入结果确定（跑两遍相等）。

commit：feat(assembly): 拖拽装配纯状态机

---

## 4. T33 · 3D 单件拖拽 + 选工具 + 错误反馈

**新组件**：src/three/assembly/DragAssemblyStage.tsx（可复用 SLOT_SNAP / SLOT_COLOR / PART_SIZE；必要时把它们从 placement.ts 导出）

**交互**
- 显卡从右墙工具 / 零件架的托盘开始；鼠标按下 → 零件抬起（沿工作台平面 y≈0.80 拖动），**拖动时禁止 OrbitControls 转视角**，松开恢复。
- 靠近 GPU 槽 → 槽位高亮；松手吸附 + 200ms 下压 + 出现螺丝动画。
- 落在错误槽 → 槽位闪红 150ms，零件回起点；右下 / 左侧弹一张「失误说明 + 知识卡」。不允许静默失败。
- 工具：点右墙螺丝刀 → 手上出现工具；点 GPU 螺丝点，按 T32 规则判定。可以先做「手里有工具才显示螺丝点」的简化版。
- 触屏：pointer events，单指拖拽可用；工具按钮 ≥44px。
- 减少动效：跳过飞入 / 下压动画，但拖拽与错误判定保留。

**新知识卡（src/data/knowledge.ts）**
- k-pcie-slot：显卡要插**最长的 PCIe x16 槽**，短槽是 x1/x4，插不进去 / 带宽不够。
- k-tool-choice：固定显卡用**十字螺丝刀**，镊子 / 撬片只能拆排线，不能拧螺丝。
- 把 T32 的 wrong-slot / wrong-tool / no-tool 映射到这两张卡；coverageReport 测试不能因新增卡失败（有断言就同步调整，并在日志说明）。

**独立验证路由**
- 沿用 /?ui=assembly&view=stage&drag=1：只显示 3D 拖拽舞台（不接日循环），方便测试与截图。
- 现有 /?ui=assembly 默认仍走原 Panel + PlacementAnim，不许破。

**验收**
- 鼠标 30 秒内完成：墙面取卡 → 拖到 PCIe → 选螺丝刀 → 拧好；全程不转相机。
- 装错槽 / 没工具 / 拿错工具，各显示对应说明 + 知识卡；重试能成功。
- draw calls ≤140；截图 b8-drag-lift.png / b8-wrong-slot.png / b8-screwed.png。
- commit：feat(assembly): 3D 单件拖拽与失误反馈

---

## 5. T34 · 接进日循环 Workbench

**文件**：src/ui/preview/DayLoopDemo.tsx（必要时拆小组件）

- phase === 'Workbench' 且当前单是 **PC 整机**时：渲染 DragAssemblyStage，替代现在的纯文案卡片。
- 「装配完成，进入交付」按钮**默认禁用**，直到 GPU 状态为 screwed；按钮上方显示「显卡 0/1」或「显卡已装好」。
- 完成后仍 dispatch FINISH_BUILD，交付 / 结算口径完全不变。
- **无障碍兜底**：当 useSettings.reducedMotion 为真，或玩家点「键盘模式」时，显示原来的「按方案完成装配」按钮；不许把键鼠 / 触屏玩家困住。
- 刷新 / 重进 Workbench：装配进度清零，回到「未装」；不写存档、不崩。
- 维修单（repairInfo）完全不受影响。

**验收**
- 完整走一单：接 PC 单 → 工作台 → 拖 GPU → 拧好 → 按钮亮 → 交付结算。
- 未装好时按钮禁用，鼠标悬停 / 点击给提示。
- 减少动效模式可一键完成；普通模式不能。
- 截图 b8-day-gate.png（未完成禁用 + 提示）与 b8-day-done.png（完成后）。
- commit：feat(day): 工作台接入真实装配（单件验证）

---

## 6. T35 · 收口

- 全量 corepack pnpm test + corepack pnpm build，记录测试数 / 文件数 / JS gzip。
- docs/shift-log-2026-11-30-batch8.md：做了什么、新增测试、截图、已知问题、下一步。
- 汇报表：T31–T35 逐条 ✅/❌ + 提交哈希 + 截图 + **是否破了旧测试 / 旧路由**。
- 不改 docs/balance.md（本批无平衡改动）；如需改任何数值，先停下来问顾问。

**建议截图清单**
b8-walls-1280.png · b8-walls-1440.png · b8-drag-lift.png · b8-wrong-slot.png · b8-screwed.png · b8-day-gate.png · b8-day-done.png

---

## 7. 风险与停手条件

- **相机冲突**：拖零件时 OrbitControls 必须关闭；做完先手动验证「拖拽不转视角、点空白能转」。
- **性能**：三面墙 + 道具可能把 draw calls 顶上去；超过 140 先合并几何 / 减少盒子，不许降验收标准。
- **手感**：如果 30 秒内做不完一次「取卡→装卡→拧好」，或玩家必须看说明才会拖，**停下写 Blocked**，不要硬堆动画。
- **范围**：单轮改动超 15 文件、或同一子任务卡 1 小时 → 停手写日志。
- **回退**：T33 若做不出来，保留 T31 灰盒 + T32 纯状态机 + T34 的「禁用按钮」壳，先把可玩的旧路径放回去，再报告。

---

## 8. 一句话验收

**玩家只用鼠标，从墙上拿一张显卡、拖进机箱、选对螺丝刀拧好，然后才能交付；装错会被告知为什么，不是静默失败。**

---

## 9. 子 Agent 模型池（2026-11-30 新增）

- 完整清单与 DSH 配置位置：docs/subagent-models.md。
- 工作会话应把**独立小任务**优先派给子 agent：读文件、跑搜索、生成规格、单测补齐、截图核对。
- **核心逻辑自己写**：日循环、结算、存档迁移、数值、T32 拖拽状态机不派子 agent。
- 若 list_subagent_models 里没有 doubao / teleai：说明 DSH 未重启或该会话未加载白名单；不要硬试，汇报里写明，继续用 our-free-model 兜底。
- 子 agent 不许改 package.json / vite.config / tsconfig / lockfile，不许装依赖；派工记录写 docs/agent-log.md。
