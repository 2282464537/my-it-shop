import type { Customer, Order } from '../game/orders'
import type { EventEffects, ShopEvent } from '../data/events'
import { addFlop, makeFlop, type FlopKind, type FlopRecord } from './flops'
import type { ScreenGrade } from './phoneRepair'
import { fixedCostsFor, inventoryCost, payFixedCosts } from './fixedCosts'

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
  /** 累计利润（解锁工作站单用） */
  totalProfit: number
  /** 欠缴的固定成本（现金不足时欠一天） */
  arrears: number
  /** 连续低于 40 的口碑天数 */
  lowRepStreak: number
  /** 今日固定成本明细（日报展示） */
  lastCosts?: { rent: number; utilities: number; depreciation: number; inventory: number; total: number; arrears: number; note: string }
  /** 库存件数（买的配件压现金） */
  stockUnits: number
  stats: DayStats
}

export type DayAction =
  | { type: 'START_DAY'; day?: number }
  | { type: 'RESOLVE_EVENT'; choiceId: string }
  | { type: 'PICK_CUSTOMER'; customerId: string; order?: Order }
  | { type: 'ACCEPT_ORDER'; quote: number; grade?: ScreenGrade }
  | { type: 'REJECT_ORDER' }
  | { type: 'FINISH_BUILD' }
  | { type: 'DELIVER'; success: boolean; income: number; cost: number; tip: number; flopKind?: FlopKind; flopReason?: string; repDelta?: number }
  | { type: 'BUY_STOCK'; units: number; unitCost: number }
  | { type: 'SETTLE_DONE' }
  | { type: 'CLOSE_SHOP' }
  | { type: 'START_SHOPPING' }
  | { type: 'END_SHOPPING' }
  | { type: 'NEXT_DAY' }
  | { type: 'BUY'; id: string; cost: number }

const emptyStats: DayStats = { income: 0, cost: 0, tips: 0, profit: 0, served: 0, failed: 0 }

export function createDayState(day = 1, cash = 12000, reputation = 50, level = 1): DayState {
  return {
    day, phase: 'DayStart', hour: OPEN_HOUR, clock: OPEN_MINUTES, cash, reputation, level,
    queue: [], queueOrders: [], events: [], resolvedEvents: [], recentEventIds: [], priceModifier: 0, tipBonus: 0, stock: 0, purchases: [], history: [], flops: [],
    totalProfit: 0, arrears: 0, lowRepStreak: 0, stockUnits: 0,
    stats: { ...emptyStats },
  }
}

/** 阶段之间是否可以直接切换（用于守卫与测试） */
export function nextPhase(phase: DayPhase): DayPhase {
  const i = PHASE_ORDER.indexOf(phase)
  return PHASE_ORDER[Math.min(i + 1, PHASE_ORDER.length - 1)]
}

function applyEffects(s: DayState, effects: EventEffects): DayState {
  return {
    ...s,
    cash: s.cash + (effects.cash ?? 0),
    reputation: Math.max(0, Math.min(100, s.reputation + (effects.reputation ?? 0))),
    priceModifier: s.priceModifier + (effects.priceModifier ?? 0),
    tipBonus: s.tipBonus + (effects.tipBonus ?? 0),
    stock: s.stock + (effects.stock ?? 0),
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
  const due = costs.total + inv + (state.arrears ?? 0)
  const result = payFixedCosts(state.cash, due)
  const reputation = Math.max(0, Math.min(100, state.reputation + result.reputationDelta))
  const lowRepStreak = reputation < 40 ? (state.lowRepStreak ?? 0) + 1 : 0
  return {
    ...state,
    cash: result.cash,
    arrears: result.arrears,
    reputation,
    lowRepStreak,
    lastCosts: {
      rent: costs.rent,
      utilities: costs.utilities,
      depreciation: costs.depreciation,
      inventory: inv,
      total: due,
      arrears: state.arrears ?? 0,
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
      return { ...state, day, phase: 'RandomEvent', hour: OPEN_HOUR, clock: OPEN_MINUTES, queue: [], queueOrders: [], events: [], resolvedEvents: [], priceModifier: 0, tipBonus: 0, stats: { ...emptyStats } }
    }
    case 'RESOLVE_EVENT': {
      const event = state.events.find((e) => !state.resolvedEvents.includes(e.id))
      const choice = event?.choices.find((c) => c.id === action.choiceId)
      if (!event || !choice) return state
      const next = applyEffects(state, choice.effects)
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
      // 手机换屏是半小时活，整机装配一小时：让两类单的单位时间收益接近
      const minutes = order.kind === 'repair' ? 30 : 60
      const clock = Math.min(CLOSE_MINUTES, state.clock + minutes)
      return { ...state, clock, hour: Math.min(CLOSE_HOUR, Math.floor(clock / 60)), current: { ...state.current, order }, phase: 'Workbench' }
    }
    case 'REJECT_ORDER': {
      return { ...state, current: undefined, phase: 'CustomerQueue' }
    }
    case 'FINISH_BUILD':
      return state.phase === 'Workbench' ? { ...state, phase: 'Delivery' } : state
    case 'DELIVER': {
      const stats: DayStats = {
        income: state.stats.income + action.income,
        cost: state.stats.cost + action.cost,
        tips: state.stats.tips + action.tip,
        profit: state.stats.profit + (action.income + action.tip - action.cost),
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
        ...state, stats, reputation, flops,
        totalProfit: (state.totalProfit ?? 0) + (action.income + action.tip - action.cost),
        cash: state.cash + action.income + action.tip - action.cost,
        phase: 'OrderSettlement',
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
      const minutes = wasRepair ? 30 : 60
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
    case 'CLOSE_SHOP':
      return settleFixedCosts({ ...state, phase: 'DayEndReport' })
    case 'START_SHOPPING':
      return state.phase === 'DayEndReport' ? { ...state, phase: 'ShopPhase' } : state
    case 'END_SHOPPING':
      return { ...state, phase: 'NextDay' }
    case 'NEXT_DAY': {
      return {
        ...state,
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
        lastCosts: undefined,
      }
    }
    default:
      return state
  }
}