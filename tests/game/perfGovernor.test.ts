import { describe, expect, it } from 'vitest'
import {
  CALLS_BUDGET,
  DOWNGRADE_SAMPLES,
  HIGH_FPS,
  LOW_FPS,
  OVER_BUDGET_SAMPLES,
  TRIS_BUDGET,
  UPGRADE_SAMPLES,
  decideQuality,
  overBudget,
  renderParams,
  type GovernorState,
} from '../../src/game/perfGovernor'

const clean: GovernorState = { resolved: 'high', lowStreak: 0, highStreak: 0, overBudgetStreak: 0 }

function feed(steps: Array<{ fps: number; cost?: { calls?: number; tris?: number } }>, start: GovernorState = clean): GovernorState {
  return steps.reduce((s, step) => decideQuality({ ...s, fps: step.fps, cost: step.cost }), start)
}

const low = (n: number) => Array.from({ length: n }, () => ({ fps: 40 }))
const high = (n: number) => Array.from({ length: n }, () => ({ fps: 60 }))

describe('自适应画质', () => {
  it('帧率低于 48 连续 6 个采样才降档，第 5 个不降', () => {
    const after5 = feed(low(DOWNGRADE_SAMPLES - 1))
    expect(after5.resolved).toBe('high')
    expect(after5.lowStreak).toBe(DOWNGRADE_SAMPLES - 1)
    const after6 = feed(low(1), after5)
    expect(after6.resolved).toBe('perf')
    expect(after6.lowStreak).toBe(0)
  })

  it('中间夹一次正常帧率会把低帧计数清零（抗抖动）', () => {
    const mixed = feed([
      { fps: 40 }, { fps: 40 }, { fps: 40 }, { fps: 60 },
      { fps: 40 }, { fps: 40 }, { fps: 40 },
    ])
    expect(mixed.resolved).toBe('high')
    expect(mixed.lowStreak).toBe(3)
  })

  it('降档后要高帧率连续 20 次才回升，回升比降档慢', () => {
    const perf = feed(low(DOWNGRADE_SAMPLES))
    expect(perf.resolved).toBe('perf')
    const almost = feed(high(UPGRADE_SAMPLES - 1), perf)
    expect(almost.resolved).toBe('perf')
    const back = feed(high(1), almost)
    expect(back.resolved).toBe('high')
    expect(UPGRADE_SAMPLES).toBeGreaterThan(DOWNGRADE_SAMPLES)
  })

  it('draw calls 超预算连续 3 次即使帧率正常也降档（集显兜底）', () => {
    const heavy = Array.from({ length: OVER_BUDGET_SAMPLES }, () => ({ fps: 60, cost: { calls: CALLS_BUDGET + 12 } }))
    const before = feed(heavy.slice(0, OVER_BUDGET_SAMPLES - 1), { ...clean, resolved: 'perf' })
    expect(before.overBudgetStreak).toBe(OVER_BUDGET_SAMPLES - 1)
    const s = feed(heavy, { ...clean })
    expect(s.resolved).toBe('perf')
    // 帧率全程 60，说明这次是被开销信号压下去的
    expect(overBudget({ calls: CALLS_BUDGET + 12 })).toBe(true)
    expect(overBudget({ calls: CALLS_BUDGET })).toBe(false)
  })

  it('tris 超 25 万同理；没传开销时只看帧率', () => {
    expect(overBudget({ tris: TRIS_BUDGET + 1 })).toBe(true)
    expect(overBudget({ tris: TRIS_BUDGET })).toBe(false)
    expect(overBudget(undefined)).toBe(false)
    const s = feed([
      { fps: 60, cost: { tris: TRIS_BUDGET + 1 } },
      { fps: 60, cost: { tris: TRIS_BUDGET + 1 } },
      { fps: 60, cost: { tris: TRIS_BUDGET + 1 } },
    ])
    expect(s.resolved).toBe('perf')
  })

  it('非法帧率不改状态；阈值常量本身自洽', () => {
    expect(decideQuality({ ...clean, fps: 0 })).toEqual(clean)
    expect(decideQuality({ ...clean, fps: Number.NaN })).toEqual(clean)
    expect(decideQuality({ ...clean, fps: -5 })).toEqual(clean)
    expect(LOW_FPS).toBeLessThan(HIGH_FPS)
    expect(renderParams('perf')).toEqual({ dpr: 1, shadows: false })
    expect(renderParams('high')).toEqual({ dpr: [1, 1.5], shadows: true })
  })
})
