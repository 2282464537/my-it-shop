# 白班日志（2026-11-28 · day/2026-11-28）

## 0. 基线

- 起点：`master` HEAD `a8bff0e`（233 例 / 36 文件全绿；build 通过，JS 383.09 kB gzip）
- 工作分支：`day/2026-11-28`（所有任务提交在分支上，最后 `--no-ff` 合回 master）
- 顾问在会话开始前留下的 4 份文件（decisions / design-drag-assembly / director-log / task-batch-1）先单独入库：`6b2ffcf`

## 1. 完成清单

| # | 任务 | 状态 | 提交 |
|---|---|---|---|
| T0 | 右侧开发面板遮挡主画面（debug 门控 + z-index 分层 + 四档截图） | ✅ | `cfb8530` |
| T0-B | 报价页拒单软锁（移除队列 + 30 分钟成本 + 教学期保底单 + 不变量） | ✅ | `eac92d9` |
| T1 | 文档一致性收口（balance §4 / status / README / handover / playbook 坑表） | ✅ | `3cceb68` |
| T2 | 有系统 vs 无系统数值对比（只出数，未调任何参数） | ✅ | `a562f1b` |
| T3 | 知识卡进维修单 + 知识本页面（存档 v3 + v2→v3 迁移） | ✅ | `f12daad` |
| T4 | 试玩交付（play 脚本 + 5 张实机 PNG + README 三行） | ✅ | `821cbb9` |
| T5 | 收口（最终状态/README 更新 + 本日志 + 合并 master） | ✅ | 本文件所在提交 |

## 2. 每个任务做了什么

### T0 面板遮挡
- `Hud` 增加 `debug` 参数：画风基准 / 可辨识特征清单只在 `?debug=1` 出现；玩家态文案从「MVP · 日循环 · T4 放置 · 1B 换屏」改成「营业中 · 装机 · 换屏」。
- z-index 分层写进 `Hud.module.css` 注释：装饰层 ≤10、可操作面板 ≥20、弹层 ≥30；`PhoneRepairScreen .panel` 从 5 提到 20。
- `PhoneRepairScreen .panel` 宽度改 `min(470px, calc(100vw - 48px))`；≤1280px 横向错开到左侧，640px 以下保持整宽。
- 截图：`docs/shots/layout-1280.png` / `layout-1600.png` / `layout-1920.png` / `layout-2548.png`，另加 `layout-debug.png`（debug 对比）与 `layout-hud0.png`（hud=0 对比）。
- 测试：`tests/game/hudPanel.test.ts` 2 例。

### T0-B 拒单软锁
- `REJECT_ORDER` 现在同时从 `queue` 与 `queueOrders` 移除当前顾客，白耗 30 分钟；队列空或到 21:00 直接进 `DayEndReport`。
- 新增 `queueInvariantHolds()` 防软锁不变量；回归用例先按旧 bug 构造「第 2 天唯一一单 ¥4100 无解 → 拒单 → 日报」。
- 教学期（第 1–2 天）整机单生成时若 `planPcOrder` 无可行方案，自动换成同顾客的换屏单（任务书二选一中的「换成能做的单」；没有动订单预算系数）。
- 手动复现截图：`docs/shots/softlock-fixed.png`（第 2 天 12:00 拒单后直接打烊日报、队列 0）。
- 测试：dayLoop +2、queueOrders +1、teachingDay +1。

### T1 文档收口
- `docs/balance.md` §4 按本批实跑重算：第 3–5 天中位利润均值 **¥1596.7 → 第 6–10 天 ¥172.0，降幅 89.2%**（第 6 天固定成本 +¥436）。
- `docs/status.md` 顶部当前状态、Known issues 改成 danger-full-access 口径；`README.md` 删掉「night 分支未并 master」、测试数改 233→最终 247、补集显 D1 说明；`docs/handover.md` §1/§3 同口径；`docs/director-playbook.md` 坑表补「开发面板常驻玩家界面」一行。
- `overnight-log.md` / `director-log.md` 一行未改。

### T2 有系统 vs 无系统
- 新增 `src/game/simSystems.ts`：baseline 直接调用 `simulateManySeeds`；B 场景复用 inventory / staff / recycle / fixedCosts 既有纯函数，固定剧本（第 3 天签老何、每天按下一单缺件采购、每周一台办公机翻新）。
- 新增 `scripts/sim-systems.mjs` 与 `docs/balance-with-systems.md`。
- 20 种子结果：**A ¥7,009 / B ¥5,044 / 差值 −28.0%**。按判定线（|差值|≤40%）结论「不需要调参，本批结束」；没有改任何平衡参数。
- 报告里记录了反直觉现象：B 在 10 天窗口反而低 28%，主要因为老何工资在 sim10 无时间容量模型里没有带来更多接单，建议下一批先补工时容量口径再评估。测试 +3。

