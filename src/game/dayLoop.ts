import type { Customer, Order } from '../game/orders'
import type { EventEffects, ShopEvent } from '../data/events'
import { addFlop, makeFlop, type FlopKind, type FlopRecord } from './flops'
import type { ScreenGrade } from './phoneRepair'
import { fixedCostsFor, inventoryCost, payFixedCosts } from './fixedCosts'
import { addShipment, canExpedite, createStartingStock, leadTimeDays, partById, purchaseCreditLimit, outstandingPurchase, purchaseUnitPrice, receiveShipments, type InboundShipment, type StockMap } from './inventory'
import { assemblyMinutes, dailyPayroll, fireStaff, hireStaff, repairMinutes, severanceFor, signingFeeFor, candidateById, FRONTDESK_CLEAN_DAY_REP, type Staff } from './staff'
import { buyUsed, canRefurbish, decayValue, disassembleUnit, disassemblySeed, listingById, offerPrice, type RecycledPart, type RecycledUnit } from './recycle'
import { HIDDEN_FAULT_LABELS, INSPECTION_FEE, INSPECTION_MINUTES, acceptTradeInOffer, applyRefurbish, blindBoxesForDay, canBuyBlindBox, inspectSeller, openBlindBox, realizedSalePrice, refurbQuote, tradeInSellersForDay, type BlindBoxListing, type TradeInSeller } from './tradeIn'
import { milestoneForDay, milestoneProgress, rewardFor, stageReviewFor } from './story'
import { makeListing, retailBuyersForDay, type FleaState, type RetailBuyer } from './fleamarket'
import { ACCEPT_MINUTES, applyOverdue, createCommission, createUrgentCommission, finishCommission, settleUrgentMisses, startCommission, type Commission } from './commission'

/** 日循环阶段（老爹汉堡店式连续经营，同一店铺连续多天） */
export type DayPhase =
  | 'DayStart'
  | 'RandomEvent'
  | 'CustomerQueue'
  | 'OrderQuote'
  | 'Workbench'
  | 'Delivery'
  | 'OrderSettlement'
  | 'DayEndReport'
  | 'ShopPhase'
  | 'NextDay'

export const PHASE_ORDER: DayPhase[] = [
  'DayStart', 'RandomEvent', 'CustomerQueue', 'OrderQuote', 'Workbench',
  'Delivery', 'OrderSettlement', 'DayEndReport', 'ShopPhase', 'NextDay',
]

export const OPEN_HOUR = 9
export const CLOSE_HOUR = 21
/** 分钟制营业时间：09:00 = 540，21:00 = 1260 */
export const OPEN_MINUTES = OPEN_HOUR * 60
export const CLOSE_MINUTES = CLOSE_HOUR * 60

export interface DayStats {
  income: number
  cost: number
  tips: number
  profit: number
  served: number
  failed: number
}

