import { describe, expect, it } from 'vitest'
import { RENT_BUMP_DAY, fixedCostsFor, inventoryCost, payFixedCosts, reputationDeltaFor } from '../../src/game/fixedCosts'

describe('固定成本', () => {
  it('第 6 天房租上调，日成本出现拐点', () => {
    const d5 = fixedCostsFor(5, 1)
    const d6 = fixedCostsFor(6, 1)
    expect(d5.rentBump).toBe(0)
    expect(d6.rentBump).toBeGreaterThan(0)
    expect(d6.total - d5.total).toBeGreaterThanOrEqual(320)
    expect(RENT_BUMP_DAY).toBe(6)
  })

  it('等级越高工具折旧越高', () => {
    const l1 = fixedCostsFor(3, 1)
    const l4 = fixedCostsFor(3, 4)
    expect(l4.depreciation).toBeGreaterThan(l1.depreciation)
  })

  it('现金不足时欠一天，口碑 -1 且现金清零', () => {
    const r = payFixedCosts(300, 1000)
    expect(r.paid).toBe(300)
    expect(r.arrears).toBe(700)
    expect(r.cash).toBe(0)
    expect(r.reputationDelta).toBe(-1)
    expect(r.note).toContain('欠款')
  })

  it('现金充足时全额结清，无欠款', () => {
    const r = payFixedCosts(5000, 1000)
    expect(r.arrears).toBe(0)
    expect(r.cash).toBe(4000)
    expect(r.reputationDelta).toBe(0)
  })

  it('库存越多占用越高', () => {
    expect(inventoryCost(0)).toBe(0)
    expect(inventoryCost(4)).toBeGreaterThan(inventoryCost(1))
  })

  it('口碑变化按验收分档：成功 +1/+2，失败 -3/-5', () => {
    expect(reputationDeltaFor(true, 100)).toBe(2)
    expect(reputationDeltaFor(true, 80)).toBe(1)
    expect(reputationDeltaFor(false, 70)).toBe(-3)
    expect(reputationDeltaFor(false, 20)).toBe(-5)
  })
})
