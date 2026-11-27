/** 10 天难度曲线模拟（多种子聚合，纯逻辑） */
import { createDayState, settleFixedCosts, type DayState } from './dayLoop'
import { generateOrders } from './orders'
import { planOptions } from './pcOrder'
import { fulfillPcOption } from './fulfill'
import { createRepairSession, performRepairLayer, repairOutcome, repairQuote } from './phoneRepair'
import { rollEvents } from '../data/events'
import { fixedCostsFor } from './fixedCosts'

export interface DayRun {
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

export interface DayStats {
  day: number
  median: { accepted: number; income: number; fixed: number; profit: number; cash: number }
  p10: { profit: number; cash: number }
  worst: { profit: number; cash: number }
  /** 固定成本占营收比例（中位） */
  fixedRatio: number
}

function percentile(values: number[], p: number): number {
  if (!values.length) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const idx = (sorted.length - 1) * p
  const lo = Math.floor(idx)
  const hi = Math.ceil(idx)
  if (lo === hi) return sorted[lo]
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo)
}

function median(values: number[]): number {
  return percentile(values, 0.5)
}

/** 单种子跑 N 天 */
export function simulateOneSeed(days: number, seedOffset: number): DayRun[] {
  let s: DayState = createDayState(1, 12000, 50, 1)
  const rows: DayRun[] = []
  let recentEventIds: string[] = []
  for (let day = 1; day <= days; day++) {
    const orders = generateOrders({ day, reputation: s.reputation, totalProfit: s.totalProfit, seed: day * 7919 + 17 + seedOffset })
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
      // 玩家策略：在 EV 相近时优先选性价比（利润最高）
      const value = options.find((o) => o.style === 'value') ?? options[0]
      if (!value || !value.pricing.affordable || !value.report.passed) continue
      const res = fulfillPcOption({ option: value, quote: value.pricing.quote, roll: 0.5 })
      income += res.income + res.tip
      cost += res.cost
      accepted++
    }
    const events = rollEvents({ day, reputation: s.reputation, level: 1, cash: s.cash }, day * 977 + 13 + seedOffset, recentEventIds)
    recentEventIds = Array.from(new Set([...recentEventIds, ...events.map((e) => e.id)])).slice(-14)
    const fixed = fixedCostsFor(day, 1)
    const after = settleFixedCosts({
      ...s,
      day,
      cash: s.cash + income - cost,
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

/** 多种子聚合：每个种子跑一遍，再按天取中位数 / 第 10 百分位 / 最差 */
export function simulateManySeeds(seeds = 20, days = 10): { rows: DayRun[][]; stats: DayStats[] } {
  const rows: DayRun[][] = []
  for (let i = 0; i < seeds; i++) rows.push(simulateOneSeed(days, i * 733))
  const stats: DayStats[] = []
  for (let day = 1; day <= days; day++) {
    const at = rows.map((r) => r[day - 1])
    const profits = at.map((r) => r.profit)
    const cashes = at.map((r) => r.cash)
    const incomes = at.map((r) => r.income)
    const fixeds = at.map((r) => r.fixed)
    stats.push({
      day,
      median: {
        accepted: median(at.map((r) => r.accepted)),
        income: median(incomes),
        fixed: median(fixeds),
        profit: median(profits),
        cash: median(cashes),
      },
      p10: { profit: percentile(profits, 0.1), cash: percentile(cashes, 0.1) },
      worst: { profit: Math.min(...profits), cash: Math.min(...cashes) },
      fixedRatio: median(incomes) > 0 ? median(fixeds) / median(incomes) : 0,
    })
  }
  return { rows, stats }
}