export interface DayState {
  day: number
  phase: DayPhase
  hour: number
  /** 自 00:00 起的分钟数，09:00–21:00 营业 */
  clock: number
  cash: number
  reputation: number
  level: number
  queue: Customer[]
  /** 与 queue 一一对应的真实订单（结算后同步移除，避免错位） */
  queueOrders: Order[]
  current?: { customer: Customer; order: Order }
  events: ShopEvent[]
  resolvedEvents: string[]
  /** 最近两天的事件 id，避免连续重复（跨天保留） */
  recentEventIds: string[]
  priceModifier: number
  tipBonus: number
  stock: number
  purchases: string[]
  history: { id: string; customer: string; amount: number; status: 'paid' | 'failed' }[]
  /** 翻车收藏（随日存档持久化） */
  flops: FlopRecord[]
  /** 已读知识卡 id（知识本，随日存档持久化） */
  readCards: string[]
  /** 累计利润（解锁工作站单用） */
  totalProfit: number
  /** 欠缴的固定成本（现金不足时欠一天；含采购欠款，总和） */
  arrears: number
  /** arrears 里的采购欠款部分（到货付不出） */
  purchaseArrears: number
  /** 最近一次到货应付 / 现金不足部分（开门卡片与日报展示） */
  lastArrivalDue: number
  lastArrivalShortfall: number
  /** 连续低于 40 的口碑天数 */
  lowRepStreak: number
  /** 最近一次 30 天结局（设置页回看） */
  lastEnding?: { tier: 'survive' | 'known' | 'peak'; title: string; brief: string; day: number }
  /** 今日固定成本明细（日报展示） */
  lastCosts?: { rent: number; utilities: number; depreciation: number; inventory: number; payroll: number; total: number; arrears: number; purchaseArrears: number; rentArrears: number; note: string }
  /** 已到货库存件数（在途不计占用，到货日才计入） */
  stockUnits: number
  /** SKU 级库存：skuId → 件数（开局自带一批常用件） */
  inventory: StockMap
  /** 在途补货：到 arriveDay 自动入库 */
  inbound: InboundShipment[]
  /** 已雇员工（工资每天打烊结算） */
  staff: Staff[]
  /** 二手回收货架（每天贬值） */
  recycleStock: RecycledUnit[]
  /** 今日来卖二手的顾客（验机状态随日存档） */
  tradeInSellers: TradeInSeller[]
  /** 今日回收市场的盲盒机（只标型号/外观） */
  blindBoxes: BlindBoxListing[]
  /** 拆件货架（拆下来的配件，卖掉才变现） */
  recycleParts: RecycledPart[]
  /** 最近一次拆件 / 卖配件的反馈 */
  recycleNotice?: string
  /** 最近一次来卖二手的反馈（验机结果 / 卖家走人 / 成交） */
  tradeInNotice?: string
  /** 闲鱼：上架 / 买家状态 / 小法庭经验（随日存档） */
  flea: FleaState
  /** 今日店内买货顾客（与维修队列分开） */
  retailBuyers: RetailBuyer[]
  /** 委托单：接单 ≠ 做完，按承诺取件日压在手（便签纸展示） */
  commissions: Commission[]
  /** 已经领过的主线节点奖励（避免重复发） */
  milestoneClaims: string[]
  /** 今天打烊时达成的节点（日报展示） */
  milestoneHit?: { id: string; title: string; cash: number; reputation: number }
  stats: DayStats
}

export type DayAction =
  | { type: 'START_DAY'; day?: number }
  | { type: 'RESOLVE_EVENT'; choiceId: string }
  | { type: 'PICK_CUSTOMER'; customerId: string; order?: Order }
  | { type: 'ACCEPT_ORDER'; quote: number; grade?: ScreenGrade }
  | { type: 'REJECT_ORDER' }
  | { type: 'FINISH_BUILD' }
  | { type: 'DELIVER'; success: boolean; income: number; cost: number; tip: number; flopKind?: FlopKind; flopReason?: string; repDelta?: number; buildSkus?: string[] }
  | { type: 'BUY_STOCK'; units: number; unitCost: number }
  | { type: 'BUY_SKU'; skuId: string; units: number; expedite?: boolean }
  | { type: 'HIRE'; candidateId: string }
  | { type: 'FIRE'; staffId: string }
  | { type: 'INSPECT_TRADE_IN'; sellerId: string }
  | { type: 'OFFER_TRADE_IN'; sellerId: string; offer: number }
  | { type: 'BUY_BLIND_BOX'; boxId: string }
  | { type: 'DISASSEMBLE'; unitId: string; toolTier?: number }
  | { type: 'SELL_PART'; partId: string }
  | { type: 'BUY_USED'; listingId: string }
  | { type: 'REFURBISH'; unitId: string }
  | { type: 'SELL_USED'; unitId: string }
  | { type: 'SETTLE_DONE' }
  | { type: 'CLOSE_SHOP' }
  | { type: 'START_SHOPPING' }
  | { type: 'END_SHOPPING' }
  | { type: 'NEXT_DAY' }
  | { type: 'ACK_ENDING' }
  | { type: 'START_COMMISSION'; id: string }
  | { type: 'BUY'; id: string; cost: number }
  | { type: 'SET_FLEA'; flea: FleaState }
  | { type: 'FLEA_LIST'; unitId: string; askPrice: number }
  | { type: 'FLEA_PHOTO'; listingId: string }
  | { type: 'FLEA_SOLD'; listingId: string; income: number }
  | { type: 'RETAIL_SOLD'; buyerId: string; unitId: string; price: number }

const emptyStats: DayStats = { income: 0, cost: 0, tips: 0, profit: 0, served: 0, failed: 0 }

/** 防软锁不变量：queue 与 queueOrders 必须一一对应（供测试/调试断言） */
export function queueInvariantHolds(state: DayState): boolean {
  const orders = state.queueOrders ?? []
  return state.queue.length === orders.length && state.queue.every((c, i) => orders[i]?.customer.id === c.id)
}

