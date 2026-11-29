# 第 7 批补丁 · 交接日志（2026-11-29 第九班）

> 执行者：it-shop 干活会话（lead）。任务来源：`docs/next-shift-plan.md` 第 2 节 + `docs/task-batch-7.md` T29。
> 本班只做三件事：T29 急单事件、第 7 批真实截图、收口日志。**没有改 T27/T28 的委托规则，也没有做第 8 批。**

## 0. 结论

| 任务 | 结果 | 说明 |
|---|---|---|
| A. T29 急单事件 | ✅ | 新事件 `urgent-phone`；当天取、报酬 ×1.4；拒单口碑 −1；当天没做完次日取消 + 口碑 −5 |
| B. 第 7 批截图 | ✅ | 用 CDP 驱动真实点击流程，拍到便签三态 / 急单弹窗 / 开工中的便签；另补 1440 宽屏回归 |
| C. 本日志 | ✅ | 本文件 |

- 基线（开工前实跑）：**318 例 / 54 文件**，build **401.32 kB gzip**，`DAY_STATE_VERSION = 7`。
- 收口（本班实跑）：**324 例 / 54 文件**，build **402.54 kB gzip**（CSS 12.44 kB gzip），`DAY_STATE_VERSION = 7`。
- 测试净增 **+6**，全部是新增；**没有删测试，也没有改旧断言**。

## 1. T29 急单事件

### 规则

- 事件：`src/data/events.ts` 新增 `urgent-phone`（手机急单），权重 9，`condition: day >= 2`；事件池 **27 → 28**。
- 选择：
  - **接下**：`{ hours: -1, urgentCommission: true }`（与现有带 `hours` 的事件同一口径）；生成一张 `urgent` 委托。
  - **婉拒**：`{ reputation: -1 }`。
- 急单委托（`src/game/commission.ts`）：
  - `createUrgentCommission(day)`：手机换屏；故障按天轮换；`urgent = true`；`promiseDay = 接单当天`。
  - 报价 `urgentQuote(base) = round(base × 1.4)`：国产屏基础报价 660 → **924**；报价页与结算使用同一倍率。
- 未完成（`src/game/dayLoop.ts` 的 `NEXT_DAY`）：
  - `settleUrgentMisses(list, endingDay)` 先把到期的未完成急单取消、口碑 **−5**；
  - 再走普通 `applyOverdue`，已取消的急单**不会**再叠加普通超期 **−2**；
  - 已经 `done` 的急单不扣。
- 便签 UI（`CommissionNotes`）：急单显示红边、「急单 · 待开工」和「报酬 +40%」。
- 工作台（`PhoneRepairScreen`）：急单显示「急单 +40%」角标、「急单报价」和「急单：…已计入上方报价与利润」提示。

### 测试（`tests/game/commission.test.ts`，+6）

1. 急单事件第 2 天起才进池，且一天最多出现一次。
2. 报酬 +40%、承诺日 = 接单当天。
3. 事件选择「接」生成急单委托，「拒」只扣口碑。
4. 急单当天没做完：次日取消并扣 5 点口碑（不叠加普通超期）。
5. 急单当天做完：次日不扣口碑。
6. `settleUrgentMisses` 只处理到期的未完成急单。

### 涉及文件

- `src/game/commission.ts`
- `src/data/events.ts`
- `src/game/dayLoop.ts`
- `src/ui/game/PhoneRepairScreen.tsx` / `.module.css`
- `src/ui/game/CommissionNotes.tsx` / `.module.css`
- `src/ui/preview/DayLoopDemo.tsx`
- `tests/game/commission.test.ts`
- `docs/balance.md`（第 13 节：改了什么 / 为什么 / 改前 → 改后）

## 2. 第 7 批截图

### 截图

| 文件 | 内容 |
|---|---|
| `docs/shots/b7-urgent-event.png` | 急单弹窗：标题、+40%、接/拒两个选项 |
| `docs/shots/b7-urgent-note.png` | 接单后的急单便签：红边、「急单 · 待开工」「报酬 +40%」「第 2 天取」 |
| `docs/shots/b7-urgent-working.png` | 急单开工：工作台「急单 +40%」角标、急单报价 ¥924、利润 ¥405，右侧便签在修 |
| `docs/shots/b7-notes-done.png` | 交付一张后：绿色「已交付」+ 灰色「待开工」，队列里还有 1 位顾客 |
| `docs/shots/b7-notes-three-states.png` | 便签三态同屏：绿「已交付」/ 黄「在修」/ 灰「待开工」，左侧维修工作台 |
| `docs/shots/b7-note-working.png` | 开工中的便签（同场景第二张，突出黄色在修状态） |
| `docs/shots/b7-notes-1440.png` | 1440×900 宽屏回归：工作台左让、便签仍在右侧，不重叠 |

