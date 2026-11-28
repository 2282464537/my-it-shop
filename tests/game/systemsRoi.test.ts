import { describe, expect, it } from 'vitest'
import { simulateScenarios } from '../../src/game/simSystems'

const SEEDS = Number((globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.SIM_SEEDS ?? 20)
const R = simulateScenarios(SEEDS, 10)

console.log('A', Math.round(R.totalProfit.A))
for (const id of ['B1', 'B2', 'B3', 'B4'] as const) {
  console.log(id, Math.round(R.totalProfit[id]), JSON.stringify(R.scenarios[id].median))
}
console.table(Object.values(R.scenarios).map((s) => ({
  场景: s.label,
  累计利润: Math.round(R.totalProfit[s.id]),
  接单: Math.round(s.median.accepted),
  订单: Math.round(s.median.orders),
  工资: Math.round(s.median.wages),
  采购: Math.round(s.median.purchaseSpend),
  库存费: Math.round(s.median.holdingCost),
  回收买: Math.round(s.median.recycleBuy),
  回收卖: Math.round(s.median.recycleSell),
})))

describe('三套系统 ROI 分析（T6）', () => {
  it('5 场景都跑满 10 天且指标为有限数', () => {
    for (const s of Object.values(R.scenarios)) {
      expect(s.stats).toHaveLength(10)
      expect(Number.isFinite(R.totalProfit[s.id])).toBe(true)
      expect(Number.isFinite(s.median.profit)).toBe(true)
    }
  })
})
