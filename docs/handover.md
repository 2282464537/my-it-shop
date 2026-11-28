# 早班交接（一页纸）

> 生成时间：2026-11-28 06:00（2026-11-28 10:05 更新）· 分支 `master`（night 批次已并入，merge `f720021`）· 测试 233/233 基线（白天批后 239）

## 1. 三分钟验收（按顺序做）

```bash
cd it-shop
git checkout master
corepack pnpm test     # 期望 233 passed（白天批后 239）
corepack pnpm build    # 期望 tsc --noEmit + vite build 通过
git log --oneline -10  # 看最近提交
```

两条都过 → 可以直接在 master 上继续；夜间分支已经并入，不需要重复 merge。任一条不过 → 先别改，按第 4 节回退。

## 2. 夜里做了什么（14 个提交）

| 批次 | 内容 | 提交 |
|---|---|---|
| 1 | SKU 级库存 / 交期 / 缺货替代 | `7c6f6f2` |
| 2 | 员工系统 + 工资固定成本 | `adc72c6` |
| 3 | 二手回收 / 翻新 / 出售（压货贬值） | `08c8d1e` |
| 4 | 主线三节点 + 对手压价 + 2 个负面事件 | `dc27ed6` |
| 5 | 存档迁移 v1 → v2（补 phase 3 字段） | `2ba6107` |
| 6 | 自适应画质判定纯函数 + draw calls/tris 兜底 | `68c6c25` |
| 7 | 事件「二手捡漏」收货接回收货架 | `4fd0d39` |
| 8 | 三十天阶段评价 + 对手主动事件链 | `bfd2eb8` |
| 9 | 知识卡 13 张（覆盖 17 个规则码） | `d54d0be` / `6e57ade` |

测试 167 → **229**；`tsc --noEmit` 通过；`src/three` 一行未改（本轮全在数据/规则/UI）。

## 3. 必须知道的环境问题

- `spawn EPERM` 只在 **workspace-write** 档位出现（沙箱禁止 node 派生子进程）；切到 **danger-full-access** 后 `pnpm test` 与 `pnpm build` 都能在本机真跑。
- `.night-verify/`（已 gitignore）的 tsc + vitest 兼容 shim 仅作为无权限环境的后备，不是正式验证手段。
- 当前会话（2026-11-28 白天批）已在 danger-full-access 下跑通 239 例与 build。

## 4. 回退 / 风险

- 回退：`git checkout master`（master 一直是最后可玩版本，未被动过）。分支可整体删除，无 force push、无历史改写。
- **风险 1（数值变松）**：库存/员工/回收让实际经营比 `sim10` 基线宽松（模型仍是「无库存无员工」）。要收紧先调 `RENT_BUMP` 与订单预算系数，别动工时。
- **风险 2（配件成本冲抵）**：只有 DELIVER 传了 `buildSkus` 时才从结算成本里扣已付采购款；新增直接 DELIVER 的路径要一起传，否则配件算两次钱。
- **风险 3（开局赠送）**：开局 9 件库存（约 ¥5.4k）是白送的启动资产，前 1–3 天利润会比旧基线高。
- **风险 4（回收入口）**：收货目前只在打烊后的采购页，白天不能收。

## 5. 还没做（都缺外部条件，不是漏做）

1. **集显 60fps 实测**——需真机 + 浏览器；规程见 `docs/art-direction.md` 第 9 节。
2. **PWA 后台更新提示**——需浏览器验证 SW 行为。
3. **3D 拖拽装配 / 1B 写实叠层**——需浏览器与美术资源。

## 6. 文档地图

- `docs/overnight-log.md`：逐轮流水（时间/做了什么/测试数/哈希/下一步）
- `docs/status.md`：九个批次的功能与口径
- `docs/balance.md` 第 5 节：库存与人力数值表
- `docs/art-direction.md` 第 9 节：集显复核规程
- `docs/shots/*.svg` ×4：库存 / 员工 / 回收 / 知识卡的结构稿（非实机截图）
