/**
 * 日循环存档迁移（纯函数，可单测）
 *
 * 背景：phase 3 往 DayState 里加了 inventory / inbound / staff / recycleStock / milestoneClaims。
 * 旧存档（v1）里没有这些字段，直接加载会让 UI 读到 undefined（面板 .map 直接崩）。
 * 这里把任意版本的老存档补齐成当前结构，并把版本号往前推。
 */
import { createDayState, type DayState } from './dayLoop'
import { createStartingStock } from './inventory'

/** 当前日循环存档版本：1 = phase 2，2 = phase 3，3 = 知识本，4 = 账期+结局，5 = 闲鱼/店内买家，6 = 暗病回收/验机，7 = 委托/寄放制 */
export const DAY_STATE_VERSION = 7

const DEFAULT_CASH = 12000
const DEFAULT_REPUTATION = 50

interface RawBlob {
  version?: number
  savedAt?: number
  state?: Record<string, unknown>
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

/**
 * 把存档 blob 迁移成当前 DayState：
 * - 结构完全不认识 → null（宁可从头开档，也不要带着半坏的状态进游戏）
 * - 未来版本 → null（不猜测后续 schema）
 * - 老版本 → 用 createDayState 兜底，再让存档里已有的字段覆盖
 */
export function migrateDayState(raw: unknown): DayState | null {
  if (!isObj(raw)) return null
  const blob = raw as RawBlob
  const state = blob.state
  if (!isObj(state)) return null
  if (typeof state.day !== 'number' || !Number.isFinite(state.day)) return null

  const version = typeof blob.version === 'number' ? blob.version : 1
  if (version > DAY_STATE_VERSION) return null

  const base = createDayState(
    state.day,
    typeof state.cash === 'number' ? state.cash : DEFAULT_CASH,
    typeof state.reputation === 'number' ? state.reputation : DEFAULT_REPUTATION,
    typeof state.level === 'number' ? state.level : 1,
  )

  const patch = state as Partial<DayState> & Record<string, unknown>
  const merged: DayState = {
    ...base,
    ...(patch as DayState),
    // 数组字段一律兜底，避免旧存档里是 null
    queue: Array.isArray(patch.queue) ? patch.queue : [],
    queueOrders: Array.isArray(patch.queueOrders) ? patch.queueOrders : [],
    events: Array.isArray(patch.events) ? patch.events : [],
    resolvedEvents: Array.isArray(patch.resolvedEvents) ? patch.resolvedEvents : [],
    recentEventIds: Array.isArray(patch.recentEventIds) ? patch.recentEventIds : [],
    purchases: Array.isArray(patch.purchases) ? patch.purchases : [],
    history: Array.isArray(patch.history) ? patch.history : [],
    flops: Array.isArray(patch.flops) ? patch.flops : [],
    readCards: Array.isArray(patch.readCards) ? patch.readCards : [],
    purchaseArrears: typeof patch.purchaseArrears === 'number' ? patch.purchaseArrears : 0,
    lastArrivalDue: typeof patch.lastArrivalDue === 'number' ? patch.lastArrivalDue : 0,
    lastArrivalShortfall: typeof patch.lastArrivalShortfall === 'number' ? patch.lastArrivalShortfall : 0,
    flea: isObj(patch.flea) ? (patch.flea as DayState['flea']) : { listings: [], courtExp: 0 },
    retailBuyers: Array.isArray(patch.retailBuyers) ? patch.retailBuyers : [],
    commissions: Array.isArray(patch.commissions) ? patch.commissions : [],
    // phase 3 新增字段：旧存档没有就补默认值
    inventory: isObj(patch.inventory) ? (patch.inventory as DayState['inventory']) : createStartingStock(),
    inbound: Array.isArray(patch.inbound) ? patch.inbound : [],
    staff: Array.isArray(patch.staff) ? patch.staff : [],
    recycleStock: Array.isArray(patch.recycleStock) ? patch.recycleStock : [],
    tradeInSellers: Array.isArray(patch.tradeInSellers) ? patch.tradeInSellers : base.tradeInSellers,
    blindBoxes: Array.isArray(patch.blindBoxes) ? patch.blindBoxes : base.blindBoxes,
    recycleParts: Array.isArray(patch.recycleParts) ? patch.recycleParts : [],
    milestoneClaims: Array.isArray(patch.milestoneClaims) ? patch.milestoneClaims : [],
    stats: isObj(patch.stats) ? (patch.stats as DayState['stats']) : base.stats,
  }
  return merged
}

/** 把当前状态包成可写入的存档 blob */
export function packDaySave(state: DayState, savedAt = Date.now()): { version: number; savedAt: number; state: DayState } {
  return { version: DAY_STATE_VERSION, savedAt, state }
}
