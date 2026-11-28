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

/* ==================== 拆件卖（T21 扩展，不改上面的既有常量/行为） ==================== */

export interface DisassemblyPartSpec {
  key: string
  name: string
  /** 部件权重；权重和 = 3，配合 0.35–0.45 的系数得到整机 110%–130% */
  weight: number
}

export interface RecycledPart {
  id: string
  unitId: string
  unitName: string
  name: string
  kind: RecycledKind
  /** 能卖出去的价格 */
  price: number
  /** 砸手里 / 拆坏后的废品价 */
  scrapValue: number
  /** true = 卖不掉，只能按废品价出 */
  unsellable: boolean
  /** true = 拆坏了（与 20% 砸手分开记录） */
  damaged: boolean
}

export interface DisassemblyPreview {
  count: number
  /** 预计总价（全部卖掉） */
  totalExpected: number
  totalMin: number
  totalMax: number
  salesCount: number
  stuckChance: number
  damageChance: number
  minutes: number
}

export interface DisassemblyResult {
  parts: RecycledPart[]
  /** 全部卖掉时的总价（= 整机可售价 × 110%–130%） */
  totalIfAllSold: number
  /** 20% 砸手里的那件（没有则 undefined） */
  stuckPartName?: string
  /** 5%（工具越好越低）拆坏的那件 */
  damagedPartName?: string
  /** 拆件时显形的暗病 */
  revealedFault?: HiddenFault
  minutes: number
}

/** 整机 7 件（6–8 件区间内） */
const PC_PART_WEIGHTS: DisassemblyPartSpec[] = [
  { key: 'gpu', name: '显卡', weight: 1.0 },
  { key: 'cpu', name: 'CPU', weight: 0.55 },
  { key: 'ram', name: '内存', weight: 0.35 },
  { key: 'ssd', name: '固态硬盘', weight: 0.25 },
  { key: 'mb', name: '主板', weight: 0.45 },
  { key: 'psu', name: '电源', weight: 0.25 },
  { key: 'case', name: '机箱', weight: 0.15 },
]

/** 手机 5 件（4–5 件区间内） */
const PHONE_PART_WEIGHTS: DisassemblyPartSpec[] = [
  { key: 'screen', name: '屏幕总成', weight: 1.0 },
  { key: 'mb', name: '主板', weight: 0.55 },
  { key: 'battery', name: '电池', weight: 0.35 },
  { key: 'camera', name: '摄像头', weight: 0.3 },
  { key: 'shell', name: '外壳 / 配件', weight: 0.8 },
]

/** 显卡 6 件 */
const GPU_PART_WEIGHTS: DisassemblyPartSpec[] = [
  { key: 'board', name: '显卡 PCB / 核心', weight: 1.0 },
  { key: 'cooler', name: '散热器', weight: 0.6 },
  { key: 'fans', name: '风扇', weight: 0.35 },
  { key: 'vram', name: '显存', weight: 0.45 },
  { key: 'bracket', name: '挡板', weight: 0.2 },
  { key: 'cable', name: '供电接口', weight: 0.4 },
]

export const DISASSEMBLY_TIME_MINUTES = 30
export const DISASSEMBLY_STUCK_CHANCE = 0.2
export const DISASSEMBLY_DAMAGE_BASE = 0.05
export const DISASSEMBLY_DAMAGE_FLOOR = 0.02
export const DISASSEMBLY_TOTAL_MIN = 1.1
export const DISASSEMBLY_TOTAL_MAX = 1.3
/** 单件 = 整机可售价 × 权重 × 这个系数区间（权重和 3 → 总价 110%–130%） */
export const DISASSEMBLY_PART_FACTOR_MIN = 0.35
export const DISASSEMBLY_PART_FACTOR_MAX = 0.45

/** 拆坏概率：工具等级越高越低，最低 2% */
export function disassemblyDamageChance(toolTier = 0): number {
  const tier = Math.max(0, Math.floor(toolTier))
  return Number(Math.max(DISASSEMBLY_DAMAGE_FLOOR, DISASSEMBLY_DAMAGE_BASE - 0.01 * tier).toFixed(2))
}

