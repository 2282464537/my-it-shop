# 第 4 批 · 夜班日志（2026-11-28 第五班）

## 0. 基线

- master `c1335ad`，268 例 / 45 文件全绿；build JS 387.10 kB gzip。
- 分支 `day/2026-11-28-batch4`。

## 1. 完成清单

| # | 任务 | 状态 | 说明 |
|---|---|---|---|
| T15 | 闲鱼上架/询价/砍价 | ✅ | `src/game/fleamarket.ts` 纯函数；listing 免费上架；每天按 day+listingId 种子生成买家；30%–70% 询价，5 天后 −15%/天；还价 +5%、超预算流失；UI 独立组件 `src/ui/fleamarket/FleaMarketPanel.tsx` |
| T16 | 到手刀 + 小法庭 | ✅ | 拍照留证 ¥20/刀率 −40%/证据 +1；如实/模糊/美化 ×1/1.3/1.8；只接个人买家 −40% 买家、刀率 ×0.5；基础刀率 8%/25%/35%；刀价 5%–20%；小法庭 3/2/0–1 证据胜率 70/45/30 + 经验 1%/点（上限 15%）；种子固定 |
| T17 | 店内二手零售 | ✅ | 每天 0–2 位买货顾客；品类/预算/成色匹配；成交价 min(预算, 市值×65%)；20 天通道测试断言闲鱼期望高 15–25%、方差更大 |
| T18 | 收口 | ✅ | merge --no-ff、本日志、4 张截图、T7 五场景更新 |

## 2. 存档

- `DayState.flea = { listings, courtExp, lastCourt }` 与 `retailBuyers` 进日存档。
- `DAY_STATE_VERSION = 5`；迁移补 `flea`、`retailBuyers` 默认值；`tests/game/dayMigrations.test.ts` 已更新。

## 3. 数值（新增渠道，全部在新文件）

- 闲鱼挂价参考价 = 市值 × 成色系数；买家预算个人 85%–105%、鱼小铺 80%–95%；到手刀/小法庭数值见 `docs/balance.md` 第 9 节。
- 店内零售成交价 = min(预算, 市值×65%)；0–2 位/天。
- 通道对比测试：闲鱼期望约店内 ×1.15–1.25，方差更大。

## 4. 测试数变化

**268 → 278 例 / 45 → 46 文件（+10 例）**
- `tests/game/fleamarket.test.ts`：参考价/确定性买家/还价流失/防护单调/小法庭胜率与复现/鱼小铺刀率/通道对比/存档持久化等
- `tests/game/retailChannel.test.ts`：店内买家、匹配价、通道期望/方差

## 5. 提交哈希

| 提交 | 内容 |
|---|---|
| `ab76897` | feat(fleamarket): 闲鱼上架/砍价 + 到手刀/小法庭（三项防护） |
| `b7333e0` | feat(shop): 店内二手零售（随机买家顾客） |
| 本文件所在提交 | docs: 第4批收口（状态/README + 夜班日志） |
| T18 merge | merge: day/2026-11-28-batch4（--no-ff） |

## 6. 截图

- `docs/shots/flea-list.png`：闲鱼上架页
- `docs/shots/flea-bargain.png`：砍价对话/还价按钮
- `docs/shots/flea-court.png`：到手刀 + 小法庭按钮
- `docs/shots/retail-sale.png`：店内买家匹配成交

## 7. 剩余 / 风险

1. 闲鱼 UI 已独立成 `src/ui/fleamarket/`，第 6 批可直接塞手机 App 外壳。
2. 通道期望测试用了 20 天窗口 + 曝光折现，实际单机价格随成色波动；只锁定方向，不锁具体数字。
3. 店铺零售的「顾客吐槽」做了简化文案；后续可补更多品类/机型要求。
