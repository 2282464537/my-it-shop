/** PC 整机报价的纯规则：保证不亏本，超预算则只能拒单 */

export interface PcQuoteInput {
  budget: number
  partsCost: number
  /** 目标毛利率（相对配件成本） */
  margin?: number
  /** 低于该利润视为不值得接单 */
  minProfit?: number
}

export interface PcQuoteResult {
  quote: number
  profit: number
  affordable: boolean
  note: string
}

export function pcQuoteFor({ budget, partsCost, margin = 1.18, minProfit = 300 }: PcQuoteInput): PcQuoteResult {
  const target = Math.round((partsCost * margin) / 10) * 10
  const quote = Math.min(target, budget)
  const profit = quote - partsCost
  const affordable = profit >= minProfit
  const note = affordable
    ? '报价覆盖配件成本 + 工费，可以接单。'
    : quote < partsCost
      ? '客户预算低于配件成本，接单会亏本，建议拒单。'
      : '利润低于保本线，建议拒单或换更低配方案。'
  return { quote, profit, affordable, note }
}
