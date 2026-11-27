# 《我的IT小铺》实现计划 v1.1

> 状态：用户已确认 v1，按以下 5 点修订后开工。只做 1A 的 T1 + 画风基准图，等确认再进 Wave 2。

## 修订记录（用户 2026-11-27 确认）

1. pnpm 未装，T1/T2 验收改为 **corepack pnpm 或 npm**，并在 T1 第一步实测。实测结果：node v24.20.0 / npm 11.19.0 / corepack 0.35.0 / pnpm 12.23.0 均可用，pnpm 首次安装失败则切 npm，两者均记入 assumptions.md。
2. 规则小队的**主模型改为 moonshotai/kimi-k3.1-pro（max）**，deepseek-v4.1-flash-free 仅作后备；sim 关键规则由主 agent 复核。
3. 子 agent **禁止**改 package.json / vite.config.ts / tsconfig*.json / lockfile，**禁止自己装依赖**；依赖与构建配置归主 agent。
4. **T7 手机换屏挪到 1B**，在 PC 闭环（连玩 3 天通过）之后做；时间不够砍到 3 层结构，不许阻塞 1A 验收。
5. Wave 1 标杆件验收写死：**5090 级显卡 + 主板 + 机箱**，真实比例、PBR 材质、每件 ≥8 个可辨识特征、集显 60fps；**先发用户确认再进 Wave 2**。

其他补充：CPU/GPU 数据各至少 3 档；补 12VHPWR / 散热限高 / 机箱限长三条规则测试。

## 1. 目录结构

```
it-shop/
├─ docs/        plan.md · assumptions.md · art-direction.md · agent-log.md · shots/
├─ public/      manifest.webmanifest · icons/（PWA，T1 只放占位）
├─ src/
│  ├─ data/     types.ts · parts.ts（后续拆 gpus/cpus/mb/...）· orders.ts · customers.ts
│  │            knowledge.ts · upgrades.ts · benchmark-parts.ts
│  ├─ sim/      compatibility.ts · power.ts · perf.ts · quote.ts · acceptance.ts · economy.ts
│  ├─ game/     store.ts · saves.ts · day.ts
│  ├─ three/    materials.ts · scene/ · parts/ · interaction/
│  ├─ ui/       layout/ · panels/ · dialogs/ · codex/
│  ├─ app/      App.tsx · routes.tsx
│  └─ styles/   tokens.css · app.css
├─ tests/       sim/*.test.ts · data/*.test.ts · e2e/*.spec.ts
└─ package.json · vite.config.ts · vitest.config.ts · playwright.config.ts
```

样式 CSS Modules；MVP 不引 Rapier（吸附位 + 动画）；three 坐标 1 单位 = 1 米。

## 2. 数据模型

- `Part` 基类：id / category / brand / model / price / stock / tdpW；品类专属字段见 assumptions.md。
- `Order`：budget / requirements / acceptance / deadlineDays / quotedPrice / status。
- `Build`：partIds / installedAt / step / 自检结果 / perf 估算。
- `Customer` / `KnowledgeCard` / `Upgrade` / `PhoneModel`+`RepairTask` / `SaveState`。
- 规则全部是 `src/sim` 纯函数（兼容性/功耗/性能/报价/验收/经济），渲染层只发 intent。

## 3. 阶段任务

### 1A（PC 装机闭环）
| # | 任务 | 验收 |
|---|---|---|
| T1 | 脚手架 + 设计令牌 + 空场景 + **基准件标杆** | build/test 通过；标杆件截图经用户确认 |
| T2 | data 30 件 + sim 全规则 + Vitest | 测试全绿，含 12VHPWR/限高/限长 |
| T3 | 3D 店铺 + 工作台特写 | 60fps、定妆图 |
| T4 | 装机步骤机 + 吸附 + 撤销 + 翻车反馈 | 从头装到点亮 |
| T5 | 订单/报价/验收/清单/成本利润 UI | 一单完整跑通 |
| T6 | 存档/知识卡/翻车收藏/2 升级/日循环 | 连玩 3 天不丢档 |
### 1B（PC 闭环之后）
| T7 | 手机换屏（3 层结构兜底）+ 工具 + 风险 + 报价 | 不阻塞 1A 验收 |
| T8 | 性能/包体/Playwright 冒烟 + 截图归档 | build 通过、包体记录 |

## 4. 子 agent 分工（≤3 并发，写域互斥）

| 波次 | agent / 模型 | effort | 写域 | 内容 |
|---|---|---|---|---|
| 1 | lead（主 agent） | max | 全仓库 | T1、构建配置、依赖、标杆件、画风基准 |
| 2A | kimi-k3.1-pro（主）/ deepseek-v4.1-flash-free（备） | max | src/data, src/sim, tests/sim | 数据 + 规则 + 单测（主 agent 复核兼容性/功耗/验收代码） |
| 2B | kimi-k3.1-pro | max | src/three | 工作台特写与零件 builders |
| 2C | minimax-m3.1-flash | deep | src/ui | 订单/清单/对话 UI |
| 3 | nemotron-3-ultra-550b-a55b | default | tests | 边界与回归测试 |
| 4 | step-5-preview | default | src/three/phone | 1B 拆机演示 |

失败降级：429/超时/空响应/跑偏 → 换下一个；同任务连续 2 次失败 → 主 agent 自己做。全部写入 docs/agent-log.md。

## 5. 主要风险

