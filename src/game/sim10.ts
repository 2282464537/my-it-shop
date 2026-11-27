/** 10 天难度曲线模拟（纯逻辑，无 UI/存储依赖） */
import { createDayState, settleFixedCosts, type DayState } from './dayLoop'
import { generateOrders } from './orders'
import { planOptions } from './pcOrder'
import { fulfillPcOption } from './fulfill'
import { createRepairSession, performRepairLayer, repairOutcome, repairQuote } from './phoneRepair'
import { rollEvents } from '../data/events'
import { fixedCostsFor } from './fixedCosts'

export interface DayRow {
  day: number
  orders: number
  accepted: number
  income: number
  cost: number
  fixed: number
  profit: number
  cash: number
  rep: number
  events: string
}

/** 预估一单能赚多少（用于排序，不参与结算） */
function estimateOrderValue(order: ReturnType<typeof generateOrders>[number]): number {
  if (order.kind === 'repair') {
    if (!order.repair) return 0
    const q = repairQuote({ grade: order.repair.grade })
    return q.suggested <= order.budget ? q.profit : -1
  }
  const options = planOptions(order)
  const value = options.find((o) => o.style === 'value') ?? options[0]
  if (!value || !value.pricing.affordable || !value.report.passed) return -1
  return value.pricing.profit
}

/** 策略：只接“性价比方案达标且能赚钱”的单；手机维修只接预算够的档位 */
export function simulateDays(days = 10): DayRow[] {
  let s: DayState = createDayState(1, 12000, 50, 1)
  const rows: DayRow[] = []
  let recentEventIds: string[] = []
  for (let day = 1; day <= days; day++) {
    // 真人会先挑赚钱的单：按预估利润从高到低排
    const orders = generateOrders({ day, reputation: s.reputation, totalProfit: s.totalProfit })
      .map((o) => ({ o, est: estimateOrderValue(o) }))
      .sort((a, b) => b.est - a.est)
      .map((x) => x.o)
    let income = 0
    let cost = 0
    let accepted = 0
    for (const order of orders) {
      if (order.kind === 'repair') {
        if (!order.repair) continue
        const q = repairQuote({ grade: order.repair.grade })
        if (q.suggested > order.budget) continue
        let sess = createRepairSession({ orderId: order.id, phoneId: order.repair.phoneId, grade: order.repair.grade })
        sess = performRepairLayer(sess, 'back', 0.99)
        sess = performRepairLayer(sess, 'cable', 0.99)
        sess = performRepairLayer(sess, 'screen', 0.99)
        const out = repairOutcome(sess, q.suggested)
        income += out.income + out.tip
        cost += out.cost
        accepted++
        continue
      }
      const options = planOptions(order)
      const value = options.find((o) => o.style === 'value') ?? options[0]
      if (!value || !value.pricing.affordable || !value.report.passed) continue
      const res = fulfillPcOption({ option: value, quote: value.pricing.quote, roll: 0.99 })
      income += res.income + res.tip
      cost += res.cost
      accepted++
    }
    const events = rollEvents({ day, reputation: s.reputation, level: 1, cash: s.cash }, day * 977 + 13, recentEventIds)
    recentEventIds = Array.from(new Set([...recentEventIds, ...events.map((e) => e.id)])).slice(-14)
    const fixed = fixedCostsFor(day, 1)
    const cashBeforePay = s.cash + income - cost
    const after = settleFixedCosts({
      ...s,
      day,
      cash: cashBeforePay,
      stats: { income, cost, tips: 0, profit: income - cost, served: accepted, failed: 0 },
    })
    rows.push({
      day, orders: orders.length, accepted, income, cost,
      fixed: fixed.total,
      profit: income - cost - fixed.total,
      cash: after.cash,
      rep: after.reputation,
      events: events.map((x) => x.title).join('/'),
    })
    s = { ...after, day: day + 1, phase: 'DayStart', events: [], stats: { income: 0, cost: 0, tips: 0, profit: 0, served: 0, failed: 0 } }
  }
  return rows
}
