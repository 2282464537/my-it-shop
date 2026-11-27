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

/** 建议报价区间：成本 ×（基础加价 + 口碑系数 + 急单系数） */
export function suggestQuote({ partsCost, urgency = false, reputation = 50 }: QuoteOptions): QuoteRange {
  const rep = Math.min(1.12, Math.max(0.92, 1 + (reputation - 50) / 400))
  const urgent = urgency ? 1.08 : 1
  const base = partsCost * 1.35 * rep * urgent
  return { min: round10(partsCost * 1.15 * rep), recommended: round10(base), max: round10(base * 1.35) }
}

export interface QuoteResult {
  profit: number
  /** 加价率 = 利润 / 成本（不是毛利率，UI 要分开显示） */
  markupRate: number
  /** 毛利率 = 利润 / 报价 */
  marginRate: number
  verdict: 'low' | 'fair' | 'high'
}

/** 报价与成本对比：加价率 < 15% 算报低，> 45% 算报高（客户可能跑单） */
export function evaluateQuote(quote: number, partsCost: number): QuoteResult {
  const profit = quote - partsCost
  const markupRate = partsCost > 0 ? profit / partsCost : 0
  const marginRate = quote > 0 ? profit / quote : 0
  const verdict: QuoteResult['verdict'] = markupRate < 0.15 ? 'low' : markupRate > 0.45 ? 'high' : 'fair'
  return { profit, markupRate, marginRate, verdict }
}

export interface NegotiationInput {
  quote: number
  budget: number
  partsCost: number
  reputation: number
  /** 0-1 随机数：由调用方注入（UI 用 Math.random，测试用固定值），sim 层自己不产生随机数 */
  roll: number
}

export type NegotiationOutcome = 'accept' | 'counter' | 'reject'

export interface NegotiationResult {
  outcome: NegotiationOutcome
  /** counter 时的还价 */
  counterPrice?: number
  /** 拒单会掉口碑，接单可能小幅涨 */
  reputationDelta: number
  message: string
}

/**
 * 客户议价模型：
 * - 报价超预算 → 20% 直接拒单、50% 砍价到预算内、30% 勉强接受（口碑高时更容易接受）
 * - 报价低于成本 → 直接拒单（客户怀疑配件有问题）
 * - 加价率 > 45% → 30% 砍价、10% 拒单
 * - 其余接受
 */
export function negotiateQuote({ quote, budget, partsCost, reputation, roll }: NegotiationInput): NegotiationResult {
  const r = roll
  const over = quote - budget
  if (quote < partsCost) {
    return { outcome: 'reject', reputationDelta: -1, message: '这个价格太低，客户怀疑配件来路，直接走了。' }
  }
  if (over > 0) {
    const acceptChance = Math.min(0.9, Math.max(0, 0.2 + reputation / 500))
    if (r < acceptChance) return { outcome: 'accept', reputationDelta: 0, message: '客户咬牙接受了，但明显有点勉强。' }
    if (r < acceptChance + 0.5) {
      return { outcome: 'counter', counterPrice: Math.max(partsCost, Math.round((budget + partsCost) / 2 / 10) * 10), reputationDelta: 0, message: '客户还价了，想按预算内成交。' }
    }
    return { outcome: 'reject', reputationDelta: -2, message: '客户嫌贵，转身去了隔壁店，还留了句差评。' }
  }
  const markup = (quote - partsCost) / partsCost
  if (markup > 0.45) {
    // 高加价：以还价/拒单为主，不接受原价
    if (r < 0.3) return { outcome: 'counter', counterPrice: Math.max(partsCost, Math.round(quote * 0.9 / 10) * 10), reputationDelta: 0, message: '客户觉得报价偏高，要求打九折。' }
    if (r < 0.7) return { outcome: 'counter', counterPrice: Math.max(partsCost, Math.round(quote * 0.85 / 10) * 10), reputationDelta: 0, message: '客户嫌贵，砍到八五折才肯谈。' }
    return { outcome: 'reject', reputationDelta: -1, message: '客户觉得被宰，直接走了。' }
  }
  return { outcome: 'accept', reputationDelta: 1, message: '客户觉得价格实在，爽快成交。' }
}