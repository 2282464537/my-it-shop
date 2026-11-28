import { describe, expect, it } from 'vitest'
import { SHOP_EVENTS, rollEvents } from '../../src/data/events'
import { PHASE_ORDER, createDayState, dayReducer, nextPhase, queueInvariantHolds, type DayState } from '../../src/game/dayLoop'
import type { Order } from '../../src/game/orders'

describe('随机事件表', () => {
  it('至少 20 个事件，每个都有权重与至少 2 个选择', () => {
    expect(SHOP_EVENTS.length).toBeGreaterThanOrEqual(20)
    for (const e of SHOP_EVENTS) {
      expect(e.weight).toBeGreaterThan(0)
      expect(e.choices.length).toBeGreaterThanOrEqual(2)
    }
  })

  it('同一 seed 抽到相同事件，且每天 1–2 个', () => {
    const ctx = { day: 2, reputation: 70, level: 3, cash: 10000 }
    const a = rollEvents(ctx, 123)
    const b = rollEvents(ctx, 123)
    expect(a.map((e) => e.id)).toEqual(b.map((e) => e.id))
    expect(a.length).toBeGreaterThanOrEqual(1)
    expect(a.length).toBeLessThanOrEqual(2)
  })

  it('条件不满足的事件不会被抽到', () => {
    const low = { day: 1, reputation: 10, level: 1, cash: 10000 }
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const ids = rollEvents(low, seed).map((e) => e.id)
      expect(ids).not.toContain('influencer')
      expect(ids).not.toContain('platform-event')
      expect(ids).not.toContain('staff-leave')
    }
  })
})

describe('日循环状态机', () => {
  it('阶段顺序固定，不含分关字段', () => {
    expect(PHASE_ORDER).toEqual([
      'DayStart', 'RandomEvent', 'CustomerQueue', 'OrderQuote', 'Workbench',
      'Delivery', 'OrderSettlement', 'DayEndReport', 'ShopPhase', 'NextDay',
    ])
    expect(nextPhase('DayStart')).toBe('RandomEvent')
    expect(nextPhase('OrderSettlement')).toBe('DayEndReport')
  })

  it('START_DAY 回到事件阶段并清空当天统计', () => {
    const s = dayReducer(createDayState(3), { type: 'START_DAY' })
    expect(s.phase).toBe('RandomEvent')
    expect(s.stats.served).toBe(0)
    expect(s.day).toBe(3)
  })

  it('结算事件后回到事件或进入顾客队列', () => {
    const base = createDayState()
    const withEvents: DayState = { ...base, phase: 'RandomEvent', events: [SHOP_EVENTS[0]] }
    const after = dayReducer(withEvents, { type: 'RESOLVE_EVENT', choiceId: 'normal' })
    expect(['CustomerQueue', 'RandomEvent']).toContain(after.phase)
    expect(after.resolvedEvents).toContain(SHOP_EVENTS[0].id)
  })

  it('交付后进入单笔结算，口碑按成功/失败变化', () => {
    const s: DayState = { ...createDayState(), phase: 'Delivery', cash: 1000, reputation: 50 }
    const ok = dayReducer(s, { type: 'DELIVER', success: true, income: 8000, cost: 6000, tip: 100 })
    expect(ok.phase).toBe('OrderSettlement')
    expect(ok.cash).toBe(1000 + 8000 + 100 - 6000)
    expect(ok.reputation).toBe(52)
    const bad = dayReducer(s, { type: 'DELIVER', success: false, income: 5000, cost: 6000, tip: 0 })
    expect(bad.reputation).toBe(46)
    expect(bad.stats.failed).toBe(1)
  })

  it('单笔结算完成：有顾客回队列，没顾客进日报', () => {
    const withQueue: DayState = {
      ...createDayState(),
      phase: 'OrderSettlement',
      hour: 12,
      queue: [{ id: 'c1', name: 'A', type: 'student', patience: 50 }, { id: 'c2', name: 'B', type: 'regular', patience: 80 }],
      current: undefined,
    }
    const next = dayReducer(withQueue, { type: 'SETTLE_DONE' })
    expect(next.phase).toBe('CustomerQueue')
    const empty: DayState = { ...withQueue, queue: [] }
    expect(dayReducer(empty, { type: 'SETTLE_DONE' }).phase).toBe('DayEndReport')
  })

  it('打烊 → 采购 → 次日回到 DayStart 并清空队列', () => {
    let s: DayState = { ...createDayState(), phase: 'CustomerQueue' }
    s = dayReducer(s, { type: 'CLOSE_SHOP' })
    expect(s.phase).toBe('DayEndReport')
    s = dayReducer(s, { type: 'START_SHOPPING' })
    expect(s.phase).toBe('ShopPhase')
    s = dayReducer(s, { type: 'NEXT_DAY' })
    expect(s.phase).toBe('DayStart')
    expect(s.day).toBe(2)
    expect(s.queue).toEqual([])
  })
})

