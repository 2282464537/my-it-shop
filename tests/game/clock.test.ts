import { describe, expect, it } from 'vitest'
import { CLOSE_MINUTES, createDayState, dayReducer, type DayState } from '../../src/game/dayLoop'

describe('营业时间线', () => {
  it('开门 09:00，接单登记 15 分钟；开工再按工时推进', () => {
    const s: DayState = createDayState(1)
    const busy: DayState = { ...s, phase: 'OrderQuote', current: { customer: { id: 'c', name: 'A', type: 'student', patience: 50 }, order: {} as never } }
    const accepted = dayReducer(busy, { type: 'ACCEPT_ORDER', quote: 7000 })
    expect(accepted.clock).toBe(9 * 60 + 15)
    expect(accepted.phase).toBe('CustomerQueue')
    const started = dayReducer(accepted, { type: 'START_COMMISSION', id: accepted.commissions[0].id })
    expect(started.clock).toBe(10 * 60 + 15)
    expect(started.hour).toBe(10)
  })

  it('21:00 后不能接新单', () => {
    const s: DayState = { ...createDayState(1), clock: CLOSE_MINUTES, hour: 21, phase: 'OrderQuote', current: { customer: { id: 'c', name: 'A', type: 'student', patience: 50 }, order: {} as never } }
    expect(dayReducer(s, { type: 'ACCEPT_ORDER', quote: 7000 }).phase).toBe('OrderQuote')
  })

  it('事件 −1h 真正扣营业时间', () => {
    const s: DayState = { ...createDayState(1), phase: 'RandomEvent', clock: 11 * 60, events: [{ id: 'e', title: 'x', description: 'x', weight: 1, choices: [{ id: 'slow', label: 'slow', effects: { hours: -1 } }] }] }
    expect(dayReducer(s, { type: 'RESOLVE_EVENT', choiceId: 'slow' }).clock).toBe(11 * 60)
  })
})
describe('商店现金守卫', () => {
  it('现金不足不能购买；成功购买扣现金并记录', () => {
    const poor: DayState = { ...createDayState(1), cash: 500 }
    expect(dayReducer(poor, { type: 'BUY', id: 'bench', cost: 800 }).cash).toBe(500)
    const ok = dayReducer(poor, { type: 'BUY', id: 'stock', cost: 300 })
    expect(ok.cash).toBe(200)
    expect(ok.purchases).toContain('stock')
  })
})
