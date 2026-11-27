export interface DailyInput {
  income: number
  partsCost: number
  rent: number
  utilities: number
  reputation: number
  lateOrders?: number
}

export interface DailySettlement {
  net: number
  reputationDelta: number
  note: string
}

/** 日结算：房租水电固定支出，晚交单扣口碑 */
export function settleDay(input: DailyInput): DailySettlement {
  const net = input.income - input.partsCost - input.rent - input.utilities
  let reputationDelta = net > 0 ? 2 : -3
  reputationDelta -= input.lateOrders ?? 0
  const note = net > 0 ? '今日盈利，口碑上涨。' : '今日亏损，注意报价与库存。'
  return { net, reputationDelta, note }
}
