import { describe, expect, it } from 'vitest'
import { generateOrders } from '../../src/game/orders'
import { canInstallStep, currentSlot, initialAssembly, SLOTS, stepScore } from '../../src/game/assembly'
import { exportSave, importSave } from '../../src/game/saves'
import { useGameStore } from '../../src/game/store'

describe('订单生成器', () => {
  it('同一 seed 产出稳定，且至少 2 单', () => {
    const a = generateOrders({ day: 1, reputation: 50, seed: 42 })
    const b = generateOrders({ day: 1, reputation: 50, seed: 42 })
    expect(a).toEqual(b)
    expect(a.length).toBeGreaterThanOrEqual(2)
  })

  it('口碑越高预算越高', () => {
    const low = generateOrders({ day: 2, reputation: 10, seed: 7 })
    const high = generateOrders({ day: 2, reputation: 95, seed: 7 })
    const avg = (xs: { budget: number }[]) => xs.reduce((s, o) => s + o.budget, 0) / xs.length
    expect(avg(high)).toBeGreaterThan(avg(low))
  })

  it('每单都有验收标准与需求文案', () => {
    for (const o of generateOrders({ day: 3, reputation: 60, seed: 11 })) {
      expect(o.criteria.length).toBeGreaterThan(0)
      expect(o.requirements.length).toBeGreaterThan(0)
      expect(o.deadlineDays).toBeGreaterThanOrEqual(1)
    }
  })
})

describe('装机步骤机', () => {
  it('第一步是主板，装完才解锁 CPU', () => {
    expect(currentSlot(initialAssembly.installed)?.id).toBe('mb')
    expect(canInstallStep('cpu', {})).toBe(false)
    expect(canInstallStep('cpu', { mb: 'x' })).toBe(true)
  })

  it('按顺序装完所有步骤后 currentSlot 为空', () => {
    const installed: Record<string, string> = {}
    for (const s of SLOTS) installed[s.id] = 'x'
    expect(currentSlot(installed)).toBeUndefined()
  })

  it('顺序正确得 100 分，打乱扣分', () => {
    const ids = SLOTS.map((s) => s.id)
    expect(stepScore(ids)).toBe(100)
    expect(stepScore([...ids].reverse())).toBeLessThan(30)
  })
})

describe('存档导入导出', () => {
  it('导出再导入能还原现金与天数', () => {
    useGameStore.getState().restore({ cash: 4321, day: 6, reputation: 77 })
    const text = exportSave()
    useGameStore.getState().reset()
    expect(importSave(text)).toBe(true)
    const s = useGameStore.getState()
    expect(s.cash).toBe(4321)
    expect(s.day).toBe(6)
    expect(s.reputation).toBe(77)
  })

  it('坏数据 / 更高 schema 拒绝导入', () => {
    expect(importSave('not json')).toBe(false)
    expect(importSave(JSON.stringify({ schemaVersion: 99, state: { cash: 1 } }))).toBe(false)
  })
})
