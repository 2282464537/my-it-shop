import { describe, expect, it } from 'vitest'
import { SHOP_EVENTS, eventPoolStats } from '../../src/data/events'

describe('事件池体检', () => {
  it('第 1 天池子够大，且对手/负面事件还没解锁', () => {
    const s = eventPoolStats({ day: 1, reputation: 50, level: 1, cash: 10000 })
    expect(s.eligible).toBeGreaterThanOrEqual(8)
    expect(s.rivalShare).toBe(0)
    expect(s.negativeShare).toBe(0)
  })

  it('第 30 天全池开放，但新事件不能抢占话语权', () => {
    const s = eventPoolStats({ day: 30, reputation: 70, level: 3, cash: 40000 })
    expect(s.eligible).toBeGreaterThanOrEqual(24)
    expect(s.rivalShare).toBeLessThan(0.2)
    expect(s.negativeShare).toBeLessThan(0.15)
    expect(s.rivalShare + s.negativeShare).toBeLessThan(0.3)
  })

  it('池子里没有重名事件，权重都是正数', () => {
    expect(new Set(SHOP_EVENTS.map((e) => e.id)).size).toBe(SHOP_EVENTS.length)
    for (const e of SHOP_EVENTS) expect(e.weight).toBeGreaterThan(0)
  })
})
