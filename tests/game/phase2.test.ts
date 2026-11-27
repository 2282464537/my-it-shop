import { describe, expect, it } from 'vitest'
import { SHOP_EVENTS } from '../../src/data/events'
import { generateOrders, type OrderKind } from '../../src/game/orders'
import { fixedCostsFor, inventoryCost } from '../../src/game/fixedCosts'
import { CRISIS_EVENT_ID, LOW_REP_THRESHOLD, dayProfile, isKindUnlocked } from '../../src/game/difficulty'
import { createDayState, settleFixedCosts, type DayState } from '../../src/game/dayLoop'

describe('事件池扩充到 20+', () => {
  it('至少 20 个事件，且新增事件都在', () => {
    expect(SHOP_EVENTS.length).toBeGreaterThanOrEqual(20)
    const ids = SHOP_EVENTS.map((e) => e.id)
    for (const id of ['slow-season', 'big-client-haggle', 'staff-raise', 'rival-opens', 'platform-audit', 'parts-shortage', 'returning-client', 'city-contest', 'bad-review-wave', 'power-bill']) {
      expect(ids).toContain(id)
    }
  })

  it('差评潮事件 id 与难度模块一致', () => {
    expect(SHOP_EVENTS.some((e) => e.id === CRISIS_EVENT_ID)).toBe(true)
    expect(SHOP_EVENTS.find((e) => e.id === CRISIS_EVENT_ID)?.condition?.({ day: 5, reputation: LOW_REP_THRESHOLD - 1, level: 1, cash: 1000 })).toBe(true)
  })
})

describe('订单解锁门槛', () => {
  function kindsOf(reputation: number, totalProfit: number, day = 3): OrderKind[] {
    const kinds = new Set<OrderKind>()
    for (let seed = 1; seed <= 25; seed++) {
      for (const o of generateOrders({ day, reputation, totalProfit, seed })) kinds.add(o.kind)
    }
    return [...kinds]
  }

  it('低口碑低利润不出直播/工作站单', () => {
    const kinds = kindsOf(45, 0)
    expect(kinds).not.toContain('workstation')
    expect(kinds).not.toContain('stream')
  })

  it('口碑够高才出现直播单，利润够才出现工作站单', () => {
    expect(isKindUnlocked('stream', { reputation: 55, totalProfit: 0 })).toBe(true)
    expect(kindsOf(58, 0)).toContain('stream')
    expect(kindsOf(70, 9000)).toContain('workstation')
  })
})

describe('固定成本与库存', () => {
  it('打烊结算扣固定成本，现金不足记欠款', () => {
    const s = createDayState(6, 500, 50, 1)
    const after = settleFixedCosts({ ...s, phase: 'DayEndReport', stockUnits: 3 })
    expect(after.arrears).toBeGreaterThan(0)
    expect(after.cash).toBe(0)
    expect(after.reputation).toBe(49)
    expect(after.lastCosts?.total).toBeGreaterThan(fixedCostsFor(6, 1).total)
  })

  it('库存越多占用越高，欠款次日继续扣', () => {
    expect(inventoryCost(6)).toBeGreaterThan(inventoryCost(2))
    const s = createDayState(3, 5000, 50, 1)
    const once = settleFixedCosts({ ...s, phase: 'DayEndReport', cash: 500 })
    expect(once.arrears).toBeGreaterThan(0)
    const twice = settleFixedCosts({ ...once, day: once.day, phase: 'DayEndReport', cash: 2000 })
    expect(twice.lastCosts?.arrears).toBe(once.arrears)
  })

  it('连续低口碑累计 streak，恢复后清零', () => {
    let s: DayState = { ...createDayState(4, 1000, 39, 1), phase: 'DayEndReport' }
    s = settleFixedCosts(s)
    expect(s.lowRepStreak).toBe(1)
    const good = settleFixedCosts({ ...s, reputation: 55 })
    expect(good.lowRepStreak).toBe(0)
  })
})

describe('难度曲线', () => {
  it('前期验收目标更低，后期恢复到 100%', () => {
    expect(dayProfile(1).targetScale).toBeLessThan(dayProfile(7).targetScale)
    expect(dayProfile(8).targetScale).toBe(1)
  })
})