describe('拒单防软锁（T0-B）', () => {
  const stuckOrder: Order = {
    id: 'ord-stuck', day: 2,
    customer: { id: 'cus-stuck', name: '小林同学', type: 'student', patience: 60 },
    kind: 'office', budget: 4100, deadlineDays: 2, urgent: false,
    requirements: ['预算有限'],
    criteria: [
      { id: 'budget', label: '整机预算', kind: 'budget', target: 4100 },
      { id: 'storage', label: '固态容量', kind: 'storageGb', target: 1000 },
    ],
    suggested: { cpuScore: 60, gpuScore: 40, storageGb: 1000 },
  }

  it('第 2 天唯一一单无解：拒单后队列清空并进入日报，不允许停在 CustomerQueue', () => {
    let s: DayState = {
      ...createDayState(2), phase: 'CustomerQueue', clock: 12 * 60, hour: 12,
      queue: [stuckOrder.customer], queueOrders: [stuckOrder],
    }
    s = dayReducer(s, { type: 'PICK_CUSTOMER', customerId: 'cus-stuck', order: stuckOrder })
    expect(s.phase).toBe('OrderQuote')
    s = dayReducer(s, { type: 'REJECT_ORDER' })
    expect(s.queue).toEqual([])
    expect(s.queueOrders).toEqual([])
    expect(s.current).toBeUndefined()
    expect(s.phase).toBe('DayEndReport')
    expect(s.clock).toBe(12 * 60 + 30)
    expect(queueInvariantHolds(s)).toBe(true)
    // 同一单不能再被接待
    const again = dayReducer(s, { type: 'PICK_CUSTOMER', customerId: 'cus-stuck', order: stuckOrder })
    expect(again.phase).toBe('DayEndReport')
    expect(again.queue).toEqual([])
  })

  it('队列还有下一位时：拒单只移除当前顾客，30 分钟计入营业时间', () => {
    const next: Order = { ...stuckOrder, id: 'ord-next', customer: { ...stuckOrder.customer, id: 'cus-next', name: '王姐' } }
    let s: DayState = {
      ...createDayState(2), phase: 'CustomerQueue', clock: 11 * 60, hour: 11,
      queue: [stuckOrder.customer, next.customer], queueOrders: [stuckOrder, next],
    }
    s = dayReducer(s, { type: 'PICK_CUSTOMER', customerId: 'cus-stuck', order: stuckOrder })
    s = dayReducer(s, { type: 'REJECT_ORDER' })
    expect(s.queue.map((c) => c.id)).toEqual(['cus-next'])
    expect(s.queueOrders.map((o) => o.id)).toEqual(['ord-next'])
    expect(s.phase).toBe('CustomerQueue')
    expect(s.clock).toBe(11 * 60 + 30)
    expect(queueInvariantHolds(s)).toBe(true)
  })
})
