# 我的IT小铺 · 3D 装机 + 手机维修模拟（MVP）

半写实 3D 网页模拟经营游戏：接单 → 选配件/换屏 → 在 3D 工作台操作 → 交付验收 → 赚口碑与升级。
当前为 **可玩 MVP**：日循环、PC 整机装配、1B 手机换屏、首日引导、设置与无障碍、PWA/手机布局均已接通。

> 教学模拟，非官方，参数为估算。真实型号只做近似几何还原与文字标识，不使用任何品牌 logo、包装或宣传图。
> 不复制《差不多电脑店》《PC Building Simulator》等商业作品的素材与 UI。

## 快速开始

```bash
# 本机实测 node v24.20.0；pnpm 12.23.0 / npm 11.19.0 均可用
pnpm install
pnpm dev            # http://127.0.0.1:5273
pnpm build          # tsc --noEmit && vite build
pnpm test           # Vitest（126 例）
```

构建产物约 1.27 MB JS（gzip 363 KB）+ 39 KB CSS（gzip 7.5 KB），远低于首屏 6 MB 预算。

## 怎么玩

| 入口 | 说明 |
|---|---|
| `/?ui=day` | 完整日循环：开店 → 事件 → 排队 → 报价 → 装机/换屏 → 交付 → 结算 → 日报 → 采购 → 次日 |
| `/?ui=assembly&view=stage` | PC 装机面板 + 托盘/插槽放置动画 |
| `/?ui=placement&view=stage` | 单独的 T4 放置动画演示（可跳过/静音/重置） |
| `/?ui=repair&view=stage` | 1B 手机换屏 3D 叠层 + 三档屏报价/三层拆机 |
| `/?ui=day&step=repair&rig=ok` | 固定的手机维修演示单（成功） |
| `/?ui=day&step=repair&rig=bad` | 固定的手机维修演示单（翻车收藏） |

其他参数：`?debug=1` 显示 FPS / draw calls / tris；`?quality=perf` 强制性能模式；`?tutorial=0/1` 关闭/强制首日引导；`?hud=0` 隐藏 HUD；`?view=hero|gpu|mb|case|stage` 相机预设。

## 已实现

- **日循环**：09:00–21:00 营业时钟；接单/结算/事件推进时间；21:00 拒接；打烊日报；采购/升级；日存档（IndexedDB + localStorage 兜底）。
- **PC 整机**：25 件配件、兼容性/功耗/性能/报价/验收规则；报价有保本线，低于保本线只能拒单；T4 托盘 → 插槽飞入/吸附/螺丝动画（可跳过、可静音），点击安装保留为键盘/无障碍备选。
- **1B 手机换屏**：3 层拆机（后盖→排线→屏幕）、4 工具校验、4 风险掷骰、3 档屏报价/利润、真实结算与翻车收藏（随日存档持久化）；简化 3D 叠层。
- **首日引导**：9 步聚光灯 + 小卡片，随阶段自动前进，可跳过并持久化。
- **设置/无障碍**：音量/静音、减少动效、高对比度、画质（自动/高/性能）、导出/导入/重置存档；`:focus-visible` 焦点环、原生按钮键盘操作、触屏 44px 按钮。
- **PWA/手机**：manifest + 图标 + service worker；390×844 触摸布局；离线可打开主界面（已验证）。

## 性能

| 路由 | FPS（RTX 3060, 1600×900） | draw calls | triangles |
|---|---|---|---|
| `?view=hero` / `?ui=day` | 165（刷新率封顶） | 124 | 18k |
| `?ui=placement&view=stage` | 161–165 | 49 | 2k |
| `?ui=repair&view=stage` | 165 | 31 | 2k |

- 目标 ≥55fps；本机 RTX 3060 远高于目标，**但本机没有集显，真实集显未验证**。
- 预算：draw calls < 140 / 三角面 < 250k / 阴影 1024 / DPR ≤ 1.5；当前均满足。
- 设置里可切「性能模式」（DPR 1、关闭 SSAO/Bloom/实时阴影、ContactShadows 256）；自动模式连续 3 秒 < 48fps 会降档。

## 测试

`pnpm test`：**126 例全绿**（19 个文件），覆盖规则、日循环、3 天连续经营、存档、T4 纯状态机、1B 换屏会话/结算、翻车收藏、PC 配置规划（预算内挑达标配置）、队列与订单一一对应、事件跨天不重复、报价保本线、存档包解析。

## 截图 / GIF
- `docs/shots/tutorial-01.png`（首日引导）
- `docs/shots/settle-01.png` · `docs/shots/report-01.png`（结算/日报）
- `docs/shots/mobile-day.png` · `docs/shots/mobile-repair.png`（390×844）
- `docs/shots/perf-hero.png`（?debug=1 性能角标）
- `docs/shots/settings-01.png`（设置/无障碍）
- `docs/shots/t4-placement.gif` · `docs/shots/1b-repair.gif` · `docs/shots/1b-repair-flow.png` 等上一批产物

## 已知限制 / 后置
- 3D 拖拽按批次要求后置，未做；当前为点击托盘/插槽放置。
- 1B 手机 3D 为简化叠层，不追求写实。
- 真实集显 60fps 仍需真机确认；自动降档已就位。
- PWA 离线缓存为“壳 + 运行时缓存”，首次离线前需在线打开过一次。

> 详细状态见 `docs/status.md`，性能记录见 `docs/art-direction.md`，决策见 `docs/assumptions.md`。