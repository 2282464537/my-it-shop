export interface QuoteOptions {
  partsCost: number
  /** 急单溢价 */
  urgency?: boolean
  /** 口碑 0-100，越高越能报上价 */
  reputation?: number
}

export interface QuoteRange {
  min: number
  recommended: number
  max: number
}

const round10 = (n: number) => Math.round(n / 10) * 10

/** 建议报价区间：成本 ×（基础毛利 + 口碑系数 + 急单系数） */
export function suggestQuote({ partsCost, urgency = false, reputation = 50 }: QuoteOptions): QuoteRange {
  const rep = Math.min(1.12, Math.max(0.92, 1 + (reputation - 50) / 400))
  const urgent = urgency ? 1.08 : 1
  const base = partsCost * 1.35 * rep * urgent
  return { min: round10(partsCost * 1.15 * rep), recommended: round10(base), max: round10(base * 1.35) }
}

export interface QuoteResult {
  profit: number
  margin: number
  verdict: 'low' | 'fair' | 'high'
}

/** 报价与成本对比：毛利低于 15% 算报低了，高于 45% 算报高了（客户可能跑单） */
export function evaluateQuote(quote: number, partsCost: number): QuoteResult {
  const profit = quote - partsCost
  const margin = partsCost > 0 ? profit / partsCost : 0
  const verdict: QuoteResult['verdict'] = margin < 0.15 ? 'low' : margin > 0.45 ? 'high' : 'fair'
  return { profit, margin, verdict }
}
