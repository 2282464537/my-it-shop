import type { Customer, Order } from './orders'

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