export function createDayState(day = 1, cash = 12000, reputation = 50, level = 1): DayState {
  return {
    day, phase: 'DayStart', hour: OPEN_HOUR, clock: OPEN_MINUTES, cash, reputation, level,
    queue: [], queueOrders: [], events: [], resolvedEvents: [], recentEventIds: [], priceModifier: 0, tipBonus: 0, stock: 0, purchases: [], history: [], flops: [], readCards: [],
    totalProfit: 0, arrears: 0, purchaseArrears: 0, lastArrivalDue: 0, lastArrivalShortfall: 0, lowRepStreak: 0, stockUnits: 0,
    inventory: createStartingStock(), inbound: [], staff: [], recycleStock: [], tradeInSellers: tradeInSellersForDay(day), blindBoxes: blindBoxesForDay(day), recycleParts: [], flea: { listings: [], courtExp: 0 }, retailBuyers: retailBuyersForDay(day), commissions: [], milestoneClaims: [],
    stats: { ...emptyStats },
  }
}

/** 阶段之间是否可以直接切换（用于守卫与测试） */
export function nextPhase(phase: DayPhase): DayPhase {
  const i = PHASE_ORDER.indexOf(phase)
  return PHASE_ORDER[Math.min(i + 1, PHASE_ORDER.length - 1)]
}

function withUrgentCommission(s: DayState): DayState {
  const commission = createUrgentCommission(s.day)
  if ((s.commissions ?? []).some((c) => c.id === commission.id)) return s
  return { ...s, commissions: [...(s.commissions ?? []), commission] }
}

function applyEffects(s: DayState, effects: EventEffects): DayState {
  return {
    ...s,
    cash: s.cash + (effects.cash ?? 0),
    reputation: Math.max(0, Math.min(100, s.reputation + (effects.reputation ?? 0))),
    priceModifier: s.priceModifier + (effects.priceModifier ?? 0),
    tipBonus: s.tipBonus + (effects.tipBonus ?? 0),
    stock: s.stock + (effects.stock ?? 0),
    // 事件收进来的旧机器直接上回收货架（不带采购款，现金已由 effects.cash 扣）
    recycleStock: effects.usedListing && listingById(effects.usedListing)
      ? [...(s.recycleStock ?? []), buyUsed(listingById(effects.usedListing)!, s.day, (s.recycleStock ?? []).length)]
      : (s.recycleStock ?? []),
    hour: Math.max(OPEN_HOUR, s.hour + (effects.hours ?? 0)),
    clock: Math.min(CLOSE_MINUTES, Math.max(OPEN_MINUTES, s.clock + (effects.hours ?? 0) * 60)),
  }
}

/**
 * 打烊结算固定成本：房租/水电/工具折旧 + 库存占用 + 昨日欠款。
 * 现金不足则欠一天（记 arrears，口碑 -1），次日开盘提示。
 */
export function settleFixedCosts(state: DayState): DayState {
  const costs = fixedCostsFor(state.day, state.level)
  const inv = inventoryCost(state.stockUnits ?? 0)
  const payroll = dailyPayroll(state.staff ?? [])
  const due = costs.total + inv + payroll + (state.arrears ?? 0)
  const result = payFixedCosts(state.cash, due)
  const reputation = Math.max(0, Math.min(100, state.reputation + result.reputationDelta))
  const lowRepStreak = reputation < 40 ? (state.lowRepStreak ?? 0) + 1 : 0
  const priorArrears = state.arrears ?? 0
  const paidArrears = Math.max(0, priorArrears - result.arrears)
  const priorPurchaseArrears = state.purchaseArrears ?? 0
  const purchaseArrears = Math.max(0, priorPurchaseArrears - paidArrears)
  return {
    ...state,
    cash: result.cash,
    arrears: result.arrears,
    purchaseArrears,
    reputation,
    lowRepStreak,
    lastCosts: {
      rent: costs.rent,
      utilities: costs.utilities,
      depreciation: costs.depreciation,
      inventory: inv,
      payroll,
      total: due,
      arrears: priorArrears,
      purchaseArrears: priorPurchaseArrears,
      rentArrears: Math.max(0, priorArrears - priorPurchaseArrears),
      note: result.note,
    },
  }
}

/**
 * 日循环 reducer：纯函数，不读写 DOM/存储。
 * 队列为空（或到打烊时间）时从 CustomerQueue 进入 DayEndReport。
 */