### T3 知识本
- `PhoneRepairScreen` 的风险事件提示下挂 `pickCardForFlop` 换屏知识卡（标题 + 一句话结论），与翻车收藏同口径。
- 新页面 `src/ui/knowledge/KnowledgeBook.tsx`：13 张卡按 7 个标签分组、可展开全文、未读/已读标记；入口：设置页「打开知识本」+ 日循环「今日小知识」链接。
- `DayState.readCards` 进日存档，`DAY_STATE_VERSION` 2 → 3，`migrateDayState` 对 v2 老存档补 `readCards: []`。
- 浏览器验证：点开一张卡 → 已读 1/13；刷新后仍是已读 1/13。
- 测试 +5（分组、已读去重、换屏卡、v2→v3 迁移、序列化持久化）。

### T4 试玩交付
- `package.json` 只加了一行：`"play": "node scripts/play.mjs"`；脚本在 dist 不存在时提示先 build，然后起 5178 静态服务并打印 `http://127.0.0.1:5178/?ui=day&tutorial=1`。已在 5189 端口实测 HTTP 200（5178 当前被用户试玩服务占用）。
- 5 张真浏览器 PNG：`docs/shots/inventory.png` / `staff.png` / `recycle.png` / `knowledge.png` / `knowledge-book.png`（原 4 张 .svg 结构稿保留未删）。
- README「怎么玩」补三行小白指引（打开 → 点开门营业 → 跟首日引导 / 点亮的按钮）。

## 3. 测试数变化

`233 例 / 36 文件` → **`247 例 / 38 文件`**（+14 例，全部新增；没有删除或改写已有断言）

新增用例：
1. `hudPanel.test.ts` 2 例：debug=false 不显示画风基准、debug=true 显示。
2. `dayLoop.test.ts` 2 例：无解单拒单进日报且同单不能再接待、队列还有下一位时只移除当前并计 30 分钟。
3. `queueOrders.test.ts` 1 例：任意动作序列后 queue / queueOrders 一一对应。
4. `teachingDay.test.ts` 1 例：第 1–2 天全部整机单（20 种子）都有可行方案。
5. `simSystems.test.ts` 3 例：确定性、B 每天现金 >0、两套跑满 10 天。
6. `knowledge.test.ts` +3 例：知识本分组、已读去重、换屏翻车取换屏卡。
7. `dayMigrations.test.ts` +2 例：v2→v3 补 readCards、已读卡序列化往返。

## 4. 截图路径

- T0 四档：`docs/shots/layout-1280.png` · `layout-1600.png` · `layout-1920.png` · `layout-2548.png`
- T0 对比：`docs/shots/layout-debug.png`（debug=1 才见画风基准）· `layout-hud0.png`
- T0-B：`docs/shots/softlock-fixed.png`
- T4：`docs/shots/inventory.png` · `staff.png` · `recycle.png` · `knowledge.png` · `knowledge-book.png`

## 5. 剩余问题 / 风险

1. **集显 60fps 未实测**（决策 D1）：本机只有 RTX 3060，按 D1 由 `perfGovernor` 自动降档兜底；需要一台集显机器按 `docs/art-direction.md` 第 9 节复跑。
2. **T2 显示有系统反而低 28%**：不是超范围调参（本批未改），但说明 sim10 缺「每日工时容量」口径，下一批若要评估员工性价比应先补这个模型。
3. **T4 截图是 Edge headless（SwiftShader）实机渲染**：3D 正常出图、UI 真实可点；FPS 数字不代表真机性能（见第 1 条）。
4. 5178 端口目前仍是用户旧构建的 `vite preview`，本次只 build 未重启服务；用户重启后才能看到白天批改动。

## 6. 文件清单（本批）

- 新增：`src/game/simSystems.ts`、`src/ui/knowledge/KnowledgeBook.tsx` / `.module.css`、`src/ui/layout/hudVisibility.ts`、`scripts/play.mjs`、`scripts/sim-systems.mjs`、`docs/balance-with-systems.md`、`tests/game/hudPanel.test.ts`、`tests/game/simSystems.test.ts`、12 张 PNG（T0 6 + T0-B 1 + T4 5，另 1 张 knowledge-book 已在 T4 的 5 张内）。
- 修改：`src/App.tsx`、`src/game/dayLoop.ts`、`src/game/dayMigrations.ts`、`src/game/knowledge.ts`、`src/game/orders.ts`、`src/ui/game/PhoneRepairScreen.*`、`src/ui/layout/Hud.*`、`src/ui/preview/DayLoopDemo.*`、`src/ui/settings/SettingsPanel.tsx`、`README.md`、`docs/status.md`、`docs/balance.md`、`docs/handover.md`、`docs/director-playbook.md`、`package.json`、7 个测试文件。
- 未动：`vite.config.ts` / `tsconfig.json` / lockfile / `docs/overnight-log.md` / `docs/director-log.md` / 任何平衡数值。
