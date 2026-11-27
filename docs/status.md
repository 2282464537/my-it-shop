# 项目状态（docs/status.md）

更新时间：2026-11-27 17:47

## Done
- 3D 场景 + 三件标杆件（gameplay 距离已过审，124 calls / 165fps）
- 25 件配件、8 类；perf/quote/acceptance/economy 规则；69 测试全绿
- 订单生成器（day+口碑+seed）、报价/议价（加价率/毛利率分开）、客户队列与耐心条
- 装配步骤机（点击安装 + 规则门禁）
- 交付结算弹层（真实规则；成功/失败态）
- 日循环状态机 10 阶段 + 12 随机事件（带权重/条件/选择/效果，防连续重复）
- IndexedDB + localStorage 存档（导出/导入/schemaVersion）
- 预览路由：?ui=day|quote|queue|settlement|assembly|lab

## Doing（D4–D8 批次）
- 时间线：clock（09:00–21:00）、接单/结算/事件推进小时、到点强制打烊、耐心随时间掉
- 日循环 OrderSettlement 换正式 SettlementOverlay + 翻车收藏
- 打烊日报独立页（营收/成本/小费/利润/口碑/事件影响/评价/最近5单/次日预告）
- 采购/升级/库存（价格波动、升级效果、现金不为负）
- 存档字段补齐（day/phase/clock/queue/orders/inventory/upgrades/history）+ 连玩 3 天
- 5 张截图：事件/队列/结算/日报/采购

## Blocked
- 外部摘要服务持续失败（compress 不可用），不影响代码推进。

## Next
1. clock 接入 dayReducer 与 UI；2. 结算弹层接线；3. 日报页；4. 商店；5. 存档与三天验证；6. 截图。