export function dayReducer(state: DayState, action: DayAction): DayState {
  switch (action.type) {
    case 'START_DAY': {
      const day = action.day ?? state.day
      const arrivals = receiveShipments(state.inventory ?? {}, state.inbound ?? [], day)
      // 到货付款：现金够就付，不够记采购欠款并口碑 −1；开门卡片/日报会显示应付明细
      const cashAfter = Math.max(0, state.cash - arrivals.due)
      const dueArrears = Math.max(0, arrivals.due - state.cash)
      const purchaseArrears = (state.purchaseArrears ?? 0) + dueArrears
      const reputation = dueArrears > 0 ? Math.max(0, state.reputation - 1) : state.reputation
      return { ...state, day, inventory: arrivals.stock, inbound: arrivals.inbound, stockUnits: (state.stockUnits ?? 0) + arrivals.units, cash: cashAfter, arrears: (state.arrears ?? 0) + dueArrears, purchaseArrears, lastArrivalDue: arrivals.due, lastArrivalShortfall: dueArrears, reputation, phase: 'RandomEvent', hour: OPEN_HOUR, clock: OPEN_MINUTES, queue: [], queueOrders: [], events: [], resolvedEvents: [], priceModifier: 0, tipBonus: 0, tradeInSellers: tradeInSellersForDay(day), blindBoxes: blindBoxesForDay(day), recycleParts: [], recycleNotice: undefined, tradeInNotice: undefined, stats: { ...emptyStats } }
    }
    case 'RESOLVE_EVENT': {
      const event = state.events.find((e) => !state.resolvedEvents.includes(e.id))
      const choice = event?.choices.find((c) => c.id === action.choiceId)
      if (!event || !choice) return state
      const applied = applyEffects(state, choice.effects)
      const next = choice.effects.urgentCommission ? withUrgentCommission(applied) : applied
      const resolved = [...state.resolvedEvents, event.id]
      const done = next.events.every((e) => resolved.includes(e.id))
      return { ...next, resolvedEvents: resolved, phase: done ? 'CustomerQueue' : 'RandomEvent', hour: next.hour + 1, clock: Math.min(CLOSE_MINUTES, next.clock + 60) }
    }
    case 'PICK_CUSTOMER': {
      const customer = state.queue.find((c) => c.id === action.customerId)
      if (!customer) return state
      return { ...state, current: { customer, order: action.order as Order }, phase: 'OrderQuote' }
    }
    case 'ACCEPT_ORDER': {
      if (!state.current) return state
      if (state.clock >= CLOSE_MINUTES) return state
      const order: Order = { ...(state.current.order as Order), quotedPrice: action.quote }
      if (order.repair && action.grade) order.repair = { ...order.repair, grade: action.grade }
      // 委托制：接单只是收下（登记 15 分钟），不立刻开工。单子压进便签，按承诺取件日来取。
      const customer = state.current.customer
      const commission = createCommission(order, customer, state.day)
      const queue = state.queue.filter((c) => c.id !== customer.id)
      const queueOrders = (state.queueOrders ?? []).filter((o) => o.customer.id !== customer.id)
      const clock = Math.min(CLOSE_MINUTES, state.clock + ACCEPT_MINUTES)
      return { ...state, queue, queueOrders, current: undefined, clock, hour: Math.min(CLOSE_HOUR, Math.floor(clock / 60)), commissions: [...(state.commissions ?? []), commission], phase: 'CustomerQueue' }
    }
    case 'START_COMMISSION': {
      const commission = (state.commissions ?? []).find((c) => c.id === action.id && c.status === 'queued')
      if (!commission) return state
      if (state.clock >= CLOSE_MINUTES) return state
      if ((state.commissions ?? []).some((c) => c.status === 'working')) return state
      const minutes = commission.order.kind === 'repair' ? repairMinutes(state.staff ?? []) : assemblyMinutes(state.staff ?? [])
      const clock = Math.min(CLOSE_MINUTES, state.clock + minutes)
      return { ...state, clock, hour: Math.min(CLOSE_HOUR, Math.floor(clock / 60)), current: { customer: commission.customer, order: commission.order }, commissions: startCommission(state.commissions ?? [], action.id), phase: 'Workbench' }
    }
    case 'REJECT_ORDER': {
      // 拒单必须把顾客从队列与订单里一起移除，否则同一单会被无限接待（软锁）。
      // 成本：白耗 30 分钟；队列空或已到打烊时间则直接进日报，保证任何情况下都能走完一天。
      const rejected = state.current?.customer.id
      const queue = rejected ? state.queue.filter((c) => c.id !== rejected) : state.queue
      const queueOrders = rejected
        ? (state.queueOrders ?? []).filter((o) => o.customer.id !== rejected)
        : (state.queueOrders ?? [])
      const clock = Math.min(CLOSE_MINUTES, state.clock + 30)
      const phase = queue.length > 0 && clock < CLOSE_MINUTES ? 'CustomerQueue' : 'DayEndReport'
      return {
        ...state,
        queue,
        queueOrders,
        current: undefined,
        clock,
        hour: Math.min(CLOSE_HOUR, Math.floor(clock / 60)),
        // 在修时放弃 → 退回排队（不销毁委托）
        commissions: (state.commissions ?? []).map((c) => (c.status === 'working' ? { ...c, status: 'queued' as const } : c)),
        phase,
      }
    }
    case 'FINISH_BUILD':
      return state.phase === 'Workbench' ? { ...state, phase: 'Delivery' } : state
    case 'DELIVER': {
      // 从库存出件：扣库存，并把已付过的采购款从这次现金支出里冲掉（配件不重复计成本）
      const inventory = { ...(state.inventory ?? {}) }
      let stockUnits = state.stockUnits ?? 0
      let partsCredit = 0
      for (const skuId of action.buildSkus ?? []) {
        if ((inventory[skuId] ?? 0) > 0) {
          inventory[skuId] = (inventory[skuId] ?? 0) - 1
          stockUnits = Math.max(0, stockUnits - 1)
          partsCredit += partById(skuId)?.price ?? 0
        }
      }
      const netCost = Math.max(0, action.cost - partsCredit)
      const stats: DayStats = {
        income: state.stats.income + action.income,
        cost: state.stats.cost + netCost,
        tips: state.stats.tips + action.tip,
        profit: state.stats.profit + (action.income + action.tip - netCost),
        served: state.stats.served + (action.success ? 1 : 0),
        failed: state.stats.failed + (action.success ? 0 : 1),
      }
      const repDelta = action.repDelta ?? (action.success ? 2 : -4)
      const reputation = Math.max(0, Math.min(100, state.reputation + repDelta))
      const entry = { id: 'h' + state.history.length, customer: state.current?.customer.name ?? '顾客', amount: action.income, status: (action.success ? 'paid' : 'failed') as 'paid' | 'failed' }
      const flops = action.success
        ? state.flops ?? []
        : addFlop(state.flops ?? [], makeFlop({
            day: state.day,
            customer: state.current?.customer.name ?? '顾客',
            kind: action.flopKind ?? 'pc',
            reason: action.flopReason ?? '交付失败',
            loss: Math.max(0, action.cost - action.income),
          }))
      return {
        ...state, stats, reputation, flops, inventory, stockUnits,
        totalProfit: (state.totalProfit ?? 0) + (action.income + action.tip - netCost),
        cash: state.cash + action.income + action.tip - netCost,
        phase: 'OrderSettlement',
        commissions: finishCommission(state.commissions ?? [], state.current?.order.id),
        history: [entry, ...state.history].slice(0, 10),
      }
    }
    case 'SETTLE_DONE': {
      if (state.phase !== 'OrderSettlement') return state
      const served = state.current?.customer.id
      const wasRepair = state.current?.order?.kind === 'repair'
      const queue = state.queue.filter((c) => c.id !== served)
      const queueOrders = (state.queueOrders ?? []).filter((o) => o.customer.id !== served)
      const next = queue.length > 0 && state.clock < CLOSE_MINUTES ? 'CustomerQueue' : 'DayEndReport'
      const minutes = wasRepair ? repairMinutes(state.staff ?? []) : assemblyMinutes(state.staff ?? [])
      const clock = Math.min(CLOSE_MINUTES, state.clock + minutes)
      return { ...state, queue, queueOrders, current: undefined, hour: Math.min(CLOSE_HOUR, Math.floor(clock / 60)), clock, phase: next }
    }
    case 'BUY': {
      if (state.cash < action.cost) return state
      return { ...state, cash: state.cash - action.cost, purchases: [...state.purchases, action.id] }
    }
    case 'BUY_STOCK': {
      const total = action.units * action.unitCost
      if (action.units <= 0 || state.cash < total) return state
      return { ...state, cash: state.cash - total, stockUnits: (state.stockUnits ?? 0) + action.units }
    }
    case 'BUY_SKU': {
      const part = partById(action.skuId)
      if (!part || action.units <= 0) return state
      const expedited = !!action.expedite && canExpedite(part.category)
      const total = purchaseUnitPrice(part, expedited) * action.units
      // 赊账额度：未付款在途 + 本单 ≤ 现金×60% + ¥2000
      if (outstandingPurchase(state.inbound ?? [], state.purchaseArrears ?? 0) + total > purchaseCreditLimit(state.cash)) return state
      const arriveDay = state.day + leadTimeDays(part.category, expedited)
      return {
        ...state,
        // 账期：下单不付现金，到货日再扣（见 START_DAY / NEXT_DAY）；在途不计库存占用
        inbound: addShipment(state.inbound ?? [], { skuId: action.skuId, units: action.units, arriveDay, expedited, dueAmount: total }),
      }
    }
    case 'CLOSE_SHOP': {
      // 前台在没翻车的日子多留一份好口碑（有翻车就不加，逼玩家守住质量）
      const hasFrontdesk = (state.staff ?? []).some((m) => m.role === 'frontdesk')
      const reputation = hasFrontdesk && state.stats.failed === 0
        ? Math.min(100, state.reputation + FRONTDESK_CLEAN_DAY_REP)
        : state.reputation
      const settled = settleFixedCosts({ ...state, phase: 'DayEndReport', reputation })
      // 主线节点：达标才发奖，错过不惩罚、不重复发
      const milestone = milestoneForDay(settled.day)
      if (!milestone || (settled.milestoneClaims ?? []).includes(milestone.id)) return settled
      if (!milestoneProgress(milestone, settled).done) return settled
      const reward = rewardFor(milestone)
      return {
        ...settled,
        cash: settled.cash + reward.cash,
        reputation: Math.min(100, settled.reputation + reward.reputation),
        milestoneClaims: [...(settled.milestoneClaims ?? []), milestone.id],
        milestoneHit: { id: milestone.id, title: milestone.title, cash: reward.cash, reputation: reward.reputation },
      }
    }
    case 'ACK_ENDING': {
      const review = stageReviewFor(state)
      if (!review) return state
      return { ...state, lastEnding: { ...review, day: state.day } }
    }
    case 'SET_FLEA':
      return { ...state, flea: action.flea }
    case 'FLEA_LIST': {
      const unit = (state.recycleStock ?? []).find((u) => u.id === action.unitId)
      if (!unit) return state
      if ((state.flea?.listings ?? []).some((l) => l.machineId === unit.id && l.status === 'active')) return state
      return { ...state, flea: { ...state.flea, listings: [...(state.flea?.listings ?? []), makeListing(unit, action.askPrice, state.day)] } }
    }
    case 'FLEA_PHOTO': {
      const listing = (state.flea?.listings ?? []).find((l) => l.id === action.listingId)
      if (!listing || listing.photo || listing.status !== 'active' || state.cash < 20) return state
      return {
        ...state,
        cash: state.cash - 20,
        flea: { ...state.flea, listings: state.flea.listings.map((l) => (l.id === listing.id ? { ...l, photo: true } : l)) },
      }
    }
    case 'FLEA_SOLD': {
      const listing = (state.flea?.listings ?? []).find((l) => l.id === action.listingId)
      if (!listing || listing.status !== 'active') return state
      const unit = (state.recycleStock ?? []).find((u) => u.id === listing.machineId)
      return {
        ...state,
        cash: state.cash + action.income,
        totalProfit: (state.totalProfit ?? 0) + action.income,
        recycleStock: (state.recycleStock ?? []).filter((u) => u.id !== listing.machineId),
        flea: { ...state.flea, listings: state.flea.listings.map((l) => (l.id === listing.id ? { ...l, status: 'sold', soldDay: state.day, soldPrice: action.income } : l)) },
      }
    }
    case 'RETAIL_SOLD': {
      const buyer = (state.retailBuyers ?? []).find((b) => b.id === action.buyerId)
      const unit = (state.recycleStock ?? []).find((u) => u.id === action.unitId)
      if (!buyer || !unit) return state
      return {
        ...state,
        cash: state.cash + action.price,
        totalProfit: (state.totalProfit ?? 0) + action.price,
        recycleStock: state.recycleStock.filter((u) => u.id !== action.unitId),
        retailBuyers: state.retailBuyers.filter((b) => b.id !== action.buyerId),
      }
    }
    case 'START_SHOPPING':
      return state.phase === 'DayEndReport' ? { ...state, phase: 'ShopPhase' } : state
    case 'END_SHOPPING':
      return { ...state, phase: 'NextDay' }
    case 'HIRE': {
      const candidate = candidateById(action.candidateId)
      if (!candidate) return state
      if ((state.staff ?? []).some((m) => m.id === candidate.id)) return state
      const fee = signingFeeFor(candidate)
      if (state.cash < fee) return state
      return { ...state, cash: state.cash - fee, staff: hireStaff(state.staff ?? [], candidate.id, state.day) }
    }
    case 'FIRE': {
      const member = (state.staff ?? []).find((m) => m.id === action.staffId)
      if (!member) return state
      const fee = severanceFor(member)
      if (state.cash < fee) return state
      return { ...state, cash: state.cash - fee, staff: fireStaff(state.staff ?? [], member.id) }
    }
    case 'INSPECT_TRADE_IN': {
      const seller = (state.tradeInSellers ?? []).find((s) => s.id === action.sellerId)
      if (!seller || seller.inspected || state.cash < INSPECTION_FEE) return state
      const inspected = inspectSeller(seller)
      const clock = Math.min(CLOSE_MINUTES, state.clock + INSPECTION_MINUTES)
      const faultText = inspected.faultKnown ? HIDDEN_FAULT_LABELS[inspected.hiddenFault] : '未检出异常（仍有暗病风险）'
      return {
        ...state,
        cash: state.cash - INSPECTION_FEE,
        clock,
        hour: Math.min(CLOSE_HOUR, Math.floor(clock / 60)),
        tradeInSellers: (state.tradeInSellers ?? []).map((s) => (s.id === seller.id ? inspected : s)),
        tradeInNotice: '验机完成：' + inspected.name + ' · ' + faultText,
      }
    }
    case 'OFFER_TRADE_IN': {
      const seller = (state.tradeInSellers ?? []).find((s) => s.id === action.sellerId)
      if (!seller) return state
      if (action.offer < seller.sellerFloor) {
        return {
          ...state,
          tradeInSellers: (state.tradeInSellers ?? []).filter((s) => s.id !== seller.id),
          tradeInNotice: seller.name + ' 嫌出价低，抱起机器走了。',
        }
      }
      if (state.cash < action.offer) return state
      const stock = state.recycleStock ?? []
      const unit = acceptTradeInOffer(seller, action.offer, state.day, stock.length)
      if (!unit) return state
      return {
        ...state,
        cash: state.cash - action.offer,
        recycleStock: [...stock, unit],
        tradeInSellers: (state.tradeInSellers ?? []).filter((s) => s.id !== seller.id),
        tradeInNotice: '收下 ' + seller.model + '（¥' + action.offer + '）' + (seller.inspected && seller.faultKnown ? '，暗病已记录。' : '，暗病未知。'),
      }
    }
    case 'BUY_BLIND_BOX': {
      const box = (state.blindBoxes ?? []).find((b) => b.id === action.boxId)
      if (!box || !canBuyBlindBox(box, state.cash)) return state
      const stock = state.recycleStock ?? []
      const unit = openBlindBox(box, state.day, stock.length)
      return {
        ...state,
        cash: state.cash - box.price,
        recycleStock: [...stock, unit],
        blindBoxes: (state.blindBoxes ?? []).filter((b) => b.id !== box.id),
        tradeInNotice: '开盲盒：' + box.name + '（¥' + box.price + '）已入库，故障未知。',
      }
    }
    case 'DISASSEMBLE': {
      const unit = (state.recycleStock ?? []).find((u) => u.id === action.unitId)
      if (!unit) return state
      const result = disassembleUnit(unit, disassemblySeed(unit), action.toolTier ?? 0)
      const clock = Math.min(CLOSE_MINUTES, state.clock + result.minutes)
      const notes = ['拆件完成：' + result.parts.length + ' 件']
      if (result.stuckPartName) notes.push(result.stuckPartName + ' 砸手里')
      if (result.damagedPartName) notes.push(result.damagedPartName + ' 拆坏')
      if (result.revealedFault) notes.push('暗病显形：' + HIDDEN_FAULT_LABELS[result.revealedFault])
      return {
        ...state,
        recycleStock: (state.recycleStock ?? []).filter((u) => u.id !== unit.id),
        recycleParts: [...(state.recycleParts ?? []), ...result.parts],
        clock,
        hour: Math.min(CLOSE_HOUR, Math.floor(clock / 60)),
        recycleNotice: notes.join('；') + '。',
      }
    }
    case 'SELL_PART': {
      const part = (state.recycleParts ?? []).find((p) => p.id === action.partId)
      if (!part) return state
      const income = part.unsellable ? part.scrapValue : part.price
      return {
        ...state,
        cash: state.cash + income,
        totalProfit: (state.totalProfit ?? 0) + income,
        recycleParts: (state.recycleParts ?? []).filter((p) => p.id !== part.id),
        recycleNotice: '卖出 ' + part.name + '：¥' + income + (part.unsellable ? '（废品价）' : ''),
      }
    }
    case 'BUY_USED': {
      const listing = listingById(action.listingId)
      if (!listing) return state
      const price = offerPrice(listing)
      if (state.cash < price) return state
      const stock = state.recycleStock ?? []
      return { ...state, cash: state.cash - price, recycleStock: [...stock, buyUsed(listing, state.day, stock.length)] }
    }
    case 'REFURBISH': {
      const unit = (state.recycleStock ?? []).find((u) => u.id === action.unitId)
      if (!unit || !canRefurbish(unit)) return state
      const cost = refurbQuote(unit)
      if (state.cash < cost) return state
      return {
        ...state,
        cash: state.cash - cost,
        recycleStock: (state.recycleStock ?? []).map((u) => (u.id === unit.id ? applyRefurbish(u) : u)),
      }
    }
    case 'SELL_USED': {
      const unit = (state.recycleStock ?? []).find((u) => u.id === action.unitId)
      if (!unit) return state
      const price = realizedSalePrice(unit)
      return {
        ...state,
        cash: state.cash + price,
        totalProfit: (state.totalProfit ?? 0) + price,
        recycleStock: (state.recycleStock ?? []).filter((u) => u.id !== unit.id),
      }
    }
    case 'NEXT_DAY': {
      const arrivals = receiveShipments(state.inventory ?? {}, state.inbound ?? [], state.day + 1)
      const cashAfter = Math.max(0, state.cash - arrivals.due)
      const dueArrears = Math.max(0, arrivals.due - state.cash)
      const purchaseArrears = (state.purchaseArrears ?? 0) + dueArrears
      const baseReputation = dueArrears > 0 ? Math.max(0, state.reputation - 1) : state.reputation
      // 委托超期：承诺取件日已过还没做完 → 扣口碑；拖太久顾客取消（不赔钱，不 Game Over）
      const urgentMisses = settleUrgentMisses(state.commissions ?? [], state.day)
      const overdue = applyOverdue(urgentMisses.list, state.day + 1)
      const reputation = Math.max(0, Math.min(100, baseReputation + urgentMisses.repDelta + overdue.repDelta))
      return {
        ...state,
        inventory: arrivals.stock,
        inbound: arrivals.inbound,
        stockUnits: (state.stockUnits ?? 0) + arrivals.units,
        cash: cashAfter,
        arrears: (state.arrears ?? 0) + dueArrears,
        purchaseArrears,
        lastArrivalDue: arrivals.due,
        lastArrivalShortfall: dueArrears,
        reputation,
        day: state.day + 1,
        phase: 'DayStart',
        hour: OPEN_HOUR,
        clock: OPEN_MINUTES,
        queue: [],
        queueOrders: [],
        current: undefined,
        events: [],
        resolvedEvents: [],
        // 至少保留最近 3 天的事件（每天最多 2 个），池子不够时由 rollEvents 自动放开
        recentEventIds: Array.from(new Set([...(state.recentEventIds ?? []), ...state.events.map((e) => e.id)])).slice(-14),
        priceModifier: 0,
        tipBonus: 0,
        stats: { ...emptyStats },
        recycleStock: decayValue(state.recycleStock ?? [], 1),
        tradeInSellers: tradeInSellersForDay(state.day + 1),
        blindBoxes: blindBoxesForDay(state.day + 1),
        recycleNotice: undefined,
        tradeInNotice: undefined,
        retailBuyers: retailBuyersForDay(state.day + 1),
        commissions: overdue.list,
        milestoneHit: undefined,
        lastCosts: undefined,
      }
    }
    default:
      return state
  }
}