### 怎么拍的（可复现）

```bash
corepack pnpm build
PORT=5182 node scripts/play.mjs   # 急单场景（干净 origin）
PORT=5181 node scripts/play.mjs   # 便签三态场景（干净 origin）
# 另起 headless Edge：--remote-debugging-port=9333
node scripts/shot-batch7.mjs
```

- 脚本用 CDP 真实点击「接待 → 接单 → 开工 → 拆三层 → 完成维修 → 收款」，不是静态摆拍。
- 脚本会先 `Storage.clearDataForOrigin`，避免 `?step=` 预设被 IndexedDB 旧存档覆盖。
- `?step=urgent` 与 `?step=commissions` 是截图夹具：前者直接给急单弹窗，后者给 3 张可接的换屏单；正式流程不使用。

### 顺手修的两个 UI 问题（截图时发现）

1. 便签叠在 1280×900 下出现横向滚动条、右侧被裁：`CommissionNotes` 改为 `overflow-x: hidden` + 220px 带内边距，并给三态加底色（灰 / 黄 / 绿）。
2. 1440 宽屏下换屏工作台（right 24、宽 470）会被便签（right 24、宽 220）压住：`PhoneRepairScreen` 在右侧有便签时宽屏左让 236px；1280 及以下仍走原有「工作台靠左」布局。

## 3. 验证

| 项 | 结果 |
|---|---|
| `corepack pnpm test` | **324 passed / 54 files** |
| `corepack pnpm build` | 通过；JS **402.54 kB gzip**、CSS **12.44 kB gzip** |
| `DAY_STATE_VERSION` | **7**（本班没有新增存档字段，不需要迁移） |
| 截图脚本 | `node scripts/shot-batch7.mjs`：所有断言 OK，`NO BROWSER ERRORS` |

## 4. 被改写的旧测试

**无。** 本班只新增 6 例；没有删除测试、没有修改既有断言。

## 5. 提交

| 提交 | 内容 |
|---|---|
| `d89b8e4` | 并发会话提交：`docs/consultant-handover.md` + **T29 的 9 个文件**（见第 6 节异常） |
| `d260052` | `feat(commission): 急单事件（当天取，报酬 +40%）`：commission.ts 倍率微调 + balance.md |
| `2fca002` | `feat(commission): 第7批截图（便签三态/急单弹窗/开工中的便签）`：6 张截图 + 脚本 + 便签样式 + 截图夹具 |
| `47158ab` | `fix(commission): 宽屏下便签与换屏工作台不再重叠`：1440 回归截图 + 宽屏让位 |

## 6. 流程异常（要记一笔）

- 本班编辑 T29 的 9 个文件后、还没提交时，**另一个并发会话在 10:22:27 用 `docs: 顾问交接提示词改为 it-shop 工作区版` 把整个工作树提交成了 `d89b8e4`**，其中夹带了 T29 的 9 个文件（代码、测试、UI）和顾问文档。
- 结果是 T29 被拆成 `d89b8e4`（主体）+ `d260052`（倍率与 balance）。**没有 force push、没有改历史**；按纪律不追溯改写，只在本日志记录。
- 10:41 前后 `docs/director-log.md` 还有一条未提交的并发条目；**本班没有 stage 它**，留给顾问会话处理。
- 后续若还并发，建议：干活会话只 `git add` 自己的文件；顾问会话提交前先 `git status`，不要把别人的工作树一起卷进去。

## 7. 已知偏差 / 风险

- **T27 夜间实现是「交付即结算」**，不是任务书写的「完成后 ready、次日开门结算」。本班没有改 T27，只在其上补 T29；如果以后把 T27 改成次日结算，急单的「当天取」规则要同步复核。
- **真人试玩仍未做**：第 1–3 天「压单」到底有趣还是烦，只能靠用户本人。它仍是第 8 批的前置条件。
- 截图是 1280×900 与 1440×900；**没有做手机竖屏截图**，本批验收不要求。
- 本班没有改 `vite.config` / `tsconfig` / lockfile，没有安装依赖。

## 8. 下一班

1. 用户本人从第 1 天玩到第 3 天，重点看「接单≠做完」和急单。
2. 第 8 批：三面墙灰盒 + 真实拖拽操作（先灰盒，不贴材质）。
3. 若顾问要收口，把 `docs/status.md` 顶部与 `docs/next-shift-plan.md` 的 318 / 401.32 基线更新为 **324 / 402.54**，并注明 T29 + 截图已完成。
