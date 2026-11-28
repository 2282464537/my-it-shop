/**
 * 有系统 vs 无系统数值对比（T2，只出数不调参）
 *
 * - baseline：直接调用现有 sim10.simulateManySeeds（无库存/无员工/无回收）
 * - withSystems：固定剧本 B（第 3 天签老何 + 每天开店前按“下一单缺件”采购 + 每周 1 台办公整机翻新出售）
 * 所有采购/库存/员工/回收规则都复用现有 inventory / staff / recycle / fixedCosts 纯函数，不复制规则。
 */
import { type DayState } from './dayLoop'
import { dayReducer } from './dayLoop'
import { createDayState } from './dayLoop'
import { generateOrders } from './orders'
import { planOptions } from './pcOrder'
import { fulfillPcOption } from './fulfill'
import { createRepairSession, performRepairLayer, repairOutcome, repairQuote } from './phoneRepair'
import { rollEvents } from '../data/events'
import { fixedCostsFor, inventoryCost, payFixedCosts } from './fixedCosts'
import { canExpedite, partById, ratePlanAgainstStock, receiveShipments, buildSkuIds } from './inventory'
import { candidateById, dailyPayroll, hireStaff, signingFeeFor } from './staff'
import { buyUsed, canRefurbish, decayValue, listingById, offerPrice, refurbCost, refurbish, resalePrice } from './recycle'
import { simulateManySeeds, type DayRun, type DayStats } from './sim10'

const OPEN_HOUR = 9
const OPEN_MINUTES = 9 * 60

function percentile(values: number[], p: number): number {
  if (!values.length) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const idx = (sorted.length - 1) * p
  const lo = Math.floor(idx)
  const hi = Math.ceil(idx)
  if (lo === hi) return sorted[lo]
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo)
}

const median = (values: number[]) => percentile(values, 0.5)

function aggregate(rows: DayRun[][], days: number): DayStats[] {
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
  return stats
}

