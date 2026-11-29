import { describe, expect, it } from 'vitest'
import { createDayState, dayReducer, type DayState } from '../../src/game/dayLoop'
import { SHOP_EVENTS, rollEvents } from '../../src/data/events'
import { applyOverdue, createCommission, createUrgentCommission, promiseDaysFor, settleUrgentMisses, startCommission, urgentQuote, URGENT_CANCEL_REP_PENALTY, URGENT_PAY_MULTIPLIER, type Commission } from '../../src/game/commission'
import { repairQuote } from '../../src/game/phoneRepair'
import type { Customer, Order } from '../../src/game/orders'

const customer: Customer = { id: 'c1', name: '测试客', type: 'student', patience: 60 }
const pcOrder = { id: 'o1', kind: 'gaming', budget: 9000, deadlineDays: 2, urgent: false, requirements: [], criteria: [], suggested: { cpuScore: 80, gpuScore: 80, storageGb: 1000 } } as unknown as Order
const repairOrder = { id: 'o2', kind: 'repair', budget: 780, deadlineDays: 1, urgent: false, requirements: [], criteria: [], suggested: { cpuScore: 0, gpuScore: 0, storageGb: 0 }, repair: { phoneId: 'phone-x1', grade: 'third', fault: '外屏碎裂' } } as unknown as Order

function acceptedState(order: Order, day = 1): DayState {
  const s0 = createDayState(day)
  const picked: DayState = { ...s0, phase: 'OrderQuote', current: { customer, order } }
  return dayReducer(picked, { type: 'ACCEPT_ORDER', quote: 7000 })
}

describe('委托/寄放制', () => {
  it('承诺天数：换屏 1 天，整机 2 天', () => {
    expect(promiseDaysFor(repairOrder)).toBe(1)
    expect(promiseDaysFor(pcOrder)).toBe(2)
  })

  it('接单只是收下：生成排队委托、顾客离开队列、不直接进工作台', () => {
    const s = acceptedState(pcOrder, 3)
    expect(s.phase).toBe('CustomerQueue')
    expect(s.commissions).toHaveLength(1)
    expect(s.commissions[0].status).toBe('queued')
    expect(s.commissions[0].promiseDay).toBe(5)
    expect(s.queue).toHaveLength(0)
    expect(s.current).toBeUndefined()
  })

  it('开工后进入工作台，且同时只允许一张在修', () => {
    const s = acceptedState(pcOrder)
    const started = dayReducer(s, { type: 'START_COMMISSION', id: s.commissions[0].id })
    expect(started.phase).toBe('Workbench')
    expect(started.commissions[0].status).toBe('working')
    const second = dayReducer({ ...started, commissions: [...started.commissions, createCommission(repairOrder, customer, 1)] }, { type: 'START_COMMISSION', id: 'cm-1-o2' })
    expect(second.phase).toBe('Workbench')
    expect(second.commissions.filter((c) => c.status === 'working')).toHaveLength(1)
  })

  it('交付后委托标记完成', () => {
    const s = acceptedState(pcOrder)
    const started = dayReducer(s, { type: 'START_COMMISSION', id: s.commissions[0].id })
    const delivered = dayReducer(started, { type: 'DELIVER', success: true, income: 9000, cost: 6000, tip: 0 })
    expect(delivered.commissions[0].status).toBe('done')
  })

  it('超期每天扣 2 点口碑，拖满 3 天顾客取消', () => {
    const c = createCommission(pcOrder, customer, 1)
    const day4 = applyOverdue([c], 4)
    expect(day4.repDelta).toBe(-2)
    expect(day4.list[0].status).toBe('queued')
    const day7 = applyOverdue([c], 7)
    expect(day7.list[0].status).toBe('cancelled')
    expect(day7.cancelled).toBe(1)
  })

  it('同一时间只启动一张（startCommission 纯函数）', () => {
    const a = createCommission(pcOrder, customer, 1)
    const b = createCommission(repairOrder, customer, 1)
    const once = startCommission([a, b], a.id)
    const twice = startCommission(once, b.id)
    expect(twice.filter((x: Commission) => x.status === 'working')).toHaveLength(1)
  })

  it('急单事件第 2 天起才进池，且一天最多出现一次', () => {
    const ev = SHOP_EVENTS.find((e) => e.id === 'urgent-phone')!
    expect(ev).toBeDefined()
    expect(ev.condition?.({ day: 1, reputation: 52, level: 1, cash: 12000 })).toBe(false)
    expect(ev.condition?.({ day: 2, reputation: 52, level: 1, cash: 12000 })).toBe(true)
    for (let seed = 1; seed <= 40; seed++) {
      const events = rollEvents({ day: 2, reputation: 52, level: 1, cash: 12000 }, seed)
      expect(events.filter((e) => e.id === 'urgent-phone').length).toBeLessThanOrEqual(1)
    }
  })

  it('急单报酬 +40%，承诺日 = 接单当天', () => {
    expect(URGENT_PAY_MULTIPLIER).toBe(1.4)
    expect(urgentQuote(1000)).toBe(1400)
    const c = createUrgentCommission(3)
    expect(c.urgent).toBe(true)
    expect(c.status).toBe('queued')
    expect(c.promiseDay).toBe(3)
    expect(c.order.budget).toBe(urgentQuote(repairQuote({ grade: 'third' }).suggested))
    expect(c.order.quotedPrice).toBe(c.order.budget)
  })

  it('事件选择「接」生成急单委托，「拒」只扣口碑', () => {
    const ev = SHOP_EVENTS.find((e) => e.id === 'urgent-phone')!
    const base: DayState = { ...createDayState(2), phase: 'RandomEvent', events: [ev] }
    const taken = dayReducer(base, { type: 'RESOLVE_EVENT', choiceId: 'take' })
    expect(taken.commissions).toHaveLength(1)
    expect(taken.commissions[0].urgent).toBe(true)
    expect(taken.commissions[0].promiseDay).toBe(2)
    const declined = dayReducer(base, { type: 'RESOLVE_EVENT', choiceId: 'decline' })
    expect(declined.commissions).toHaveLength(0)
    expect(declined.reputation).toBe(49)
  })

  it('急单当天没做完：次日取消并扣 5 点口碑（不叠加普通超期）', () => {
    const urgent = createUrgentCommission(2)
    const ended: DayState = { ...createDayState(2), phase: 'DayEndReport', commissions: [urgent] }
    const next = dayReducer(ended, { type: 'NEXT_DAY' })
    expect(next.commissions[0].status).toBe('cancelled')
    expect(next.reputation).toBe(50 - URGENT_CANCEL_REP_PENALTY)
  })

  it('急单当天做完：次日不扣口碑', () => {
    const urgent = { ...createUrgentCommission(2), status: 'done' as const }
    const ended: DayState = { ...createDayState(2), phase: 'DayEndReport', commissions: [urgent] }
    const next = dayReducer(ended, { type: 'NEXT_DAY' })
    expect(next.commissions[0].status).toBe('done')
    expect(next.reputation).toBe(50)
  })

  it('settleUrgentMisses 只处理到期的未完成急单', () => {
    const due = createUrgentCommission(2)
    const future = { ...createUrgentCommission(2), id: 'future', promiseDay: 5 }
    const res = settleUrgentMisses([due, future], 2)
    expect(res.cancelled).toBe(1)
    expect(res.repDelta).toBe(-URGENT_CANCEL_REP_PENALTY)
    expect(res.list.find((c) => c.id === future.id)?.status).toBe('queued')
  })
})
