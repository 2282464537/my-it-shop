import { describe, it } from 'vitest'
import { createDayState, dayReducer, settleFixedCosts } from '../../src/game/dayLoop'
import { generateOrders } from '../../src/game/orders'
import { planOptions } from '../../src/game/pcOrder'
import { fulfillPcOption } from '../../src/game/fulfill'
import { repairOutcome, createRepairSession, performRepairLayer, repairQuote } from '../../src/game/phoneRepair'
import { rollEvents } from '../../src/data/events'
import { fixedCostsFor } from '../../src/game/fixedCosts'
import type { DayState } from '../../src/game/dayLoop'

interface DayRow { day: number; orders: number; accepted: number; income: number; cost: number; fixed: number; profit: number; cash: number; rep: number; note: string }

/** 模拟：每个订单挑“性价比方案”，只在可接时接；急单/低价单可能拒单 */
function simulate(days = 10): DayRow[] {
  let s: DayState = createDayState(1, 12000, 50, 1)
  const rows: DayRow[] = []
  for (let day = 1; day <= days; day++) {
    const orders = generateOrders({ day, reputation: s.reputation, totalProfit: s.totalProfit })
    let income = 0, cost = 0, accepted = 0
    for (const order of orders) {
      if (order.kind === 'repair') {
        if (order.repair) {
          const q = repairQuote({ grade: order.repair.grade })
          if (q.suggested > order.budget && order.repair.grade !== 'third') continue
          let sess = createRepairSession({ orderId: order.id, phoneId: order.repair.phoneId, grade: order.repair.grade })
          sess = performRepairLayer(sess, 'back', 0.99)
          sess = performRepairLayer(sess, 'cable', 0.99)
          sess = performRepairLayer(sess, 'screen', 0.99)
          const out = repairOutcome(sess, q.suggested)
          income += out.income + out.tip
          cost += out.cost
          accepted++
        }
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
    const e = rollEvents({ day, reputation: s.reputation, level: 1, cash: s.cash }, day * 977 + 13)
    const fixed = fixedCostsFor(day, 1)
    const next: DayState = settleFixedCosts({
      ...s,
      day,
      stats: { income, cost, tips: 0, profit: income - cost, served: accepted, failed: 0 },
    })
    const cashBeforePay = s.cash + income - cost
    const cashAfter = cashBeforePay - Math.min(cashBeforePay, fixed.total)
    rows.push({ day, orders: orders.length, accepted, income, cost, fixed: fixed.total, profit: income - cost - fixed.total, cash: cashAfter, rep: next.reputation, note: e.map((x) => x.title).join('/') })
    s = { ...next, day: day + 1, cash: cashAfter, phase: 'DayStart', events: [], stats: { income: 0, cost: 0, tips: 0, profit: 0, served: 0, failed: 0 } }
  }
  return rows
}

describe('10 天难度曲线', () => {
  it('输出每天数据', () => {
    const rows = simulate(10)
    console.table(rows.map((r) => ({ 天: r.day, 单量: r.orders, 接单: r.accepted, 营收: r.income, 配件: r.cost, 固定: r.fixed, 日利润: r.profit, 现金: r.cash, 口碑: r.rep })))
    const early = rows.slice(0, 2).reduce((s, r) => s + r.profit, 0)
    const late = rows.slice(6).reduce((s, r) => s + r.profit, 0)
    console.log('前 2 天合计利润', early, '第 7–10 天合计利润', late)
    console.log('第 6 天固定成本', rows[5].fixed, '第 5 天', rows[4].fixed)
  })
})
