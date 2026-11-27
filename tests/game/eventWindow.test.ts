import { describe, expect, it } from 'vitest'
import { createDayState, dayReducer, type DayState } from '../../src/game/dayLoop'
import { SHOP_EVENTS } from '../../src/data/events'

describe('跨天事件窗口累积', () => {
  it('NEXT_DAY 保留前两天的事件，而不是只留当天', () => {
    const base = createDayState(1)
    const day1: DayState = {
      ...base,
      phase: 'DayEndReport',
      events: [SHOP_EVENTS[0]],
      recentEventIds: [],
    }
    const day2 = dayReducer(day1, { type: 'NEXT_DAY' })
    // 进入第 2 天时，第 1 天的事件应进入排除窗口
    expect(day2.recentEventIds).toContain(SHOP_EVENTS[0].id)

    const day2WithEvents: DayState = { ...day2, phase: 'DayEndReport', events: [SHOP_EVENTS[1]] }
    const day3 = dayReducer(day2WithEvents, { type: 'NEXT_DAY' })
    expect(day3.recentEventIds).toContain(SHOP_EVENTS[0].id)
    expect(day3.recentEventIds).toContain(SHOP_EVENTS[1].id)
    expect(day3.recentEventIds.length).toBeLessThanOrEqual(14)
  })

  it('窗口不会无限增长', () => {
    let s = createDayState(1)
    for (let i = 0; i < 12; i++) {
      s = dayReducer({ ...s, phase: 'DayEndReport', events: [SHOP_EVENTS[i % SHOP_EVENTS.length]] }, { type: 'NEXT_DAY' })
    }
    expect(s.recentEventIds.length).toBeLessThanOrEqual(14)
    expect(s.recentEventIds.length).toBeGreaterThanOrEqual(6)
  })
})
