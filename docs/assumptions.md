# 假设与决策记录（Assumptions）

更新时间：2026-11-27 · 对应计划 v1.1

## 1. 工具链（T1 实测）

| 项 | 实测值 | 决策 |
|---|---|---|
| node | v24.20.0 | 直接使用 |
| npm | 11.19.0 | 兜底安装器 |
| corepack | 0.35.0 | 可用 |
| pnpm | 12.23.0（实际存在） | 首选安装器；失败切 npm |
| registry | registry.npmjs.org，连通 200 | 不换镜像 |

验收口径：**corepack pnpm 或 npm 任一可用即通过**，不把 pnpm 存在当硬前提。

## 2. 模型与推理档位（强制）

主 agent：deepseek-v4.1-flash-1017，**max**。

| 模型 | 可用档位 | 实际使用 |
|---|---|---|
| moonshotai/kimi-k3.1-pro | low / high / max | **max**（规则主模型 + 3D 关键代码） |
| deepseek-v4.1-flash-free | disabled / low / high / max | max（规则后备） |
| big-pickle | 可调 thinking budget | 默认→尽量高（文案/知识卡） |
| minimaxai/minimax-m3.1-flash | light / balanced / deep（无 max） | **deep**（该模型最高可用档） |
| stepfun-ai/step-5-preview | thinking always on，无档位 | 默认 |
| mistralai/mistral-large-4-1t-a52b | disabled / high | high |
| nvidia/nemotron-3-ultra-550b-a55b | thinking always on，无档位 | 默认 |
| nvidia/nemotron-3.5-lightning-30b-a3b | thinking always on，无档位 | 默认 |
| codearts/openpangu-2.1-pro | 无档位 | 默认（兜底） |

规则：每次 subagent 调用显式传 reasoning_effort；模型不支持该值则自动降到它的最高档，不因档位失败。

## 3. 工程决策

- 样式：**CSS Modules**，不引 Tailwind。（用户默认值确认）
- 物理：**MVP 不引 Rapier**，装配用吸附位 + 动画。
- 存档：IndexedDB 主，localStorage 兜底；schemaVersion + 导入导出。
- PWA：先放 manifest 占位，service worker 在 T8 加。
- 1B 手机：换屏，**3 层结构兜底**（外壳/屏幕总成/排线+电池），在 1A “连玩 3 天”通过后开工。
- 构建配置、lockfile、依赖安装**仅主 agent** 可动；子 agent 只写各自 src 域。

## 4. 子 agent 边界

允许写：各自分配的 src 子目录、tests 子目录。
禁止：package.json / vite.config.ts / tsconfig*.json / pnpm-lock.yaml / package-lock.json；禁止 `pnpm add` / `npm i`；禁止改别人目录。

## 5. 内容与合规

真实型号只做近似几何还原 + 文字标识；不复制 logo、包装、宣传图；游戏内标注“教学模拟，非官方，参数为估算”。

## 6. 待用户确认

- Wave 1 标杆件截图（显卡/主板/机箱）是否达到“半写实”标准。
- 1B 是否保留手机换屏（当前按“保留但可砍到 3 层”执行）。
## 7. T1 实测记录（2026-11-27）

- `pnpm install` 成功；pnpm 12.23.0 实际可用（与“pnpm 没装”的预设不同，已按用户要求把验收改为 corepack pnpm 或 npm 任一可用）。
- `pnpm build` 通过：dist JS 1.07 MB（gzip 300 KB），CSS 3.27 KB。
- `pnpm test` 通过：22 例（12VHPWR 4 例、散热限高 3 例、显卡限长 3 例、接口/功耗 4 例、标杆件与数据 8 例）。
- 渲染开销实测：186 draw calls / ≈22k triangles（1024 阴影、无后处理、dpr 1）。
- **60fps 未在真实集显机器验证**：本机只有 headless SwiftShader（1–3 FPS）。Wave 2 前需真机确认。
- 截图工具：`scripts/shot.mjs`（CDP + headless Edge）、`scripts/console-check.mjs`（抓控制台异常），仅开发用。
