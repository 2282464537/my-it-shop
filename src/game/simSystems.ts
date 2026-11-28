/**
 * 系统收益模拟（T6/T7）：A 无系统 + B1 只员工 / B2 只库存 / B3 只回收 / B4 全买。
 *
 * baseline 直接调用 sim10.simulateManySeeds（A 曲线不许变）。
 * B 场景复用 inventory / staff / recycle / fixedCosts 的既有纯函数，不复制规则、不改规则本身。
 */
import { createDayState, dayReducer, type DayState } from './dayLoop'
import { generateOrders } from './orders'
import { planOptions } from './pcOrder'
import { fulfillPcOption } from './fulfill'
import { createRepairSession, performRepairLayer, repairOutcome, repairQuote } from './phoneRepair'
import { rollEvents } from '../data/events'
import { fixedCostsFor, inventoryCost, payFixedCosts } from './fixedCosts'
import { canExpedite, partById, purchaseUnitPrice, ratePlanAgainstStock, receiveShipments, buildSkuIds } from './inventory'
import { candidateById, dailyPayroll, hireStaff, signingFeeFor, staffExtraOrders } from './staff'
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
      median: { accepted: median(at.map((r) => r.accepted)), income: median(incomes), fixed: median(fixeds), profit: median(profits), cash: median(cashes) },
      p10: { profit: percentile(profits, 0.1), cash: percentile(cashes, 0.1) },
      worst: { profit: Math.min(...profits), cash: Math.min(...cashes) },
      fixedRatio: median(incomes) > 0 ? median(fixeds) / median(incomes) : 0,
    })
  }
  return stats
}

export type ScenarioId = 'A' | 'B1' | 'B2' | 'B3' | 'B4'
export interface ScenarioFlags { staff: boolean; inventory: boolean; recycle: boolean; fastRecycle?: boolean }
export const SCENARIO_FLAGS: Record<ScenarioId, ScenarioFlags> = {
  A: { staff: false, inventory: false, recycle: false },
  B1: { staff: true, inventory: false, recycle: false },
  B2: { staff: false, inventory: true, recycle: false },
  B3: { staff: false, inventory: false, recycle: true, fastRecycle: true },
  B4: { staff: true, inventory: true, recycle: true, fastRecycle: true },
}

export interface ScenarioMetrics {
  /** 10 天累计利润（已含回收净收益） */
  profit: number
  accepted: number
  orders: number
  /** 员工投入：签约费 + 10 天工资 */
  wages: number
  /** 库存投入：采购现金 */
  purchaseSpend: number
  /** 库存占用成本（每日库存费合计） */
  holdingCost: number
  /** 回收投入：收货 + 翻新 */
  recycleBuy: number
  recycleRefurb: number
  /** 回收直接回收：卖出收入 */
  recycleSell: number
  recycleBoughtUnits: number
  recycleSoldUnits: number
}

interface SeedRun { rows: DayRun[]; metrics: ScenarioMetrics }

