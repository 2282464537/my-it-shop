import { describe, expect, it } from 'vitest'
import { simulateScenarios } from '../../src/game/simSystems'
import { simulateManySeeds } from '../../src/game/sim10'
import { createDayState, dayReducer } from '../../src/game/dayLoop'
import { generateOrders } from '../../src/game/orders'
import { candidateById, staffExtraOrders } from '../../src/game/staff'

const SEEDS = Number((globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.SIM_SEEDS ?? 20)
const R = simulateScenarios(SEEDS, 10)

console.log('A', Math.round(R.totalProfit.A))
for (const id of ['B1', 'B2', 'B3', 'B4'] as const) {
  console.log(id, Math.round(R.totalProfit[id]), ((R.totalProfit[id] - R.totalProfit.A) / R.totalProfit.A * 100).toFixed(1) + '%')
}
console.table(Object.values(R.scenarios).map((s) => ({ 场景: s.label, 累计利润: Math.round(R.totalProfit[s.id]), 接单: Math.round(s.median.accepted), 订单: Math.round(s.median.orders), 工资: Math.round(s.median.wages), 采购: Math.round(s.median.purchaseSpend), 库存费: Math.round(s.median.holdingCost), 回收买: Math.round(s.median.recycleBuy), 回收卖: Math.round(s.median.recycleSell) })))

function avg(list: number[]): number {
  return list.reduce((a, b) => a + b, 0) / Math.max(1, list.length)
}

describe('T7 系统收益化', () => {
  it('B1/B2/B3/B4 的中位累计利润都大于 A', () => {
    for (const id of ['B1', 'B2', 'B3', 'B4'] as const) {
      expect(R.totalProfit[id], id).toBeGreaterThan(R.totalProfit.A)
    }
  })

  it('全买 > 只买一个', () => {
    const bestSingle = Math.max(R.totalProfit.B1, R.totalProfit.B2, R.totalProfit.B3)
    expect(R.totalProfit.B4).toBeGreaterThan(bestSingle)
  })

  it('难度不塌：第 6–10 天中位日利润比第 3–5 天低 ≥30%', () => {
    const stats = R.scenarios.A.stats
    const mid = avg(stats.slice(2, 5).map((s) => s.median.profit))
    const late = avg(stats.slice(5, 10).map((s) => s.median.profit))
    const drop = mid > 0 ? (mid - late) / mid : 0
    expect(mid).toBeGreaterThan(0)
    expect(drop, '中期 ' + Math.round(mid) + ' → 后期 ' + Math.round(late) + '，降幅 ' + (drop * 100).toFixed(1) + '%').toBeGreaterThanOrEqual(0.3)
  })

  it('sim10 的 A 曲线数值不变（回归锁定）', () => {
    const { stats } = simulateManySeeds(20, 10)
    expect(stats.map((s) => Math.round(s.median.profit))).toEqual([1616, 724, 1092, 2037, 1661, 376, 584, -219, -300, 419])
  })

  it('真实 dayLoop 路径：雇人后当天确实多 1 位顾客', () => {
    const candidate = candidateById('tech-laohe')!
    let s = createDayState(3, 20000, 50, 1)
    const before = generateOrders({ day: 3, reputation: 50, seed: 11 }).length
    expect(s.staff).toHaveLength(0)
    s = dayReducer(s, { type: 'HIRE', candidateId: candidate.id })
    expect(s.staff).toHaveLength(1)
    const after = generateOrders({ day: 3, reputation: 50, seed: 11, extraOrders: staffExtraOrders(s.staff) }).length
    expect(after).toBeGreaterThan(before)
  })
})
