import { describe, expect, it } from 'vitest'
import { PHONE_MODELS, REPAIR_LAYERS, checkRepairReady, repairQuote, runRepair } from '../../src/game/phoneRepair'

describe('1B 手机换屏', () => {
  it('三档屏价格：原装 > 拆机 > 国产', () => {
    const p = PHONE_MODELS[0].screenPrices
    expect(p.genuine).toBeGreaterThan(p.pulled)
    expect(p.pulled).toBeGreaterThan(p.third)
  })

  it('报价含成本与工费，且利润为正', () => {
    const q = repairQuote({ grade: 'third', labor: 120 })
    expect(q.partsCost).toBe(399)
    expect(q.suggested).toBeGreaterThan(q.partsCost + q.labor)
    expect(q.profit).toBeGreaterThan(0)
  })

  it('拆机顺序：后盖 → 排线 → 屏幕', () => {
    expect(REPAIR_LAYERS.map((l) => l.id)).toEqual(['back', 'cable', 'screen'])
    expect(checkRepairReady(['heatgun', 'pry', 'screwdriver', 'tweezers'], ['back', 'cable', 'screen'])).toEqual([])
    expect(checkRepairReady(['heatgun', 'pry', 'screwdriver', 'tweezers'], ['cable', 'back']).length).toBeGreaterThan(0)
  })

  it('缺工具提示', () => {
    const problems = checkRepairReady(['pry'], ['back'])
    expect(problems.some((p) => p.includes('热风枪'))).toBe(true)
  })

  it('风险掷骰：低 roll 触发事故并扣分', () => {
    const bad = runRepair(REPAIR_LAYERS, [0.01, 0.01, 0.01])
    expect(bad.success).toBe(false)
    expect(bad.incidents.length).toBeGreaterThan(0)
    expect(bad.score).toBeLessThan(100)
    const good = runRepair(REPAIR_LAYERS, [0.99, 0.99, 0.99])
    expect(good.success).toBe(true)
    expect(good.minutes).toBe(28)
  })
})
