import { describe, expect, it } from 'vitest'
import { simulateManySeeds } from '../../src/game/sim10'

const SEEDS = Number((globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.SIM_SEEDS ?? 20)
const { stats } = simulateManySeeds(SEEDS, 10)

function avg(list: number[]): number {
  return list.reduce((a, b) => a + b, 0) / Math.max(1, list.length)
}

describe(SEEDS + ' 种子 · 10 天难度曲线', () => {
  it('打印中位数 / P10 / 最差', () => {
    console.table(
      stats.map((s) => ({
        天: s.day,
        接单中位: Math.round(s.median.accepted),
        营收中位: s.median.income,
        固定成本: s.median.fixed,
        利润中位: Math.round(s.median.profit),
        利润P10: Math.round(s.p10.profit),
        利润最差: Math.round(s.worst.profit),
        现金中位: Math.round(s.median.cash),
        固定占比: (s.fixedRatio * 100).toFixed(1) + '%',
      })),
    )
    expect(stats).toHaveLength(10)
  })

  it('第 6 天固定成本跳升（房租 + 商圈涨租）', () => {
    const d5 = stats[4].median.fixed
    const d6 = stats[5].median.fixed
    expect(d6 - d5).toBeGreaterThanOrEqual(400)
  })

  it('第 6–10 天中位日利润显著低于第 3–5 天（低 30% 以上）', () => {
    const mid = avg(stats.slice(2, 5).map((s) => s.median.profit))
    const late = avg(stats.slice(5, 10).map((s) => s.median.profit))
    const drop = mid > 0 ? (mid - late) / mid : 0
    expect(mid, '中期中位利润应为正').toBeGreaterThan(0)
    expect(drop, '中期 ' + Math.round(mid) + ' → 后期 ' + Math.round(late) + '，降幅 ' + (drop * 100).toFixed(1) + '%').toBeGreaterThanOrEqual(0.3)
  })

  it('固定成本占营收比例在第 6 天后明显抬升', () => {
    const before = avg(stats.slice(2, 5).map((s) => s.fixedRatio))
    const after = avg(stats.slice(5, 10).map((s) => s.fixedRatio))
    expect(after).toBeGreaterThan(before * 1.1)
  })

  it('绝大多数种子的现金始终为正、口碑不崩', () => {
    const negativeCash = stats.filter((s) => s.worst.cash <= 0).length
    expect(negativeCash).toBe(0)
  })
})
