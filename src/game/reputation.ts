/** 口碑折算：把“口碑”变成可比较的现金等价，用于方案期望值计算（纯函数） */

/** 每点口碑带来的订单预算变化（0.5%） */
export const REP_BUDGET_PER_POINT = 0.005

/** 口碑基准值：50 分为中性 */
export const REP_BASELINE = 50

/**
 * 1 点口碑的现金等价（元）：
 * 4 单/天 × 0.5% 预算 × ¥9000 均价 × 18% 毛利 ≈ ¥32/天；口碑影响大约持续 4 天 → ≈ ¥130，取 120。
 */
export const REP_TO_CASH = 120

/** 口碑 → 订单预算系数（钳制 0.7–1.35） */
export function repBudgetFactor(reputation: number): number {
  const raw = 1 + (reputation - REP_BASELINE) * REP_BUDGET_PER_POINT
  return Math.min(1.35, Math.max(0.7, raw))
}

/** 返修的真实现金损失：赔件 + 返修工时 + 口碑下降的折算 */
export const REPAIR_PARTS_RATE = 0.12
export const REPAIR_LABOR = 120
export const REPAIR_REP_PENALTY = 3

export function repairCashLoss(buildCost: number): number {
  return Math.round(buildCost * REPAIR_PARTS_RATE + REPAIR_LABOR + REPAIR_REP_PENALTY * REP_TO_CASH)
}

export interface ExpectedProfitInput {
  profit: number
  quote: number
  buildCost: number
  acceptance: number
  repairRisk: number
  reputationBonus: number
  /** 口碑现金折算，默认 REP_TO_CASH；平衡脚本可覆盖 */
  repCash?: number
}

/**
 * 方案期望净利润：
 * EV = 接受度 × [(1−返修率)(利润+小费) − 返修率×返修损失] + 接受度×(1−返修率)×口碑加成×口碑折算
 */
export function expectedNetProfit(input: ExpectedProfitInput): number {
  const tip = Math.round(input.quote * 0.02) + 120
  const loss = repairCashLoss(input.buildCost)
  const repCash = input.repCash ?? REP_TO_CASH
  const delivered = (1 - input.repairRisk) * (input.profit + tip) - input.repairRisk * loss
  const repValue = (1 - input.repairRisk) * input.reputationBonus * repCash
  return Math.round(input.acceptance * (delivered + repValue))
}
