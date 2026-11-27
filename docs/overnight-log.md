# 通宵作业日志（overnight-log）

## 2026-11-28 02:15 · 交接准备（由上一任总监写入）

**已完成**
- `docs/director-playbook.md`（80f7137）：项目定位、用户 7 条硬要求、架构铁律、验收标准、11 个踩过的坑、子 agent 实测表、通宵协议、沟通方式
- `docs/director-kickoff.md`（92434cb）：通宵任务清单与硬约束
- 基线：HEAD 含上述两文件；167 测试全绿；`tsc --noEmit` + `vite build` 通过；工作树干净

**配置改动（需重启 DSH 生效）**
- `~/.dsh/profiles/desktop/cordis.patch.yml`：
  - `agent-default-model` → `provider: codearts / model: deepseek-v4.1-flash-1017 / reasoningEffort: max`（原来是 qoder/dfmodel）
  - 子 agent 白名单 +2：`codearts/deepseek-v4.1-flash-1017`、`qoder/dfmodel`（现共 41 条路由）
  - 备份：`cordis.patch.yml.bak-director-20261128`
- 生效条件：DSH 重启一次。**未重启时**，新会话仍用 qoder/dfmodel，子 agent 只有 qoder 可用

**环境**
- 显示器超时已关闭（monitor-timeout-ac 0），睡眠/休眠为"永不"（0x0）→ 机器不会睡
- `corepack pnpm 12.23.0` / `npm 11.19.0` 可用

## Next（下一轮从第 1 项开始）

1. SKU 级库存 / 交期 / 缺货替代（配件级库存、缺货延期、替代件推荐；3 个用例 + 1 图）
2. 员工系统 + 工资固定成本（招 1–2 人；并入 fixedCosts；日报显示人力成本；3 个用例 + 1 图）
3. 二手回收 / 翻新 / 出售（recycle 订单类型；回收→翻新→出售链路；压货贬值）
4. 真实集显性能复核（`?quality=perf` 与默认档；测不到就在 art-direction 写清"待真机验证"）
5. 主线/对手/负面事件骨架（第 5/15/30 天三个节点 + 1 个竞争对手 + 2 个负面事件）
6. 余力：3D 拖拽装配原型、1B 写实叠层

## 硬停手条件（命中即停，只写日志）
- 测试红且 15 分钟未修好
- 同一任务连续 3 次失败
- 单轮改动 >15 文件
- git 冲突或未预期文件删除
