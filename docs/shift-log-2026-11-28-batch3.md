# 第 3 批 · 夜班日志（2026-11-28 第四班）

## 0. 基线

- 起点：master `09f4fd2`，260 例 / 42 文件全绿；build JS 385.62 kB gzip
- 分支：`day/2026-11-28-batch3`

## 1. 完成清单

| # | 任务 | 状态 | 说明 |
|---|---|---|---|
| T10 | 账期护栏 + 应付可见 | ✅ | 额度 = 在途未付 + 采购欠款 + 本单 ≤ 现金×60% + ¥2000；超额禁下单；到货欠款拆 `purchaseArrears` / 房租工资；采购页显示每条「第 N 天到 · 届时付 ¥X」与明日在途合计；开门/日报显示应付与欠款 |
| T11 | 30 天结局卡 | ✅ | 第 31 天三档结局卡（稳住/小有名气/人生巅峰）+「继续开店」；`lastEnding` 进存档，设置页回看；测试断言无「通关/关卡」字样 |
| T12 | 员工客流死区提示 | ✅ | `extraOrdersWasted` + 基数/上限纯函数；StaffPanel 与开门卡片显示「客流已满（5 单上限），额外客源今天没生效」；订单上限未改 |
| T14 | SW 导航网络优先 | ✅ | `sw.js` navigate 先 fetch、失败回落缓存；静态资源 cache-first；CACHE v3，activate 清旧；实测普通刷新看到新文案、离线仍能打开 |
| T13 | 收口 | ✅ | 合并 + 本日志 |

## 2. T10 改了什么

- 新增 `purchaseCreditLimit(cash)=现金×0.6+2000`、`outstandingPurchase(inbound, purchaseArrears)`、`purchaseCreditGap`。
- `BUY_SKU` 超额返回原状态（不动现金/在途）；`InventoryPanel` 显示已用额度、明日在途应付、每条在途到货日/届时付款，并禁用超额按钮。
- 到货付款不足：`cash=0`，`purchaseArrears += 差额`、`arrears += 差额`，口碑 −1；`lastArrivalDue/lastArrivalShortfall` 供开门卡片与日报。
- 日报固定成本拆「采购欠款 / 房租工资欠款」两栏；`lastCosts` 新增 `purchaseArrears/rentArrears`。
- `DAY_STATE_VERSION = 4`，迁移补 `purchaseArrears/lastArrivalDue/lastArrivalShortfall` 默认 0。
- 信用额度与死区已写入 `docs/balance.md` 第 8 节。

## 3. T14 实测

- 普通刷新（不按 Ctrl+Shift+R）后 debug 角标读到新文案 `T14TEST`，证明导航网络优先生效。
- CDP 模拟 Offline 后刷新，页面仍能打开（离线壳可用）。
- `tests/pwa/swUpdate.test.ts` 增加导航策略、cache v3 断言。

## 4. 测试数变化

**260 / 42 → 268 / 45（+8 例，未删旧测试）**
- `tests/game/credit.test.ts` 4 例（超额拒绝、额度口径、到货欠款拆分/口碑、日报两栏）
- `tests/game/ending.test.ts` 2 例（三档 + 无禁用词、ACK_ENDING 持久化）
- `tests/game/orderCapacity.test.ts` 1 例（基数 5 时额外客源被上限吃掉）
- `tests/pwa/swUpdate.test.ts` +1 例（导航网络优先 / cache v3）

## 5. 提交哈希

| 提交 | 内容 |
|---|---|
| `deef2b8` | feat(inventory): 赊账额度上限 + 到货应付可见 |
| `b75e67b` | feat(story): 30 天结局卡（三档 + 继续开店） |
| `9977a3b` | feat(staff): 客流上限死区提示（不改数值） |
| `5caf8c0` | fix(pwa): 导航改网络优先，避免发版对老玩家隐形 |
| 本文件所在提交 | docs: 第3批收口（状态/README + 夜班日志） |
| T13 merge | merge: day/2026-11-28-batch3（--no-ff） |

## 6. 截图

- `docs/shots/ending-peak.png`：第 31 天「人生巅峰」结局卡（继续开店按钮）

## 7. 剩余 / 风险

1. T10 额度系数（现金 60% + ¥2000）是本批新增数值，已记录；若玩家反馈「早期买不了件」，下一批再评估系数，不动订单预算/验收。
2. T12 死区仍在（订单上限 5），本批只提示不改数值；要消除需单独批次讨论加到 6 或改收益。
3. `systemsRevenue` 的 B2/B4 数字因赊账护栏从 14608 降到 12828（B2 8220），仍全部 > A；T7 断言通过，但旧 report 的 14608 已是历史值。
