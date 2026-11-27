# 项目状态（docs/status.md）

更新时间：2026-11-27 23:35

## 当前状态
- **测试：113 例全绿**（15 个测试文件；上一批 107 → 113）
- **构建：通过**（`pnpm build` = tsc --noEmit + vite build；JS 1.26 MB / gzip 361 KB，CSS 37.7 KB / gzip 7.3 KB）
- 3 天连续经营、T4 放置、1B 换屏、翻车收藏等既有用例全部保持全绿
- MVP 闭环：日循环 + PC 整机 + 手机换屏 + 首日引导 + 设置/无障碍 + PWA/手机布局

## Done（MVP 验收 + 性能 + 上手体验批次）

### 1. 真机性能（第一优先）
- 在 Edge（D3D11 ANGLE，RTX 3060，1600×900，`?debug=1`）实测：
  - `?view=hero` / `?ui=day`：**165 FPS（刷新率封顶）/ 124 draw calls / 18k tris**
  - `?ui=placement&view=stage`：161–165 FPS / 49 calls / 2k tris
  - `?ui=repair&view=stage`：165 FPS / 31 calls / 2k tris
- 预算：draw calls < 140 / tris < 250k / 阴影 1024 / DPR ≤ 1.5；当前均满足。
- 新增性能档位：设置可选自动/高画质/性能；`?quality=perf` 强制性能模式（DPR 1、关闭 SSAO/Bloom/Vignette/实时阴影、ContactShadows 256）。
- 自动画质：连续约 3 秒 < 48fps 降档；稳定 10 秒才回升。
- 实测数据与集显限制已写入 [art-direction.md](docs/art-direction.md) 第 10 节。

### 2. 首日引导
- `TutorialCoach`：9 步聚光灯 + 小卡片，按真实阶段自动推进：开门 → 事件 → 排队 → 报价 → 装机/换屏 → 交付 → 结算 → 日报 → 采购。
- 可跳过；完成状态存 `localStorage`；`?tutorial=1` 强制展示、`?tutorial=0` 关闭。
- 目标元素用 `data-tutorial` 标记，避免大段文字；截图 `docs/shots/tutorial-01.png`。

### 3. 设置与可访问性
- 设置面板：音量 + 静音（接入放置音效）、减少动效（跳过/瞬时完成动画）、高对比度、画质档位。
- 存档：导出存档包（游戏档 + 日档）、导入校验、重置全部存档（IndexedDB + localStorage 前缀 + 教程标记）。
- 键盘/无障碍：原生按钮 + `:focus-visible` 焦点环；Esc 关闭设置；触屏按钮 ≥44px；高对比度加强文字/边框。
- 截图 `docs/shots/settings-01.png`。

### 4. 平衡与三局试玩
- 新增 3 天模拟测试：PC 整机 2 单 + 手机换屏 2 单，记录每单利润/口碑：
  - 第 1 天 PC 7540/成本 5200/小费 120 → 利润 **2460**，口碑 +2
  - 第 1 天 换屏 660/成本 399/小费 20 → 利润 **281**，口碑 +2
  - 第 2 天 PC 7540/成本 5200/小费 120 → 利润 **2460**，口碑 +2
  - 第 2 天 换屏 1200/成本 799/小费 36 → 利润 **437**，口碑 +2
  - 3 天后现金仍为正、无负现金、口碑不降。
- 修数值漏洞：PC 报价改为 `pcQuoteFor` 保本线（预算低于成本或利润 <250 时明确拒单）；随机事件“配件涨价”增加 −200 现金成本，消除“全赢”选项；测试断言每个事件不存在严格占优选项。
- 维修风险期望值为正但非零，保留取舍。

### 5. PWA / 手机
- 390×844 触摸布局：TopBar 换行、面板全宽、按钮 ≥44px；截图 `mobile-day.png` / `mobile-repair.png`。
- PWA：manifest、192/512 图标、service worker；**离线已验证**（SW activated → 断网重载后仍进入主界面，canvas 与 UI 正常）。
- 首次离线前需在线打开一次以填充缓存。

### 6. 收口
- 测试 **113 例全绿**（新增 saveBundle 2 例、balance 4 例；原有 107 全绿）。
- `pnpm build` 通过；README 已补运行说明、路由、玩法、性能、PWA、限制。
- 最终截图：首日引导、结算、日报、手机布局、性能角标、设置。

## Blocked / 未达验收
- **真实集显未验证**：本机只有 NVIDIA RTX 3060（+虚拟显示器），无 Intel/AMD 集显；已用保守预算 + 自动降档兜底，但仍需真机复核。
- **3D 拖拽后置**：按批次要求未做；当前为点击托盘/插槽放置。
- **1B 3D 为简化叠层**：不追求写实。
- **PWA 离线依赖首次在线**：首次安装前未缓存时无法离线打开。

## Next
1. 真实集显/低端设备 60fps 复核（可先用 `?quality=perf` 采集）。
2. 3D 拖拽装配（后置项）与更真实的手机拆机叠层。
3. 多机型/多故障/配件库存联动、翻车收藏统计。
4. PWA 后台更新提示与版本迁移。

## 截图 / GIF
- 首日引导：`docs/shots/tutorial-01.png`
- 结算 / 日报：`docs/shots/settle-01.png` · `docs/shots/report-01.png`
- 手机：`docs/shots/mobile-day.png` · `docs/shots/mobile-repair.png`
- 性能：`docs/shots/perf-hero.png`（?debug=1）
- 设置：`docs/shots/settings-01.png`
- 上一批：`docs/shots/t4-placement.gif` · `t4-placement-01/02.png` · `1b-repair.gif` · `1b-repair-01/02.png` · `1b-repair-flow.png` · `1b-repair-flop.png` · `t4-assembly-01.png`

## 历史批次（摘要）
- T4 放置动画 + 1B 换屏：placement 纯状态机、PlacementAnim、PhoneRepairScreen/3D、日循环/结算/翻车收藏（提交 5fa4b36）。
- D4–D10：时间线、结算、日报、采购、存档、议价、3 天自动化用例。
