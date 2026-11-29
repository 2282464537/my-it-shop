import type { Customer, Order } from './orders'
import { PHONE_MODELS, REPAIR_FAULTS, repairQuote } from './phoneRepair'

/** 委托状态：排队 → 在修 → 已完成（待取/已结算）→ 已取消 */
export type CommissionStatus = 'queued' | 'working' | 'done' | 'cancelled'

/** 一张委托单：接单只是收下，什么时候开工由玩家决定（便签纸展示） */
export interface Commission {
  id: string
  order: Order
  customer: Customer
  acceptedDay: number
  /** 承诺取件日：超过这天还没做完要扣口碑 */
  promiseDay: number
  status: CommissionStatus
  urgent?: boolean
}

/** 换屏承诺 1 天，整机承诺 2 天（急单当天取，见 urgent） */
export const REPAIR_PROMISE_DAYS = 1
export const PC_PROMISE_DAYS = 2
/** 超期每天扣多少口碑 */
export const OVERDUE_REP_PENALTY = 2
/** 超期几天后顾客取消（不赔钱，不 Game Over） */
export const CANCEL_AFTER_DAYS = 3
/** 接单登记本身占用的时间（分钟） */
export const ACCEPT_MINUTES = 15
/** 急单报酬倍率：+40%（报价按 10 元取整） */
export const URGENT_PAY_MULTIPLIER = 1.4
/** 急单当天没做完：次日取消，口碑 −5 */
export const URGENT_CANCEL_REP_PENALTY = 5

export function promiseDaysFor(order: Order): number {
  return order.kind === 'repair' ? REPAIR_PROMISE_DAYS : PC_PROMISE_DAYS
}

export function createCommission(order: Order, customer: Customer, day: number, urgent = false): Commission {
  return {
    id: 'cm-' + day + '-' + order.id,
    order,
    customer,
    acceptedDay: day,
    promiseDay: day + (urgent ? 0 : promiseDaysFor(order)),
    status: 'queued',
    urgent,
  }
}

/** 急单报价：基础报价 × 1.4，按 10 元取整 */
export function urgentQuote(base: number): number {
  return Math.round((base * URGENT_PAY_MULTIPLIER) / 10) * 10
}

/** 事件生成的急单：手机换屏，承诺当天取（第 2 天后才可能触发） */
export function createUrgentCommission(day: number): Commission {
  const grade = 'third' as const
  const base = repairQuote({ grade })
  const fault = REPAIR_FAULTS[day % REPAIR_FAULTS.length]
  const customer: Customer = { id: 'cus-urgent-' + day, name: '阿杰（急单）', type: 'urgent', patience: 30 }
  const price = urgentQuote(base.suggested)
  const order: Order = {
    id: 'ord-urgent-' + day,
    day,
    customer,
    kind: 'repair',
    budget: price,
    deadlineDays: 0,
    urgent: true,
    requirements: [fault + '，今天必须取', '只换屏，不换整机', '愿意为急修多付 40%'],
    criteria: [{ id: 'budget', label: '急修报价', kind: 'budget', target: price }],
    suggested: { cpuScore: 0, gpuScore: 0, storageGb: 0 },
    repair: { phoneId: PHONE_MODELS[0].id, grade, fault },
    quotedPrice: price,
  }
  return createCommission(order, customer, day, true)
}

/** 同时只允许一张在修；已经有在修的就不动（纯函数） */
export function startCommission(list: Commission[], id: string): Commission[] {
  if (list.some((c) => c.status === 'working')) return list
  return list.map((c) => (c.id === id && c.status === 'queued' ? { ...c, status: 'working' as CommissionStatus } : c))
}

/** 工作台完成 → 委托标记完成（钱在下一段结算流程里走，口径不变） */
export function finishCommission(list: Commission[], orderId: string | undefined): Commission[] {
  if (!orderId) return list
  return list.map((c) => (c.order.id === orderId && c.status === 'working' ? { ...c, status: 'done' as CommissionStatus } : c))
}

export function isOverdue(c: Commission, day: number): boolean {
  return (c.status === 'queued' || c.status === 'working') && c.promiseDay < day
}

/** 进入新的一天时结算超期：扣口碑；超太久则取消 */
export function applyOverdue(list: Commission[], day: number): { list: Commission[]; repDelta: number; cancelled: number } {
  let repDelta = 0
  let cancelled = 0
  const next = list.map((c) => {
    if (!isOverdue(c, day)) return c
    repDelta -= OVERDUE_REP_PENALTY
    if (day - c.promiseDay >= CANCEL_AFTER_DAYS) {
      cancelled += 1
      return { ...c, status: 'cancelled' as CommissionStatus }
    }
    return c
  })
  return { list: next, repDelta, cancelled }
}

/** 急单到承诺日结束还没做完：次日取消并扣口碑（比普通超期重） */
export function settleUrgentMisses(list: Commission[], endingDay: number): { list: Commission[]; repDelta: number; cancelled: number } {
  let repDelta = 0
  let cancelled = 0
  const next = list.map((c) => {
    if (!c.urgent || (c.status !== 'queued' && c.status !== 'working')) return c
    if (c.promiseDay > endingDay) return c
    repDelta -= URGENT_CANCEL_REP_PENALTY
    cancelled += 1
    return { ...c, status: 'cancelled' as CommissionStatus }
  })
  return { list: next, repDelta, cancelled }
}
