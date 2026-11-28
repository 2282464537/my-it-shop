# 第 6 批 · 夜班日志（2026-11-29 第七班 · 买：手机 App 下单 + 快递物流）

## 0. 基线

- master `07bb70b`，工作树干净。
- `corepack pnpm test`：**296 例全绿 / 50 个测试文件**。
- `corepack pnpm build`：通过，JS **396.27 kB gzip**（1,345.79 kB raw）/ CSS **10.30 kB gzip**（56.28 kB raw）。
- 分支 `day/2026-11-29-batch6`。

## 1. 完成清单

| # | 任务 | 状态 | 说明 |
|---|---|---|---|
| T23 | 手机外壳 + App 启动器 | ✅ | `PhoneShell` 右下角悬浮按钮；主屏 4 App（采购/闲鱼/知识本/设置）；闲鱼=第 4 批 `FleaMarketPanel`、知识本=第 5 批 `KnowledgeBook`、设置=现有 `SettingsPanel`（embedded/compact 复用，无复制）；Esc 收起；宽 `min(380px,100vw-32px)`、高 `min(760px,100vh-80px)`、≤640px 全屏；不依赖 Canvas/three、不读业务状态 |
| T24 | 采购 App：商品 / 下单 / 物流 | ✅ | 8 品类折叠；每行型号/现价/交期/加急价/库存（有/无）；数量 1–5 + 加急；下单前「预计第 N 天到货」「届时应付 ¥X」；物流页运单号/状态/到货日/应付；顶部未付款在途合计 + 赊账额度剩余；下单只走 `BUY_SKU`，价格/交期/额度调用第 3 批 `inventory.ts` 既有函数 |
| T25 | 左栏瘦身 + 电脑端入口 | ✅ | 左栏只剩当天要做的事（队列/报价/工作台/日报）；采购、闲鱼、员工、回收改从手机或「💻 电脑」打开；电脑窗口 4 App：采购/闲鱼/员工/回收；打烊后左栏只有「今日收尾」卡；1440×900 实测左栏 scrollHeight=clientHeight=212px |
| T26 | 收口 | ✅ | `--no-ff` 合回 master；本日志；截图 8 张；status/README 更新 |

## 2. 存档

- `DAY_STATE_VERSION` **保持 6**，没有新增日存档字段、没有迁移。
- 手机 UI 状态（开/关、当前 App）、电脑窗口状态只在 React state + URL 演示参数（`?phone=` / `?computer=` / `?tab=`），刷新即回默认，不入档。
- `DayState.inbound` 仍是第 3 批的唯一在途数据源；手机和电脑读同一份。

## 3. 数值

**本批没有改任何数值。**

- 未改：库存 / 交期 / 加急 / 账期 / 赊账额度；闲鱼 / 店内零售 / 暗病回收 / 盲盒 / 拆件的全部数值；`RENT_BUMP`、订单预算系数、验收目标、工时、教学期规则、三套系统收益参数。
- 代码层面只改了 UI 复用参数（`FleaMarketPanel.compact`、`KnowledgeBook.embedded`、`SettingsPanel.embedded`、`ShopScreen.compact/onNextDay?`）；`src/game/**` 除既有文件未改动（本批 diff 中无 `src/game/` 文件）。
- `?step=buy` 是截图/演示用的预设日状态（固定 4 条在途），只存在于 UI Demo 的 preset 分支，不参与规则计算。

## 4. 测试数变化

**296 例 / 50 文件 → 312 例 / 53 文件（+16 例）**

- T23 `tests/ui/phoneShell.test.ts` **6 例**：开关/收起、4 App 清单、进入 App 与回主屏、Esc 清空 App、≤640 全屏判定、URL App 参数白名单。
- T24 `tests/ui/phonePurchase.test.ts` **7 例**：物流状态四种文案、运单号确定性与格式、下单预估与 `purchaseUnitPrice`/`leadTimeDays` 一致、数量 1–5、额度快照口径、`BUY_SKU` 落库金额/到货日与预估一致、物流稳定排序。
- T25 `tests/ui/leftRail.test.ts` **3 例**：左栏只保留队列/报价/工作台/日报、ShopPhase 只出收尾卡、采购/闲鱼/员工/回收不属于左栏。
- 没有删除或修改既有测试断言。

## 5. 提交哈希

| 提交 | 内容 |
|---|---|
| `f8dfa7d` | `feat(phone): 手机外壳 + App 启动器` |
| `c277436` | `feat(phone): 采购 App（商品/下单/物流）` |
| `4c9cf38` | `feat(ui): 左栏瘦身 + 电脑端入口` |
| `bc52b39` | `fix(ui): 手机/电脑挂到 body，避免被 HUD 遮挡` |
| `35dcfd3` | `fix(phone): 手机上移，保留右下角开关可再次收起`（收口后补丁，截图已按补丁后重拍） |
| 本文件所在提交 | `docs: 第6批收口（状态/README + 夜班日志 + 截图）` |
| merge | `merge: day/2026-11-29-batch6（--no-ff）`（在 master 上，哈希见 `git log --merges -1`） |

