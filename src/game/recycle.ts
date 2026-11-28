/**
 * 二手回收 / 翻新 / 出售（纯函数）
 *
 * 玩法定位：这是"店里另开一条腿"——不用装配工时，靠眼力压价收货、翻新、转卖。
 * 风险全部落在两点：**收贵了**（成色判断错）和**压货贬值**（每天 −1.5%）。
 */

export type RecycledKind = 'pc' | 'phone' | 'gpu'

/** 暗病：电池 / 屏幕 / 主板进水 / 小毛病 / 无故障（分布与修复成本见 tradeIn.ts） */
export type HiddenFault = 'battery' | 'screen' | 'board' | 'minor' | 'none'

export interface UsedListing {
  id: string
  name: string
  kind: RecycledKind
  /** 二手市场行情价（成色完美时能卖到的价） */
  marketValue: number
  /** 0–100，成色 */
  condition: number
  note: string
}

/** 回收货架上的机器（已收进来，带当日估值） */
export interface RecycledUnit {
  id: string
  listingId: string
  name: string
  kind: RecycledKind
  condition: number
  /** 当前市值（每天贬值） */
  currentValue: number
  refurbished: boolean
  boughtDay: number
  /** 暗病（可选的向后兼容字段：老货架单位没有） */
  hiddenFault?: HiddenFault
  /** 玩家是否已经知道暗病（验机命中 / 翻新 / 拆件 / 卖出后为 true） */
  hiddenFaultRevealed?: boolean
}

/** 收价 = 市价 × (15% + 35% × 成色)，成色越好越贵 */
export const OFFER_BASE_RATE = 0.15
export const OFFER_CONDITION_RATE = 0.35
/** 卖价 = 当前市值 × (55% + 35% × 成色) */
export const SELL_BASE_RATE = 0.55
export const SELL_CONDITION_RATE = 0.35
/** 翻新成本 = 当前市值 × 12%，把成色拉到 85（只修到"能当二手整机卖"的水平） */
export const REFURB_COST_RATE = 0.12
export const REFURB_TARGET_CONDITION = 85
/** 压货贬值：每天 −1.5% */
export const DAILY_VALUE_LOSS_RATE = 0.015

export const RECYCLE_MARKET: UsedListing[] = [
  { id: 'used-pc-office', name: '二手办公整机（i5-10400 + 16G）', kind: 'pc', marketValue: 1500, condition: 55, note: '公司退役机，能开机，系统要重装。' },
  { id: 'used-pc-gaming', name: '二手游戏整机（1660S）', kind: 'pc', marketValue: 2600, condition: 45, note: '网吧淘汰，机箱有磕碰，显卡可能矿过。' },
  { id: 'used-gpu-3060', name: '二手 RTX 3060 12G', kind: 'gpu', marketValue: 1400, condition: 60, note: '个人升级换下，无箱说。' },
  { id: 'used-phone-12', name: '二手 iPhone 12（换过屏）', kind: 'phone', marketValue: 1800, condition: 50, note: '屏是后压的，成色一般。' },
  { id: 'used-phone-broken', name: '二手安卓机（碎屏能开机）', kind: 'phone', marketValue: 700, condition: 30, note: '碎屏，适合练手/翻新。' },
]

export function listingById(id: string): UsedListing | undefined {
  return RECYCLE_MARKET.find((l) => l.id === id)
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** 收价（你要付给卖家的钱） */
export function offerPrice(listing: UsedListing): number {
  return Math.round(listing.marketValue * (OFFER_BASE_RATE + OFFER_CONDITION_RATE * clamp(listing.condition, 0, 100) / 100))
}

/** 卖价（按当前市值与成色） */
export function resalePrice(unit: RecycledUnit): number {
  return Math.round(unit.currentValue * (SELL_BASE_RATE + SELL_CONDITION_RATE * clamp(unit.condition, 0, 100) / 100))
}

export function refurbCost(unit: RecycledUnit): number {
  return Math.round(unit.currentValue * REFURB_COST_RATE)
}

/** 成色已经到顶的机器不值得再修 */
export function canRefurbish(unit: RecycledUnit): boolean {
  return !unit.refurbished && unit.condition < REFURB_TARGET_CONDITION
}

/** 翻新：成色拉到 85，标 refurbished；只能做一次 */
export function refurbish(unit: RecycledUnit): RecycledUnit {
  if (!canRefurbish(unit)) return unit
  return { ...unit, condition: REFURB_TARGET_CONDITION, refurbished: true }
}

/** 收货：现金扣 offerPrice，入货架，当日市值 = 行情价 */
export function buyUsed(listing: UsedListing, day: number, seq = 0): RecycledUnit {
  return {
    id: 'rc-' + listing.id + '-' + day + '-' + seq,
    listingId: listing.id,
    name: listing.name,
    kind: listing.kind,
    condition: listing.condition,
    currentValue: listing.marketValue,
    refurbished: false,
    boughtDay: day,
  }
}

/** 压货贬值：一天 −1.5%，四舍五入到元，最低 1 元 */
export function decayValue(units: RecycledUnit[], days = 1): RecycledUnit[] {
  if (days <= 0) return units
  const factor = Math.pow(1 - DAILY_VALUE_LOSS_RATE, days)
  return units.map((u) => ({ ...u, currentValue: Math.max(1, Math.round(u.currentValue * factor)) }))
}

/** 这笔生意值不值得翻新：翻新后的卖价增幅 vs 翻新成本 */
export function refurbDecision(unit: RecycledUnit): { worthIt: boolean; gain: number; cost: number; note: string } {
  if (!canRefurbish(unit)) {
    return { worthIt: false, gain: 0, cost: 0, note: '成色已经够好，或已经翻新过。' }
  }
  const cost = refurbCost(unit)
  const gain = resalePrice(refurbish(unit)) - resalePrice(unit)
  if (gain > cost) return { worthIt: true, gain, cost, note: '修完能多卖 ¥' + gain + '，成本 ¥' + cost + '。' }
  return { worthIt: false, gain, cost, note: '修完只多卖 ¥' + gain + '，不够成本 ¥' + cost + '，直接转手更划算。' }
}
