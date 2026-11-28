import { describe, expect, it } from 'vitest'
import { TEACHING_DAY, TEACHING_DAY_RENT_RATE, fixedCostsFor, isTeachingDay } from '../../src/game/fixedCosts'
import { generateOrders } from '../../src/game/orders'
import { planOptions } from '../../src/game/pcOrder'
import { repairQuote } from '../../src/game/phoneRepair'

describe('教学日（第 1 天）', () => {
  it('第 1 天房租减半，第 2 天恢复', () => {
    expect(isTeachingDay(1)).toBe(true)
    expect(isTeachingDay(2)).toBe(false)
    const d1 = fixedCostsFor(1, 1)
    const d2 = fixedCostsFor(2, 1)
    expect(d1.rent).toBe(Math.round(620 * TEACHING_DAY_RENT_RATE))
    expect(d2.rent).toBe(660)
    expect(d1.total).toBeLessThan(d2.total)
    expect(TEACHING_DAY).toBe(1)
  })

  it('第 1 天所有订单都能赚钱（PC 有达标方案，维修预算覆盖报价）', () => {
    for (let seed = 1; seed <= 20; seed++) {
      for (const order of generateOrders({ day: 1, reputation: 50, totalProfit: 0, seed })) {
        if (order.kind === 'repair') {
          const q = repairQuote({ grade: order.repair!.grade })
          expect(q.suggested, 'seed ' + seed).toBeLessThanOrEqual(order.budget)
          continue
        }
        const options = planOptions(order)
        const viable = options.find((o) => o.pricing.affordable && o.report.passed)
        expect(viable, 'day1 seed ' + seed + ' kind ' + order.kind + ' budget ' + order.budget).toBeTruthy()
      }
    }
  })

  it('第 1–2 天所有整机单都有可行方案（20 种子，T0-B）', () => {
    for (const day of [1, 2]) {
      for (let seed = 1; seed <= 20; seed++) {
        for (const order of generateOrders({ day, reputation: 50, totalProfit: 0, seed })) {
          if (order.kind === 'repair') continue
          const options = planOptions(order)
          const viable = options.some((o) => o.pricing.affordable && o.report.passed)
          expect(viable, 'day' + day + ' seed ' + seed + ' kind ' + order.kind + ' budget ' + order.budget).toBe(true)
        }
      }
    }
  })

  it('第 1 天订单预算不低于同 seed 的第 2 天（教学期更宽松）', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const d1 = generateOrders({ day: 1, reputation: 50, seed })
      const d2 = generateOrders({ day: 2, reputation: 50, seed })
      const avg = (list: typeof d1) => list.reduce((s, o) => s + o.budget, 0) / Math.max(1, list.length)
      expect(avg(d1)).toBeGreaterThanOrEqual(avg(d2) * 0.95)
    }
  })
})
