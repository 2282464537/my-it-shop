# 项目状态（docs/status.md）

更新时间：2026-11-28 01:55

## 当前状态
- **测试：167 例全绿**（27 个测试文件；上一批 156 → 167）
- **构建：通过**（`tsc --noEmit` + `vite build`；JS 1.29 MB / gzip 371 KB，CSS 42.5 KB / gzip 8.1 KB）
- 难度曲线改为**20 种子聚合**检验；方案选择改为**统一期望净利润**约束；新增**教学日**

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
- **167 例测试全绿**（新增 teachingDay 3、optionBalance 7、difficultyCurve 重写 5）。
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
