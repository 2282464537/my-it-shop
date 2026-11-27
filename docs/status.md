# 项目状态（docs/status.md）

更新时间：2026-11-27 19:35

## 当前状态
- **测试：107 例全绿**（13 个测试文件；基线 81 → 107）
- **构建：通过**（`pnpm build` = tsc --noEmit + vite build；JS 1.25 MB / gzip 355 KB，CSS 31.6 KB）
- 3 天连续经营自动化用例保持全绿（tests/game/threeDays.test.ts）
- 本批未使用 mock：T4 走 placement 纯状态机，1B 走 phoneRepair 真实报价/拆机/风险/结算规则

## Done（本批：T4 放置动画 + 1B 换屏）

### T4 放置动画（第一优先）
- **src/game/placement.ts**：纯状态机，无 DOM / three 依赖。
  - 托盘→插槽补间 0–1s（fly 620ms / snap 160ms / screw 220ms，可配置）。
  - 8 个槽位吸附点、缓动、吸附下压、螺丝旋转 2.5 圈、可跳过、减少动效直接落位。
  - 13 个单测：初始/中间位置/吸附/螺丝角度/done 精确落位/纯函数不可变/跳过/大 delta/吸附点唯一/音效映射/缓动边界。
- **src/three/assembly/PlacementAnim.tsx**：useFrame 补间位置、缩放、旋转；螺丝刀在螺丝阶段出现并旋转；WebAudio 合成轻音效（whoosh/snap/screw/done，可静音）；已放置配件保留为简化方块。
- **AssemblyDemo 接线**：托盘配件选中 → 插槽「放到这里」播放动画；「直接安装」保留为键盘/无障碍备选；撤回同步移除 3D 配件。
- **PlacementDemo（?ui=placement&view=stage）**：托盘/插槽点击、阶段指示、跳过、静音、重置；`slow` 参数用于录制。
- 验收 GIF：`docs/shots/t4-placement.gif` 可见飞入、吸附下压、螺丝刀旋转、完成。

### 1B 换屏
- **phoneRepair.ts 扩展**：
  - RepairSession 状态机：3 层固定顺序（后盖 → 排线 → 屏幕）、4 工具校验、4 风险掷骰、事故扣分/计时。
  - 3 档屏（原装/拆机/国产）报价、成本、利润；repairOutcome 结算（成功收全款 + 3% 小费；事故收入 0 并赔件）。
  - repairCriteria 四条验收：三层拆机 / 工具齐全 / 风险控制 / 屏幕等级。
- **PhoneRepairScreen（?ui=repair 与日循环 Workbench）**：档位选择、报价/利润预览、工具徽章、逐层「拆这层」、事故提示、完成结算。
- **PhoneRepair3D**：简化叠层（机身 / 屏幕 / 排线+电池 / 后盖），每拆完一层上浮并倾斜，3D 与 UI 同步。
- **日循环/订单/结算接线**：
  - generateOrders 会产出带 `repair: { phoneId, grade, fault }` 的真实维修单。
  - 报价页可选 3 档屏，按建议报价接单；ACCEPT_ORDER 记录 grade 与 quotedPrice。
  - Workbench 跑真实拆机；DELIVER 使用 repairOutcome 的真实收入/成本/小费/口碑。
  - 失败单写入 `DayState.flops`，随日存档持久化；FlopDrawer 可查看翻车收藏。
- **测试**：repairFlow.test（完整成功流程 + 翻车收藏流程 + 订单生成器维修单）、phoneRepair 7 例扩展、flops 3 例。
- 验收 GIF/截图：`1b-repair.gif`（三层拆机上浮）、`1b-repair-flow.png`（完整一单成功结算 +¥281）。

## Blocked / 未达验收
- **3D 拖拽仍后置**：本批按用户要求不做 3D 拖拽；放置动画为点击托盘/插槽触发。
- **真实集显 60fps 未验证**：本机为 RTX 3060（headless D3D11），集显帧率仍需真机确认。
- **1B 3D 为简化叠层**：不追求写实（用户已允许先用简化叠层）。

## Next
1. 3D 拖拽与更真实的手机拆机叠层（后置项）。
2. 手机维修多机型 / 多故障 / 配件库存联动。
3. 翻车收藏详情、统计与成就。
4. 真实低配设备 60fps 验证。

## 截图 / GIF
- `docs/shots/t4-placement.gif` · `docs/shots/t4-placement-01.png` · `docs/shots/t4-placement-02.png`
- `docs/shots/1b-repair.gif` · `docs/shots/1b-repair-01.png` · `docs/shots/1b-repair-02.png` · `docs/shots/1b-repair-flow.png` · `docs/shots/1b-repair-flop.png`
- 额外：`docs/shots/t4-assembly-01.png`（AssemblyDemo 托盘/插槽接线）

## 历史批次（摘要）
- D4–D8：时间线 / 正式结算 / 日报 / 采购升级 / 日存档 / 议价。
- D8–D10：3 天连续自动化用例；测试 75 例。
- 1B 手机维修数据与基础规则（上一提交 fa904e9）；基线 81 例。
