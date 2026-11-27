/** 固定成本与经营压力：房租 / 水电 / 工具折旧 / 库存占用（纯函数，可测） */

export interface FixedCostBreakdown {
  rent: number
  utilities: number
  depreciation: number
  total: number
  /** 从第 6 天起的房租上调（难度拐点） */
  rentBump: number
}

export const RENT_BUMP_DAY = 6
export const RENT_BUMP = 420
/** 教学日（第 1 天）房租折扣 */
export const TEACHING_DAY = 1
export const TEACHING_DAY_RENT_RATE = 0.5

/**
 * 每日固定成本：
 * - 房租：基础 780，第 6 天起商圈涨租 +320
 * - 水电：随天数与等级小幅上涨
 * - 工具折旧：随店铺等级上升（等级越高工具越贵，折旧越多）
 */
export function fixedCostsFor(day: number, level = 1): FixedCostBreakdown {
  const rentBump = day >= RENT_BUMP_DAY ? RENT_BUMP : 0
  // 新店租金优惠：第 1 天教学日房租减半，第 2–5 天 620→780，第 6 天起商圈涨租
  const rampRent = 620 + Math.min(160, Math.max(0, day - 1) * 40)
  const baseRent = day === 1 ? Math.round(rampRent * TEACHING_DAY_RENT_RATE) : rampRent
  const rent = baseRent + rentBump
  const utilities = 180 + Math.min(200, Math.max(0, day - 1) * 16) + (level - 1) * 20
  const depreciation = 50 + (level - 1) * 40
  return { rent, utilities, depreciation, total: rent + utilities + depreciation, rentBump }
}

/** 库存占用成本：每件每天 50 现金 + 少量贬值 */
export const STOCK_HOLDING_PER_UNIT = 50
export const STOCK_DEPRECIATION_RATE = 0.02

export function inventoryCost(units: number, unitValue = 600): number {
  if (units <= 0) return 0
  return Math.round(units * STOCK_HOLDING_PER_UNIT + units * unitValue * STOCK_DEPRECIATION_RATE)
}

export interface PayResult {
  paid: number
  arrears: number
  cash: number
  reputationDelta: number
  note: string
}

/**
 * 支付固定成本：现金够就全额付；不够则记欠款（欠一天），口碑 -1。
 * 欠款在次日优先扣除，仍不够则继续累积。
 */
export function payFixedCosts(cash: number, due: number): PayResult {
  if (due <= 0) return { paid: 0, arrears: 0, cash, reputationDelta: 0, note: '' }
  if (cash >= due) {
    return { paid: due, arrears: 0, cash: cash - due, reputationDelta: 0, note: '固定成本已结清。' }
  }
  return {
    paid: cash,
    arrears: due - cash,
    cash: 0,
    reputationDelta: -1,
    note: '现金不足，欠款 ¥' + Math.round(due - cash) + ' 记到明天，口碑 -1。',
  }
}

export function isTeachingDay(day: number): boolean {
  return day === TEACHING_DAY
}

/** 口碑档位：成功按验收分拿 +1/+2，失败按严重度 -3/-5 */
export function reputationDeltaFor(success: boolean, score = 100): number {
  if (success) return score >= 95 ? 2 : 1
  return score >= 60 ? -3 : -5
}
