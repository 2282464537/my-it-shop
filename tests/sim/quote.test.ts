import { describe, expect, it } from 'vitest'
import { evaluateQuote, negotiateQuote, suggestQuote } from '../../src/sim/quote'

describe('报价与加价率/毛利率', () => {
  it('加价率与毛利率分开计算', () => {
    const r = evaluateQuote(6830, 5036)
    expect(Math.round(r.markupRate * 1000) / 10).toBe(35.6)
    expect(Math.round(r.marginRate * 1000) / 10).toBe(26.3)
    expect(r.verdict).toBe('fair')
  })

  it('建议区间与成本/口碑挂钩', () => {
    const a = suggestQuote({ partsCost: 5000, reputation: 50 })
    const b = suggestQuote({ partsCost: 5000, reputation: 90 })
    expect(b.recommended).toBeGreaterThanOrEqual(a.recommended)
    expect(a.min).toBeLessThan(a.recommended)
  })
})

describe('客户议价', () => {
  const base = { budget: 8000, partsCost: 5000, reputation: 60 }

  it('预算内且加价合理 → 接受并 +1 口碑', () => {
    const r = negotiateQuote({ ...base, quote: 6500, roll: 0.9 })
    expect(r.outcome).toBe('accept')
    expect(r.reputationDelta).toBe(1)
  })

  it('超预算 → 可能砍价到预算与成本之间', () => {
    const r = negotiateQuote({ ...base, quote: 9000, roll: 0.5 })
    expect(r.outcome).toBe('counter')
    expect(r.counterPrice).toBeLessThanOrEqual(8000)
    expect(r.counterPrice).toBeGreaterThanOrEqual(5000)
  })

  it('超预算且运气差 → 拒单掉 2 点口碑', () => {
    const r = negotiateQuote({ ...base, quote: 9500, roll: 0.95 })
    expect(r.outcome).toBe('reject')
    expect(r.reputationDelta).toBe(-2)
  })

  it('低于成本 → 直接拒单', () => {
    const r = negotiateQuote({ ...base, quote: 4500, roll: 0 })
    expect(r.outcome).toBe('reject')
  })

  it('加价过高 → 砍价或拒单', () => {
    const counter = negotiateQuote({ ...base, quote: 7600, roll: 0.1 })
    expect(['counter', 'reject']).toContain(counter.outcome)
  })
})
