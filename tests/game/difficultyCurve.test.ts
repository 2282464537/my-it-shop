import { describe, expect, it } from 'vitest'
import { simulateDays } from '../../src/game/sim10'

const rows = simulateDays(10)

describe('10 天难度曲线', () => {
  it('打印每日数据', () => {
    console.table(rows.map((r) => ({ 天: r.day, 单量: r.orders, 接单: r.accepted, 营收: r.income, 配件: r.cost, 固定: r.fixed, 日利润: r.profit, 现金: r.cash, 口碑: r.rep, 事件: r.events })))
    expect(rows).toHaveLength(10)
  })

  it('第 6 天固定成本跳升（房租上调 + 商圈涨租）', () => {
    expect(rows[5].fixed - rows[4].fixed).toBeGreaterThanOrEqual(400)
  })

  it('压力期日均利润低于中期峰值', () => {
    const midPeak = Math.max(...rows.slice(2, 6).map((r) => r.profit))
    const lateAvg = rows.slice(6).reduce((s, r) => s + r.profit, 0) / rows.slice(6).length
    expect(lateAvg).toBeLessThan(midPeak)
  })

  it('现金始终为正，口碑不崩', () => {
    for (const r of rows) {
      expect(r.cash).toBeGreaterThan(0)
      expect(r.rep).toBeGreaterThanOrEqual(40)
    }
  })
})