每个任务提交都单独跑过 `tsc --noEmit` + `vite build` + 相关测试；合并前全量 312 例全绿。

## 6. 截图

| 文件 | 内容 | 尺寸 |
|---|---|---|
| `docs/shots/phone-home.png` | 手机主屏：采购 / 闲鱼 / 知识本 / 设置 4 个图标 | 1440×900 |
| `docs/shots/phone-purchase-goods.png` | 采购 App 商品页：品类折叠 + 型号/现价/交期/加急价/库存 | 1440×900 |
| `docs/shots/phone-purchase-order.png` | 展开下单：数量 1–5、加急开关、「预计第 N 天到货」「届时应付 ¥X」 | 1440×900 |
| `docs/shots/phone-purchase-logistics.png` | 物流页：运单号/状态/到货日/应付 + 顶部在途合计/额度剩余 | 1440×900 |
| `docs/shots/left-rail-before.png` | 瘦身前：左栏 6 块面板堆叠，屏幕只露出前 3 块（要滚三四屏） | 1440×900 |
| `docs/shots/left-rail-after.png` | 瘦身后：左栏只有「打烊 · 今日收尾」一张卡，一屏放下 | 1440×900 |
| `docs/shots/computer-purchase.png` | 电脑端采购：与手机同一组件、同一份在途数据 | 1440×900 |
| `docs/shots/phone-mobile-full.png` | ≤640px 手机全屏模式（390×844） | 390×844 |

截图方式：headless Edge + CDP（`scripts/shot.mjs` / `scripts/shot-click.mjs`），5178 静态服务读取新 `dist`；无头渲染器是 Microsoft Basic Render Driver，FPS 不能当性能证据。

## 7. 验收对照

**T23**
- 打开/关闭（含 Esc）：✅（`phoneReducer` 6 例单测 + 实机截图）
- 4 个图标都能点开：✅ 采购/闲鱼/知识本/设置全部可进入
- 手机里闲鱼与第 4 批完全一致：✅ 同一个 `FleaMarketPanel`，只加 `compact` 布局开关
- 尺寸与 ≤640 全屏：✅ CSS `min(380px,100vw-32px)` × `min(760px,100vh-80px)`，390×844 截图验证全屏
- 不依赖 Canvas/three、不读业务状态：✅ PhoneShell imports 只有 React/react-dom + phoneState + CSS

**T24**
- 商品页 8 品类折叠、每行 5 项信息：✅
- 下单数量 1–5 + 加急、两行提示：✅ `phone-purchase-order.png`
- 物流页运单号/状态/到货日/应付：✅ `phone-purchase-logistics.png`；运单号确定性单测
- 顶部未付款在途合计、赊账额度剩余：✅ 用 `outstandingPurchase` / `purchaseCreditLimit`，不另算
- 下单走 `BUY_SKU`：✅ 单测比对 reducer 落库 `dueAmount`/`arriveDay` 与 App 预估完全一致
- 手机下单后电脑看到同一份 `DayState.inbound`：✅ 两处都从 `state.inbound` 传入同一组件

**T25**
- 左栏只留队列/报价/工作台/日报：✅ `leftRailFor` + 3 例单测
- 采购、闲鱼、员工、回收从手机/电脑打开：✅ 手机含采购/闲鱼；电脑含采购/闲鱼/员工/回收
- 1440×900 左栏不用滚动：✅ 实测 `center.scrollHeight=212 = clientHeight=212`（viewport 1440×900）
- 所有功能仍可达：✅ 采购（商品/物流/店铺升级）、闲鱼、员工、回收、知识本、设置均有入口
- 前后截图：✅ `left-rail-before.png` / `left-rail-after.png`

**T26**
- `--no-ff` 合回 master：✅
- 夜班日志：本文件
- 汇报：T23/T24/T25/T26 逐条 ✅ + 测试数 + 提交哈希 + 截图 + Blocked

## 8. 剩余 / 风险

1. 手机和电脑入口是固定角落按钮；第 8 批做三面墙时再换到真实显示器交互。
2. 手机 UI 状态不入档是设计选择：刷新游戏后手机回到关闭、主屏；不影响业务数据。
3. 电脑窗口内容区对员工/回收仍是 460px 面板左对齐（不是铺满窗口），功能完整但视觉偏窄；留到第 8 批场景化时再统一。
4. 旧截图链接 `?focus=tradein|blindbox|recycle|staff|shop|inventory|flea` 继续可用：会自动打开电脑对应 App。
5. 无头截图 FPS 4–24，仅用于布局验收，不代表真机性能。
6. 收口后补丁 `35dcfd3`：手机浮窗从 `bottom:12px` 上移到 `72px`，避免盖住右下角「📱 手机」按钮，保证「再点收起」和 Esc 都可用；手机截图已重拍。
