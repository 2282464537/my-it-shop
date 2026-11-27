# 项目状态（docs/status.md）

更新时间：2026-11-27 17:53

## Done（D4–D8 批次）
- **时间线**：dayState.clock（09:00–21:00）；接单/结算/事件各推进 1 小时；21:00 后拒接新单；SETTLE_DONE 到点强制打烊；事件 −1h 真正扣钟。
- **结算**：日循环 OrderSettlement 改用正式 SettlementOverlay（真实 estimatePerf / evaluateAcceptance），成功/失败两态，失败入口留翻车收藏回调。
- **日报**：独立 ReportScreen（营收/成本/小费/利润/口碑变化/事件影响/评价/最近 5 单/次日预告 + 去采购）。
- **采购/升级**：ShopScreen（工作台/工具/货架/备件），BUY 有现金守卫（不足置灰、不可为负），已购标记。
- **存档**：day-state 存 IndexedDB（localStorage 兜底）+ version 校验，含 clock/queue/history/purchases；演示页 600ms 防抖自动保存与载入。
- **议价**：超预算接受率 clamp(0, 0.9)（0.2+口碑/500）；加价率>45% 只还价/拒单（30% 九折、40% 八五折、30% 拒单）；还价价不低于成本。
- 测试 **72 例全绿**，build 通过。

## Blocked / 未达验收
- **连续 3 天自动验证未完成**：演示可手动连跑，但没有自动化“3 天不丢档”用例。
- **T4 飞入/吸附/螺丝动画未做**：仍是点选配件 + 规则门禁，3D 拖拽按要求后置。
- **1B 换屏未开始**（条件性任务，排在 D7 之后）。

## Next
1. 3 天连续自动化用例（daySaves + reducer 回放）；2. T4 放置动画与音效；3. 1B 换屏；4. 翻车收藏持久化到存档。

## 截图
docs/shots/ui-day-event.png · ui-day-queue.png · ui-day-settle.png · ui-day-report.png · ui-day-shop.png
## D8–D10 批次（2026-11-27 18:10）

- **3 天自动化用例：已绿**（tests/game/threeDays.test.ts）：纯函数跑 3 天（事件→接待→接单→装配→交付→结算→打烊→采购→次日），断言 day/clock/queue/history；存→读→继续第 3 天；坏存档返回 null。修了 NEXT_DAY 未重置 clock 的 bug。
- **T4 飞入/吸附/螺丝动画：未做**（点击安装仍在，3D 拖拽按要求后置）。
- **1B 换屏：未开始**。
- 测试总数 75（超出 76 目标还差 1，需补一条）。
