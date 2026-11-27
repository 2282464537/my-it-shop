import { describe, expect, it } from 'vitest'
import { rollEvents } from '../../src/data/events'
import { createDayState, dayReducer, OPEN_MINUTES, type DayState } from '../../src/game/dayLoop'
import { generateOrders } from '../../src/game/orders'
import { deserializeDayState, serializeDayState } from '../../src/game/daySaves'

const ORDER_FIXTURE = { current: { customer: { id: 'c-x', name: '测试顾客', type: 'student' as const, patience: 60 }, order: {} as never } }

/** 跑完整一天：事件 → 接待 → 接单 → 装配 → 交付 → 结算 → 打烊 → 采购 → 次日 */
function runDay(state: DayState, day: number): DayState {
  let s = dayReducer(state, { type: 'START_DAY', day })
  const events = rollEvents({ day, reputation: s.reputation, level: s.level, cash: s.cash }, day * 977 + 13)
  const customers = generateOrders({ day, reputation: s.reputation, seed: day * 11 }).map((o) => o.customer)
  s = { ...s, events, queue: customers }
  for (const e of events) s = dayReducer({ ...s, phase: 'RandomEvent' }, { type: 'RESOLVE_EVENT', choiceId: e.choices[0].id })
  s = { ...s, phase: 'OrderQuote', ...ORDER_FIXTURE }
  s = dayReducer(s, { type: 'ACCEPT_ORDER', quote: 7000 })
  s = dayReducer(s, { type: 'FINISH_BUILD' })
  s = dayReducer(s, { type: 'DELIVER', success: true, income: 7000, cost: 5000, tip: 100 })
  s = dayReducer(s, { type: 'SETTLE_DONE' })
  s = dayReducer(s, { type: 'CLOSE_SHOP' })
  if (s.phase !== 'DayEndReport') throw new Error('should be DayEndReport, got ' + s.phase)
  s = dayReducer(s, { type: 'START_SHOPPING' })
  return dayReducer(s, { type: 'NEXT_DAY' })
}

describe('三天连续经营（纯函数，无浏览器）', () => {
  it('连跑 3 天：每天事件不同、订单不同，day/clock/history 正确', () => {
    let s = createDayState(1, 12000, 50, 1)
    const eventSets: string[][] = []
    const orderSets: string[][] = []
    for (let day = 1; day <= 3; day++) {
      const events = rollEvents({ day, reputation: s.reputation, level: s.level, cash: s.cash }, day * 977 + 13)
      eventSets.push(events.map((e) => e.id))
      orderSets.push(generateOrders({ day, reputation: s.reputation, seed: day * 11 }).map((o) => o.id))
      s = runDay(s, day)
      expect(s.day).toBe(day + 1)
      expect(s.phase).toBe('DayStart')
      expect(s.clock).toBe(OPEN_MINUTES)
      expect(s.queue).toEqual([])
    }
    expect(eventSets[0].join() !== eventSets[1].join() || eventSets[1].join() !== eventSets[2].join()).toBe(true)
    expect(orderSets[0].join()).not.toBe(orderSets[1].join())
    expect(s.history.length).toBe(3)
    expect(s.stats.served).toBe(0)
  })

  it('存 → 读 → 继续第 3 天：状态一致', () => {
    let s = createDayState(1, 12000, 50, 1)
    s = runDay(s, 1)
    const restored = deserializeDayState(serializeDayState(s))
    expect(restored?.day).toBe(2)
    expect(restored?.history.length).toBe(1)
    const day2 = runDay(restored as DayState, 2)
    expect(day2.day).toBe(3)
    expect(day2.history.length).toBe(2)
  })

  it('坏存档返回 null', () => {
    expect(deserializeDayState('nope')).toBeNull()
    expect(deserializeDayState(JSON.stringify({ version: 99, state: {} }))).toBeNull()
  })
})
