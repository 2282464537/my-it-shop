import { describe, expect, it } from 'vitest'
import { simulateWithSystems } from '../../src/game/simSystems'

const SEEDS = Number((globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.SIM_SEEDS ?? 20)
const RESULT = simulateWithSystems(SEEDS, 10)
const { baseline, withSystems, totalProfit } = RESULT

console.log('A 无系统中位累计利润：¥' + Math.round(totalProfit.baseline))
console.log('B 有系统中位累计利润：¥' + Math.round(totalProfit.withSystems))
console.log('差值：' + totalProfit.diffPct.toFixed(1) + '%')
console.table(
  baseline.map((s, i) => ({
    天: s.day,
    'A利润中位': Math.round(s.median.profit),
    'B利润中位': Math.round(withSystems[i].median.profit),
    'A现金中位': Math.round(s.median.cash),
    'B现金中位': Math.round(withSystems[i].median.cash),
    'A接单': Math.round(s.median.accepted),
    'B接单': Math.round(withSystems[i].median.accepted),
  })),
)

describe('有系统 vs 无系统数值对比（T2）', () => {
  it('同种子两次调用结果完全相同（确定性）', () => {
    const a = simulateWithSystems(2, 3)
    const b = simulateWithSystems(2, 3)
    expect(a.withSystems).toEqual(b.withSystems)
    expect(a.baseline).toEqual(b.baseline)
  })

  it('B 场景每天现金 > 0（不贷款、不出现负现金）', () => {
    for (const day of withSystems) {
      expect(day.worst.cash, '第 ' + day.day + ' 天最差现金').toBeGreaterThan(0)
    }
  })

  it('两套都跑满 10 天且每天都有统计行', () => {
    expect(baseline).toHaveLength(10)
    expect(withSystems).toHaveLength(10)
    for (const day of [...baseline, ...withSystems]) {
      expect(Number.isFinite(day.median.profit)).toBe(true)
      expect(Number.isFinite(day.median.cash)).toBe(true)
      expect(day.median.accepted).toBeGreaterThanOrEqual(0)
    }
  })
})