1. 半写实画风跑偏成低多边形卡通（最高风险）→ Wave 1 标杆件先过审。
2. 集显 60fps 与首屏 ≤6MB → 程序化贴图、实例化、后处理只在特写。
3. 免费车道 429/跑偏 → 任务切小、验收写死、不重试。
4. 范围膨胀 → 1A 时间盒；1B 只做换屏。
5. Windows 工具链 → T1 已实测，npm 兜底。
6. 真实品牌边界 → 近似还原 + 文字标识 + “教学模拟，非官方”。
## 6. 当前进度（2026-11-27）

- [x] T1 脚手架 + 设计令牌 + 空场景 + Wave 1 标杆件（显卡/主板/机箱）
- [x] T2 种子数据（CPU×3 / GPU×3 / 主板×2 / 机箱×2 / 散热×2 / 电源×3）与三条专项规则测试
- [ ] **Wave 1 画风验收（等用户确认，未进入 Wave 2）**
- [ ] T2 完整 30 件数据与全部规则
- [ ] T3–T6 工作台/交互/订单/存档
- [ ] 1B 手机换屏（排在 1A 连玩 3 天之后）
## 7. v2 状态（2026-11-27）

- Wave 1 v2 已完成并按用户清单重做，四张 1600×900 截图在 docs/shots/。
- 性能：117 draw calls（≤120）、≈17k tris、RTX 3060 上 165 FPS（headless D3D11，未开 vsync）。
- **等待用户审图**；未启动 Wave 2 数据/UI 子 agent。
## 8. 用户定的执行约束（2026-11-27 15:07）

### A 美术精修时间盒
- **1 轮，60 分钟硬上限**（15:07 起算）：最多 3 次 build+截图循环，交付 4 张图（3 gameplay + 1 微距）。
- 本轮只做材质/结构精修：程序化 normal+roughness+AO、各向异性金属、clearcoat 塑料、sheen 橡胶、transmission 玻璃、翼型叶片、机箱内完整显卡、深色 PCB、倒角/缝隙/螺丝/贴花/磨损。
- **硬停条件**：到点或 3 次循环后，gameplay 距离（1.2–1.8m 斜俯视）仍像积木 → 三件标杆件转 C（外部 GLB），但 Wave 2 不停、不为此另开轮次。

### 验收口径
- 1.2–1.8m 斜俯视；GPU/机箱/主板一眼可辨；材质三件有区分；无大面积纯灰；8/10 特征可见。
- 出图：3 张 gameplay + 1 张微距，1600×900，带 ?debug=1。

### Wave 2 派工顺序（与 A 并行）
1. **rules-data**：kimi-k3.1-pro @ max → src/data / src/sim / tests（30 件配件、兼容/功耗/性能/报价/验收/经济、≥60 测试）
2. **ui-panels**：minimax-m3.1-flash @ deep → src/ui/panels + src/ui/preview（订单/报价/清单/验收/知识卡/翻车收藏/升级面板）
3. **lead（我）**：src/three 美术精修 + src/game 状态/存档 + App 集成 + build/test/review
4. 收尾审查：nemotron-3-ultra-550b（只写 tests，等前两项完成后派）

写域互斥：子 agent 不改 package.json / vite / tsconfig / lockfile，不装依赖、不跑 pnpm build。
## 9. Wave 2 实际执行（2026-11-27 15:25）

- 免费车道子 agent 连续失败（kimi/minimax 一次，deepseek-free/step-5 重试一次，均无产出），按降级规则由主 agent 接手。
- 已完成：25 件配件（8 类）、perf/quote/acceptance/economy + 5 条兼容规则、45 个测试全绿、game store（zustand）。
- UI：OrderCard / QuoteDialog / AcceptancePanel / PanelLab（`?ui=lab` 预览）。
- 待办：订单生成器、日循环接线、装机步骤机（T4）、存档（IndexedDB）。
## 10. T4 / 经营骨架进展（2026-11-27 15:57）

- **T4 装机交互（第一版）**：槽位步骤机（主板→CPU→散热→内存→M.2→显卡→电源→自检）、前置步骤解锁、兼容性阻断、撤回、进度环；`?ui=assembly` 预览。
- **订单生成器**：`src/game/orders.ts`，按口碑/天数/种子生成 2–5 单（办公/游戏/直播/工作站/维修），含预算、验收标准、需求文案；单测覆盖。
- **存档**：`src/game/saves.ts`，IndexedDB 主 + localStorage 兜底 + 导出/导入 + schemaVersion；单测覆盖。
- **交付结算**：`SettlementOverlay` 单弹层（大号利润、成本/收入/口碑三列、验收 target vs actual、客户反应、小费、口碑变化、主 CTA 收款并进下一天、次 CTA 退回工作台、失败红+翻车入口、最近 5 单台账、半透明 3D 背景）；`?ui=settlement`（`&fail=1` 看失败态）。
- 测试 53 例全绿；build 通过。
- 待办：3D 拖拽/吸附与装配动画、日循环接线、结算与真实订单/验收数据打通、翻车收藏持久化。

### 子 agent 模型实测（用户提供 + 复测）
- 可用且支持工具：nemotron-3.5-lightning-30b-a3b、mistral-large-4-1t-a52b、step-5-preview、minimax-m3.1-flash、laguna-xs-2.1。
- 只审查/分析：nemotron-3-ultra-550b-a55b（tool=no）；看图：super-vl-120b。
- 不作为快子 agent：kimi-k3.1-pro（15s 超时）；free 车道 429。
- 本轮实际：minimax 冒烟测试通过，但真实任务失败；UI 由主 agent 完成。