/** 固定剧本 B：有系统（库存采购 / 老何 / 每周一台翻新办公机） */
function simulateSystemsSeed(days: number, seedOffset: number): DayRun[] {
  let s: DayState = createDayState(1, 12000, 50, 1)
  const rows: DayRun[] = []
  let recentEventIds: string[] = []

  for (let day = 1; day <= days; day++) {
    const receipts = receiveShipments(s.inventory ?? {}, s.inbound ?? [], day)
    s = { ...s, day, phase: 'DayStart', clock: OPEN_MINUTES, hour: OPEN_HOUR, inventory: receipts.stock, inbound: receipts.inbound, stats: { income: 0, cost: 0, tips: 0, profit: 0, served: 0, failed: 0 } }

    // 第 3 天签老何（日薪 300 / 签约费 450）；钱不够就跳过
    if (day === 3 && !(s.staff ?? []).length) {
      const candidate = candidateById('tech-laohe')
      if (candidate && s.cash >= signingFeeFor(candidate)) {
        s = { ...s, cash: s.cash - signingFeeFor(candidate), staff: hireStaff(s.staff ?? [], candidate.id, day) }
      }
    }

    // 每周收 1 台办公整机（成色 60），钱不够就跳过
    if ((day - 1) % 7 === 0) {
      const base = listingById('used-pc-office')
      if (base) {
        const listing = { ...base, condition: 60 }
        const price = offerPrice(listing)
        if (s.cash >= price) {
          s = { ...s, cash: s.cash - price, recycleStock: [...(s.recycleStock ?? []), buyUsed(listing, day, (s.recycleStock ?? []).length)] }
        }
      }
    }

    // 买回来的第二天翻新（钱够才做）
    for (const unit of [...(s.recycleStock ?? [])]) {
      if (canRefurbish(unit) && day > unit.boughtDay && s.cash >= refurbCost(unit)) {
        const cost = refurbCost(unit)
        s = { ...s, cash: s.cash - cost, recycleStock: (s.recycleStock ?? []).map((u) => (u.id === unit.id ? refurbish(u) : u)) }
      }
    }

    // 翻新后第 5 天卖出（第 1 天收的机器第 6 天卖）
    for (const unit of [...(s.recycleStock ?? [])]) {
      if (unit.refurbished && day >= unit.boughtDay + 5) {
        const price = resalePrice(unit)
        s = { ...s, cash: s.cash + price, totalProfit: (s.totalProfit ?? 0) + price, recycleStock: (s.recycleStock ?? []).filter((u) => u.id !== unit.id) }
      }
    }

    const orders = generateOrders({ day, reputation: s.reputation, totalProfit: s.totalProfit, seed: day * 7919 + 17 + seedOffset })
      .map((o) => ({ o, est: estimateOrderValue(o) }))
      .sort((a, b) => b.est - a.est)
      .map((x) => x.o)

    // 开店前：看“下一单缺件”，有替代就不买，否则加急买 1 件
    const probe = orders.find((o) => o.kind !== 'repair')
    if (probe) {
      const option = planOptions(probe).find((o) => o.style === 'value')
      if (option) {
        const rate = ratePlanAgainstStock({ build: option.build, stock: s.inventory ?? {}, day, deadlineDays: probe.deadlineDays })
        if (!rate.check.ok) {
          const missing = rate.check.missing.find((m) => !rate.substitutes.some((sub) => sub.skuId === m.skuId))
          if (missing) {
            const part = partById(missing.skuId)
            const expedite = part ? canExpedite(part.category) : false
            s = dayReducer(s, { type: 'BUY_SKU', skuId: missing.skuId, units: 1, expedite })
          }
        }
      }
    }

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
      const rate = ratePlanAgainstStock({ build: value.build, stock: s.inventory ?? {}, day, deadlineDays: order.deadlineDays })
      if (rate.verdict === 'blocked') continue
      const skus = buildSkuIds(value.build)
      let credit = 0
      let units = 0
      const stock = { ...(s.inventory ?? {}) }
      for (const skuId of skus) {
        if ((stock[skuId] ?? 0) > 0) {
          credit += partById(skuId)?.price ?? 0
          stock[skuId] = (stock[skuId] ?? 0) - 1
          units++
        }
      }
      const res = fulfillPcOption({ option: value, quote: value.pricing.quote, roll: 0.5 })
      const netCost = Math.max(0, res.cost - credit)
      s = { ...s, inventory: stock, stockUnits: Math.max(0, (s.stockUnits ?? 0) - units), cash: s.cash + res.income + res.tip - netCost, totalProfit: (s.totalProfit ?? 0) + res.income + res.tip - netCost }
      income += res.income + res.tip
      cost += netCost
      accepted++
    }

    const fixed = fixedCostsFor(day, 1).total + inventoryCost(s.stockUnits ?? 0) + dailyPayroll(s.staff ?? [])
    const paid = payFixedCosts(s.cash, fixed)
    s = { ...s, cash: paid.cash, arrears: paid.arrears, reputation: Math.max(0, Math.min(100, s.reputation + paid.reputationDelta)) }
    const events = rollEvents({ day, reputation: s.reputation, level: 1, cash: s.cash }, day * 977 + 13 + seedOffset, recentEventIds)
    recentEventIds = Array.from(new Set([...recentEventIds, ...events.map((e) => e.id)])).slice(-14)
    rows.push({ day, orders: orders.length, accepted, income, cost, fixed, profit: income - cost - fixed, cash: s.cash, rep: s.reputation, events: events.map((x) => x.title).join('/') })

    s = { ...s, day: day + 1, phase: 'DayStart', clock: OPEN_MINUTES, hour: OPEN_HOUR, recycleStock: decayValue(s.recycleStock ?? [], 1), stats: { income: 0, cost: 0, tips: 0, profit: 0, served: 0, failed: 0 } }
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

export interface SimSystemsResult {
  baseline: DayStats[]
  withSystems: DayStats[]
  /** 20 种子中位累计利润（10 天） */
  totalProfit: { baseline: number; withSystems: number; diffPct: number }
}

/** 主接口：返回两套逐日统计 + 20 种子中位累计利润 */
export function simulateWithSystems(seeds = 20, days = 10): SimSystemsResult {
  const base = simulateManySeeds(seeds, days)
  const sysRows: DayRun[][] = []
  for (let i = 0; i < seeds; i++) sysRows.push(simulateSystemsSeed(days, i * 733))
  const baseline = base.stats
  const withSystems = aggregate(sysRows, days)

  const baseTotals = base.rows.map((rs) => rs.reduce((sum, r) => sum + r.profit, 0))
  const sysTotals = sysRows.map((rs) => rs.reduce((sum, r) => sum + r.profit, 0))
  const a = median(baseTotals)
  const b = median(sysTotals)
  return {
    baseline,
    withSystems,
    totalProfit: { baseline: a, withSystems: b, diffPct: a !== 0 ? ((b - a) / Math.abs(a)) * 100 : 0 },
  }
}
