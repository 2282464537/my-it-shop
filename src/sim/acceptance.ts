export type AcceptanceKind = 'fps1080' | 'fps1440' | 'budget' | 'storageGb' | 'formFactor'

export interface AcceptanceCriterion {
  id: string
  label: string
  kind: AcceptanceKind
  target: number
  unit?: string
}

export interface AcceptanceContext {
  fps1080: number
  fps1440: number
  quote: number
  budget: number
  storageGb: number
  formFactor: string
}

export interface AcceptanceResult {
  id: string
  label: string
  passed: boolean
  actual: number | string
  target: number | string
  reason: string
}

export interface AcceptanceReport {
  results: AcceptanceResult[]
  passed: boolean
  score: number
}

/** 逐条判定订单验收标准（不通过的都要给出原因文案） */
export function evaluateAcceptance(criteria: AcceptanceCriterion[], ctx: AcceptanceContext): AcceptanceReport {
  const results: AcceptanceResult[] = criteria.map((c) => {
    if (c.kind === 'fps1080' || c.kind === 'fps1440') {
      const actual = c.kind === 'fps1080' ? ctx.fps1080 : ctx.fps1440
      const passed = actual >= c.target
      return {
        id: c.id, label: c.label, passed, actual, target: c.target,
        reason: passed ? `${actual} 帧 ≥ 要求 ${c.target} 帧` : `${actual} 帧，差 ${c.target - actual} 帧，需换更强的显卡`,
      }
    }
    if (c.kind === 'budget') {
      const passed = ctx.quote <= c.target
      return {
        id: c.id, label: c.label, passed, actual: ctx.quote, target: c.target,
        reason: passed ? `报价 ${ctx.quote} 在预算 ${c.target} 内` : `超预算 ${ctx.quote - c.target} 元，需降配或改方案`,
      }
    }
    if (c.kind === 'storageGb') {
      const passed = ctx.storageGb >= c.target
      return {
        id: c.id, label: c.label, passed, actual: ctx.storageGb, target: c.target,
        reason: passed ? `容量 ${ctx.storageGb}GB 满足` : `容量只有 ${ctx.storageGb}GB，需加硬盘`,
      }
    }
    const passed = ctx.formFactor === String(c.target)
    return {
      id: c.id, label: c.label, passed, actual: ctx.formFactor, target: c.target,
      reason: passed ? '板型与机箱匹配' : `板型 ${ctx.formFactor} 与要求不符`,
    }
  })
  const passedCount = results.filter((r) => r.passed).length
  return { results, passed: passedCount === results.length, score: Math.round((passedCount / results.length) * 100) }
}
