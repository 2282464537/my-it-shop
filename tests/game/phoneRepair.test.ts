import { describe, expect, it } from 'vitest'
import {
  PHONE_MODELS,
  REPAIR_LAYERS,
  checkRepairReady,
  createRepairSession,
  gradeOptions,
  performRepairLayer,
  repairNextLayer,
  repairOutcome,
  repairQuote,
  repairToolStatus,
  runRepair,
} from '../../src/game/phoneRepair'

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

describe('1B 换屏会话与结算', () => {
  it('创建会话：默认四件工具齐全，三层未拆', () => {
    const s = createRepairSession({ orderId: 'ord-1', phoneId: 'phone-x1', grade: 'third' })
    expect(s.status).toBe('ready')
    expect(s.tools).toHaveLength(4)
    expect(s.doneLayers).toEqual([])
    expect(repairNextLayer(s)?.id).toBe('back')
  })

  it('拆机顺序固定，跳层不生效', () => {
    const s = createRepairSession({ orderId: 'ord-1', phoneId: 'phone-x1', grade: 'third' })
    const jump = performRepairLayer(s, 'screen', 0.99)
    expect(jump.doneLayers).toEqual([])
    const first = performRepairLayer(s, 'back', 0.99)
    expect(first.doneLayers).toEqual(['back'])
    expect(repairNextLayer(first)?.id).toBe('cable')
  })

  it('缺工具时该层不可执行', () => {
    const s = createRepairSession({ orderId: 'ord-1', phoneId: 'phone-x1', grade: 'third', tools: ['pry'] })
    const after = performRepairLayer(s, 'back', 0.99)
    expect(after.doneLayers).toEqual([])
    expect(repairToolStatus(s.tools).filter((t) => !t.owned)).toHaveLength(3)
  })

  it('三层拆完状态 done，事故按 roll 触发', () => {
    let s = createRepairSession({ orderId: 'ord-1', phoneId: 'phone-x1', grade: 'third' })
    s = performRepairLayer(s, 'back', 0.01)
    s = performRepairLayer(s, 'cable', 0.99)
    s = performRepairLayer(s, 'screen', 0.99)
    expect(s.status).toBe('done')
    expect(s.incidents).toHaveLength(1)
    expect(s.minutes).toBe(28)
    expect(s.score).toBe(75)
  })

  it('无事故成功结算：收全款 + 3% 小费，利润为正', () => {
    let s = createRepairSession({ orderId: 'ord-1', phoneId: 'phone-x1', grade: 'third' })
    s = performRepairLayer(s, 'back', 0.99)
    s = performRepairLayer(s, 'cable', 0.99)
    s = performRepairLayer(s, 'screen', 0.99)
    const q = repairQuote({ grade: 'third' })
    const out = repairOutcome(s, q.suggested)
    expect(out.success).toBe(true)
    expect(out.income).toBe(q.suggested)
    expect(out.profit).toBe(q.suggested + out.tip - q.partsCost)
    expect(out.criteria.every((c) => c.passed)).toBe(true)
  })

  it('有事故失败结算：收入 0，损失含赔件', () => {
    let s = createRepairSession({ orderId: 'ord-1', phoneId: 'phone-x1', grade: 'third' })
    s = performRepairLayer(s, 'back', 0.99)
    s = performRepairLayer(s, 'cable', 0.01)
    s = performRepairLayer(s, 'screen', 0.99)
    const out = repairOutcome(s, 660)
    expect(out.success).toBe(false)
    expect(out.income).toBe(0)
    expect(out.cost).toBeGreaterThan(399)
    expect(out.profit).toBeLessThan(0)
    expect(out.criteria.find((c) => c.id === 'risk')?.passed).toBe(false)
  })

  it('三档屏报价与利润排序合理', () => {
    const opts = gradeOptions()
    expect(opts.map((o) => o.grade)).toEqual(['genuine', 'pulled', 'third'])
    expect(opts[0].suggested).toBeGreaterThan(opts[1].suggested)
    expect(opts[1].suggested).toBeGreaterThan(opts[2].suggested)
    for (const o of opts) expect(o.profit).toBeGreaterThan(0)
  })
})
