/** 交付结算：把「方案 + 风险掷骰」折算成一次真实结算（纯函数） */
import { reputationDeltaFor } from './fixedCosts'
import type { PcOption } from './pcOrder'

export interface FulfillInput {
  option: PcOption
  quote: number
  /** 0–1 随机数，测试可注入；<= repairRisk 视为返修 */
  roll: number
}

export interface FulfillResult {
  success: boolean
  income: number
  cost: number
  tip: number
  profit: number
  repDelta: number
  repaired: boolean
  reason: string
}

/** 验收通过后仍可能返修：按方案返修率掷骰；返修要赔件并扣口碑 */
export function fulfillPcOption({ option, quote, roll }: FulfillInput): FulfillResult {
  const passed = option.report.passed
  const repaired = roll < option.repairRisk
  const score = option.report.score
  const base = option.build.cost

  if (!passed) {
    return {
      success: false,
      income: Math.round(quote * 0.6),
      cost: base,
      tip: 0,
      profit: Math.round(quote * 0.6) - base,
      repDelta: reputationDeltaFor(false, score),
      repaired: false,
      reason: '验收未通过，客户要求返工。',
    }
  }
  if (repaired) {
    const repairCost = Math.round(base * 0.12)
    return {
      success: false,
      income: 0,
      cost: base + repairCost,
      tip: 0,
      profit: -(base + repairCost),
      repDelta: reputationDeltaFor(false, score),
      repaired: true,
      reason: '交付后一周内返修，赔了配件与工时。',
    }
  }
  const tip = Math.round(quote * 0.02) + 120
  return {
    success: true,
    income: quote,
    cost: base,
    tip,
    profit: quote + tip - base,
    repDelta: reputationDeltaFor(true, score) + option.reputationBonus,
    repaired: false,
    reason: passed && option.style === 'quiet' ? '静音方案，客户很满意。' : '验收通过，顺利交付。',
  }
}
