import { describe, expect, it } from 'vitest'
import { createDayState, dayReducer, queueInvariantHolds, type DayState } from '../../src/game/dayLoop'
import type { Order } from '../../src/game/orders'

function order(id: string, kind: Order['kind'], budget: number): Order {
  return {
    id, day: 1, customer: { id: 'cus-' + id, name: '客人' + id, type: 'regular', patience: 80 },
    kind, budget, deadlineDays: 2, urgent: false,
    requirements: ['测试'], criteria: [{ id: 'budget', label: '预算', kind: 'budget', target: budget }],
    suggested: { cpuScore: 60, gpuScore: 60, storageGb: 1000 },
  }
}

describe('队列与订单一一对应', () => {
  it('结算一位客人后，剩余 queue 与 queueOrders 仍对齐', () => {
    const a = order('a', 'repair', 800)
    const b = order('b', 'gaming', 8000)
    const c = order('c', 'office', 4500)
    let s: DayState = { ...createDayState(1), phase: 'CustomerQueue', queue: [a.customer, b.customer, c.customer], queueOrders: [a, b, c] }

    s = dayReducer(s, { type: 'PICK_CUSTOMER', customerId: a.customer.id, order: a })
    s = dayReducer(s, { type: 'ACCEPT_ORDER', quote: 660 })
    s = dayReducer(s, { type: 'DELIVER', success: true, income: 660, cost: 399, tip: 20 })
    s = dayReducer(s, { type: 'SETTLE_DONE' })

    expect(s.queue.map((x) => x.id)).toEqual([b.customer.id, c.customer.id])
    expect(s.queueOrders.map((x) => x.id)).toEqual(['b', 'c'])
    s.queue.forEach((customer, i) => expect(s.queueOrders[i].customer.id).toBe(customer.id))
  })

  it('任意动作序列后 queue 与 queueOrders 保持一一对应（防软锁不变量）', () => {
    const a = order('a', 'gaming', 8000)
    const b = order('b', 'repair', 800)
    let s: DayState = { ...createDayState(1), phase: 'CustomerQueue', queue: [a.customer, b.customer], queueOrders: [a, b] }
    expect(queueInvariantHolds(s)).toBe(true)
    s = dayReducer(s, { type: 'PICK_CUSTOMER', customerId: a.customer.id, order: a })
    s = dayReducer(s, { type: 'REJECT_ORDER' })
    expect(s.queue).toHaveLength(1)
    expect(s.queueOrders).toHaveLength(1)
    expect(queueInvariantHolds(s)).toBe(true)
    s = dayReducer(s, { type: 'PICK_CUSTOMER', customerId: b.customer.id, order: b })
    s = dayReducer(s, { type: 'REJECT_ORDER' })
    expect(s.phase).toBe('DayEndReport')
    expect(queueInvariantHolds(s)).toBe(true)
  })

  it('次日清空队列与订单', () => {
    const a = order('a', 'gaming', 8000)
    let s: DayState = { ...createDayState(1), phase: 'CustomerQueue', queue: [a.customer], queueOrders: [a] }
    s = dayReducer(s, { type: 'NEXT_DAY' })
    expect(s.queue).toEqual([])
    expect(s.queueOrders).toEqual([])
  })
})