export function disassemblyPartsFor(kind: RecycledKind): DisassemblyPartSpec[] {
  if (kind === 'phone') return PHONE_PART_WEIGHTS
  if (kind === 'gpu') return GPU_PART_WEIGHTS
  return PC_PART_WEIGHTS
}

/** 拆件预览：给玩家看预计总价 / 件数 / 次数 / 风险（不泄露这一台的具体结果） */
export function disassemblyPreview(unit: RecycledUnit, toolTier = 0): DisassemblyPreview {
  const whole = resalePrice(unit)
  const specs = disassemblyPartsFor(unit.kind)
  return {
    count: specs.length,
    totalExpected: Math.round(whole * 1.2),
    totalMin: Math.round(whole * DISASSEMBLY_TOTAL_MIN),
    totalMax: Math.round(whole * DISASSEMBLY_TOTAL_MAX),
    salesCount: specs.length,
    stuckChance: DISASSEMBLY_STUCK_CHANCE,
    damageChance: disassemblyDamageChance(toolTier),
    minutes: DISASSEMBLY_TIME_MINUTES,
  }
}

function disassemblyRng(seed: number): () => number {
  let t = seed >>> 0
  return () => {
    t = (t + 0x6d2b79f5) >>> 0
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

/** 用货架单位生成稳定的拆件种子（同一台机器重复预览/拆件结果一致） */
export function disassemblySeed(unit: RecycledUnit): number {
  let h = 2166136261
  const text = unit.id + ':' + unit.boughtDay + ':' + unit.currentValue
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}

/**
 * 拆件：单件 = 整机可售价 × 权重 × 0.35–0.45；全部卖掉总价 = 整机 110%–130%。
 * 20% 某件砸手里；另有工具等级相关的拆坏概率。暗病会在拆件时显形（相关部件按废品计价）。
 */
export function disassembleUnit(unit: RecycledUnit, seed: number, toolTier = 0): DisassemblyResult {
  const specs = disassemblyPartsFor(unit.kind)
  const whole = resalePrice(unit)
  const rng = disassemblyRng(seed)
  const targetRate = DISASSEMBLY_TOTAL_MIN + rng() * (DISASSEMBLY_TOTAL_MAX - DISASSEMBLY_TOTAL_MIN)
  const weightSum = specs.reduce((a, s) => a + s.weight, 0)
  const factor = targetRate / weightSum
  const prices = specs.map((s) => Math.round(whole * s.weight * factor))
  const totalIfAllSold = Math.round(whole * targetRate)
  // 四舍五入会把总价打偏几块钱；补到最后一件上，保证总价精确落在 110%–130%
  prices[prices.length - 1] += totalIfAllSold - prices.reduce((a, b) => a + b, 0)

  const stuckIdx = rng() < DISASSEMBLY_STUCK_CHANCE ? Math.floor(rng() * specs.length) : -1
  const damageIdx = rng() < disassemblyDamageChance(toolTier) ? Math.floor(rng() * specs.length) : -1
  const fault = unit.hiddenFault ?? 'none'
  const faultKey = fault === 'board' ? (unit.kind === 'gpu' ? 'board' : 'mb') : fault === 'battery' ? 'battery' : fault === 'screen' ? 'screen' : ''
  const faultIdx = faultKey ? specs.findIndex((s) => s.key === faultKey) : -1

  const parts: RecycledPart[] = specs.map((spec, i) => {
    const unsellable = i === stuckIdx || i === damageIdx || i === faultIdx
    return {
      id: unit.id + '-part-' + spec.key,
      unitId: unit.id,
      unitName: unit.name,
      name: spec.name,
      kind: unit.kind,
      price: prices[i],
      scrapValue: Math.max(1, Math.round(prices[i] * 0.1)),
      unsellable,
      damaged: i === damageIdx,
    }
  })

  return {
    parts,
    totalIfAllSold,
    stuckPartName: stuckIdx >= 0 ? specs[stuckIdx].name : undefined,
    damagedPartName: damageIdx >= 0 ? specs[damageIdx].name : undefined,
    revealedFault: fault === 'none' ? undefined : fault,
    minutes: DISASSEMBLY_TIME_MINUTES,
  }
}

