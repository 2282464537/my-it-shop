# 我的IT小铺 · 3D 装机模拟（MVP 进行中）

半写实 3D 网页模拟经营游戏：接单 → 选配件 → 在 3D 工作台装机 → 自检交付 → 赚口碑与升级。
当前阶段：**T1 脚手架 + 空场景 + Wave 1 标杆件**，等用户确认画风后进入 Wave 2。

> 教学模拟，非官方，参数为估算。真实型号只做近似几何还原与文字标识，不使用任何品牌 logo、包装或宣传图。
> 不复制《差不多电脑店》《PC Building Simulator》等商业作品的素材与 UI。

## 快速开始

```bash
# 依赖安装（本机实测 node v24.20.0；pnpm 12.23.0 与 npm 11.19.0 均可用）
pnpm install        # 失败可改用 npm install

pnpm dev            # 开发服务器 http://127.0.0.1:5273
pnpm build          # tsc --noEmit && vite build
pnpm test           # Vitest 单元测试（22 例）
```

构建产物 1.07 MB（gzip 300 KB），远低于首屏 6 MB 预算。

## 已实现（T1）

- Vite + React 18 + TypeScript + three / @react-three/fiber / drei / zustand 工程骨架，CSS Modules。
- 半写实空场景：水泥地、暖灰墙、百叶窗、木工作台、防静电垫、吊灯 + 三点光（ACES 色调映射）。
- **Wave 1 标杆件**（程序化几何 + PBR + Canvas 程序化贴图）：
  - RTX 5090 级显卡 304×137×61 mm：三风扇开孔导流罩、鳍片阵列、4 根热管、金属背板、12VHPWR + 编织线、PCIe 金手指、I/O 挡板、型号贴。
  - B650M 主板 244×244 mm：CPU 插槽针脚阵列 + 压杆、4 条 DDR5 插槽、双 M.2、PCIe x16、VRM 电感电容、后置 I/O、24pin/8pin、芯片组散热片、CMOS 电池、PCB 丝印走线贴图。
  - ATX 中塔 450×210×450 mm：网孔前面板、玻璃侧透、后置 120 风扇、顶部风道、走线孔、脚垫、电源仓、主板铜柱、前置 I/O。
- 规则种子与单测：`src/sim/compatibility.ts` 覆盖 **12VHPWR 供电**、**散热器限高**、**机箱显卡限长**、接口/功耗规则；数据含 CPU 3 档、GPU 3 档（入门/主流/旗舰）。
- 相机预设：`?view=hero|gpu|mb|case`、`?hud=0` 隐藏 HUD、`?debug=1` 显示 draw call/三角面。

## 截图（docs/shots）

- `wave1-hero.png`：产品台构图（空场景 + 三件标杆）
- `wave1-gpu.png` / `wave1-mb.png` / `wave1-case.png`：零件特写
- `wave1-ui.png`：带 HUD 的整体界面

## 性能现状（重要）

headless 软件渲染（SwiftShader）只能跑 1–3 FPS，**不能代表真实 GPU**。当前实测渲染开销：**≈186 draw calls / ≈22k triangles**，阴影 1024、无后处理，按预算推断集显可 60fps，但**尚未在真实集显机器上验证**，需在 Wave 2 前用真机确认。

## 下一阶段（未开始）

- Wave 2A：数据扩到 ~30 件配件 + 完整兼容性/功耗/性能/报价规则（kimi-k3.1-pro 主笔，主 agent 复核）。
- Wave 2B：工作台特写与装机交互（吸附、步骤机）。
- Wave 2C：订单面板/报价/验收 UI。
- 1B 手机换屏排在 1A“连玩 3 天”之后，时间不够砍到 3 层结构。

详见 `docs/plan.md`、`docs/assumptions.md`、`docs/art-direction.md`、`docs/agent-log.md`。