function simulateScenarioSeed(days: number, seedOffset: number, flags: ScenarioFlags, purchaseMode: 'all' | 'one' = 'all'): SeedRun {
  let s: DayState = createDayState(1, 12000, 50, 1)
  const rows: DayRun[] = []
  let recentEventIds: string[] = []
  const metrics: ScenarioMetrics = { profit: 0, accepted: 0, orders: 0, wages: 0, purchaseSpend: 0, holdingCost: 0, recycleBuy: 0, recycleRefurb: 0, recycleSell: 0, recycleBoughtUnits: 0, recycleSoldUnits: 0 }

  for (let day = 1; day <= days; day++) {
    const receipts = receiveShipments(s.inventory ?? {}, s.inbound ?? [], day)
    const arrivalPaid = Math.max(0, s.cash - receipts.due)
    const arrivalArrears = Math.max(0, receipts.due - s.cash)
    s = { ...s, day, phase: 'DayStart', clock: OPEN_MINUTES, hour: OPEN_HOUR, inventory: receipts.stock, inbound: receipts.inbound, stockUnits: (s.stockUnits ?? 0) + receipts.units, cash: arrivalPaid, arrears: (s.arrears ?? 0) + arrivalArrears, stats: { income: 0, cost: 0, tips: 0, profit: 0, served: 0, failed: 0 } }

    if (flags.staff) {
      // B1 固定剧本：第 3 天签老何（当前机制：只缩工时）
      if (day === 3 && !(s.staff ?? []).length) {
        const candidate = candidateById('tech-laohe')
        if (candidate && s.cash >= signingFeeFor(candidate)) {
          metrics.wages += signingFeeFor(candidate)
          s = { ...s, cash: s.cash - signingFeeFor(candidate), staff: hireStaff(s.staff ?? [], candidate.id, day) }
        }
      }
    }

    if (flags.recycle) {
      const base = listingById('used-pc-office')
      if (base && (day - 1) % 7 === 0) {
        const listing = { ...base, condition: 60 }
        const buyCount = flags.fastRecycle ? 2 : 1
        for (let n = 0; n < buyCount; n++) {
          const price = offerPrice(listing)
          if (s.cash < price) break
          metrics.recycleBuy += price
          metrics.recycleBoughtUnits++
          const unit = buyUsed(listing, day, (s.recycleStock ?? []).length)
          s = { ...s, cash: s.cash - price, recycleStock: [...(s.recycleStock ?? []), unit] }
          if (flags.fastRecycle) {
            // 当天收当天卖：不押货、不翻新，赚周转差价
            const sell = resalePrice(unit)
            metrics.recycleSell += sell
            metrics.recycleSoldUnits++
            s = { ...s, cash: s.cash + sell, totalProfit: (s.totalProfit ?? 0) + sell, recycleStock: (s.recycleStock ?? []).filter((u) => u.id !== unit.id) }
          }
        }
      }
      if (!flags.fastRecycle) {
        for (const unit of [...(s.recycleStock ?? [])]) {
          if (canRefurbish(unit) && day > unit.boughtDay && s.cash >= refurbCost(unit)) {
            const cost = refurbCost(unit)
            metrics.recycleRefurb += cost
            s = { ...s, cash: s.cash - cost, recycleStock: (s.recycleStock ?? []).map((u) => (u.id === unit.id ? refurbish(u) : u)) }
          }
        }
        for (const unit of [...(s.recycleStock ?? [])]) {
          if (unit.refurbished && day >= unit.boughtDay + 5) {
            const price = resalePrice(unit)
            metrics.recycleSell += price
            metrics.recycleSoldUnits++
            s = { ...s, cash: s.cash + price, totalProfit: (s.totalProfit ?? 0) + price, recycleStock: (s.recycleStock ?? []).filter((u) => u.id !== unit.id) }
          }
        }
      }
    }

    const extraOrders = flags.staff ? staffExtraOrders(s.staff ?? []) : 0
    const orders = generateOrders({ day, reputation: s.reputation, totalProfit: s.totalProfit, seed: day * 7919 + 17 + seedOffset, extraOrders })
      .map((o) => ({ o, est: estimateOrderValue(o) }))
      .sort((a, b) => b.est - a.est)
      .map((x) => x.o)
    metrics.orders += orders.length

    // 库存剧本：开店前把当天所有可做 PC 单的缺件补齐（有替代就不买；买得起才买）
    if (flags.inventory) {
      const probeOrders = purchaseMode === 'one' ? orders.slice(0, 1) : orders
      for (const order of probeOrders) {
        if (order.kind === 'repair') continue
        const option = planOptions(order).find((o) => o.style === 'value')
        if (!option) continue
        const rate = ratePlanAgainstStock({ build: option.build, stock: s.inventory ?? {}, day, deadlineDays: order.deadlineDays })
        if (rate.check.ok) continue
        for (const missing of rate.check.missing) {
          if (rate.substitutes.some((sub) => sub.skuId === missing.skuId)) continue
          const part = partById(missing.skuId)
          if (!part) continue
          const expedite = canExpedite(part.category) && missing.category !== 'mem' && missing.category !== 'ssd' ? false : false
          const price = purchaseUnitPrice(missing.skuId, expedite)
          if (s.cash - price < 6000) continue // 留 6000 现金底，避免把当天周转金花光
          const inboundDueBefore = (s.inbound ?? []).reduce((sum, ship) => sum + (ship.dueAmount ?? 0), 0)
          s = dayReducer(s, { type: 'BUY_SKU', skuId: missing.skuId, units: 1, expedite })
          const inboundDueAfter = (s.inbound ?? []).reduce((sum, ship) => sum + (ship.dueAmount ?? 0), 0)
          if (inboundDueAfter > inboundDueBefore) metrics.purchaseSpend += inboundDueAfter - inboundDueBefore
          if (purchaseMode === 'one') break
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
      if (flags.inventory) {
        const rate = ratePlanAgainstStock({ build: value.build, stock: s.inventory ?? {}, day, deadlineDays: order.deadlineDays })
        if (rate.verdict === 'blocked') continue
      }
      let credit = 0
      let units = 0
      const stock = { ...(s.inventory ?? {}) }
      if (flags.inventory) {
        for (const skuId of buildSkuIds(value.build)) {
          if ((stock[skuId] ?? 0) > 0) {
            credit += partById(skuId)?.price ?? 0
            stock[skuId] = (stock[skuId] ?? 0) - 1
            units++
          }
        }
      }
      const res = fulfillPcOption({ option: value, quote: value.pricing.quote, roll: 0.5 })
      const netCost = Math.max(0, res.cost - credit)
      s = { ...s, inventory: flags.inventory ? stock : s.inventory, stockUnits: flags.inventory ? Math.max(0, (s.stockUnits ?? 0) - units) : s.stockUnits, cash: s.cash + res.income + res.tip - netCost, totalProfit: (s.totalProfit ?? 0) + res.income + res.tip - netCost }
      income += res.income + res.tip
      cost += netCost
      accepted++
    }

    const holding = flags.inventory ? inventoryCost(s.stockUnits ?? 0) : 0
    const payroll = dailyPayroll(s.staff ?? [])
    metrics.holdingCost += holding
    metrics.wages += payroll
    const fixed = fixedCostsFor(day, 1).total + holding + payroll
    const paid = payFixedCosts(s.cash, fixed)
    s = { ...s, cash: paid.cash, arrears: paid.arrears, reputation: Math.max(0, Math.min(100, s.reputation + paid.reputationDelta)) }
    const events = rollEvents({ day, reputation: s.reputation, level: 1, cash: s.cash }, day * 977 + 13 + seedOffset, recentEventIds)
    recentEventIds = Array.from(new Set([...recentEventIds, ...events.map((e) => e.id)])).slice(-14)
    rows.push({ day, orders: orders.length, accepted, income, cost, fixed, profit: income - cost - fixed, cash: s.cash, rep: s.reputation, events: events.map((x) => x.title).join('/') })
    metrics.accepted += accepted

    s = { ...s, day: day + 1, phase: 'DayStart', clock: OPEN_MINUTES, hour: OPEN_HOUR, recycleStock: decayValue(s.recycleStock ?? [], 1), stats: { income: 0, cost: 0, tips: 0, profit: 0, served: 0, failed: 0 } }
  }
  metrics.profit = rows.reduce((sum, r) => sum + r.profit, 0) + metrics.recycleSell - metrics.recycleBuy - metrics.recycleRefurb
  return { rows, metrics }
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

export interface ScenarioResult {
  id: ScenarioId
  label: string
  stats: DayStats[]
  median: ScenarioMetrics
}

export interface AllScenariosResult {
  baseline: DayStats[]
  scenarios: Record<ScenarioId, ScenarioResult>
  totalProfit: Record<ScenarioId, number>
}

const LABELS: Record<ScenarioId, string> = { A: 'A 无系统', B1: 'B1 只员工', B2: 'B2 只库存', B3: 'B3 只回收', B4: 'B4 全买' }

function medianMetrics(runs: SeedRun[]): ScenarioMetrics {
  const keys = Object.keys(runs[0].metrics) as Array<keyof ScenarioMetrics>
  const out = {} as ScenarioMetrics
  for (const key of keys) out[key] = median(runs.map((r) => r.metrics[key]))
  return out
}

/** 5 场景主接口 */
export function simulateScenarios(seeds = 20, days = 10): AllScenariosResult {
  const base = simulateManySeeds(seeds, days)
  const scenarios = {} as Record<ScenarioId, ScenarioResult>
  const totalProfit = {} as Record<ScenarioId, number>
  for (const id of ['A', 'B1', 'B2', 'B3', 'B4'] as ScenarioId[]) {
    if (id === 'A') {
      const totals = base.rows.map((rs) => rs.reduce((sum, r) => sum + r.profit, 0))
      const m: ScenarioMetrics = { profit: median(totals), accepted: median(base.stats.map((s) => s.median.accepted)) * days, orders: median(base.stats.map((s) => s.median.accepted)) * days, wages: 0, purchaseSpend: 0, holdingCost: 0, recycleBuy: 0, recycleRefurb: 0, recycleSell: 0, recycleBoughtUnits: 0, recycleSoldUnits: 0 }
      scenarios.A = { id, label: LABELS[id], stats: base.stats, median: m }
      totalProfit.A = median(totals)
      continue
    }
    const runs: SeedRun[] = []
    for (let i = 0; i < seeds; i++) runs.push(simulateScenarioSeed(days, i * 733, SCENARIO_FLAGS[id]))
    const totals = runs.map((r) => r.metrics.profit)
    totalProfit[id] = median(totals)
    scenarios[id] = { id, label: LABELS[id], stats: aggregate(runs.map((r) => r.rows), days), median: medianMetrics(runs) }
  }
  return { baseline: base.stats, scenarios, totalProfit }
}

export interface SimSystemsResult {
  baseline: DayStats[]
  withSystems: DayStats[]
  totalProfit: { baseline: number; withSystems: number; diffPct: number }
}

/** 兼容 T2 的旧接口：withSystems = B4 全买（温和采购口径，保留旧回归用例） */
export function simulateWithSystems(seeds = 20, days = 10): SimSystemsResult {
  const base = simulateManySeeds(seeds, days)
  const runs: SeedRun[] = []
  for (let i = 0; i < seeds; i++) runs.push(simulateScenarioSeed(days, i * 733, SCENARIO_FLAGS.B4, 'one'))
  const a = median(base.rows.map((rs) => rs.reduce((sum, r) => sum + r.profit, 0)))
  const b = median(runs.map((r) => r.metrics.profit))
  return {
    baseline: base.stats,
    withSystems: aggregate(runs.map((r) => r.rows), days),
    totalProfit: { baseline: a, withSystems: b, diffPct: a !== 0 ? ((b - a) / Math.abs(a)) * 100 : 0 },
  }
}
