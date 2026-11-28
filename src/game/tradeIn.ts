/**
 * 暗病回收 / 验机（纯函数）
 *
 * 二手生意真正赚钱的地方是信息不对称：卖家知道机器的毛病，玩家不知道。
 * 这里只负责「来卖的人 → 验机 → 出价 → 入库」，机器带着隐藏故障进入 recycleStock；
 * 故障在翻新 / 拆件 / 卖出时才显形（见 faultRepairCost / applyRefurbish / realizedSalePrice）。
 */
import { canRefurbish, refurbCost, refurbish, resalePrice, type HiddenFault, type RecycledKind, type RecycledUnit } from './recycle'

/** 隐藏故障分布（research-secondhand.md 3.3）：电池 40 / 屏幕 25 / 主板 15 / 小毛病 15 / 无故障 5 */
export const HIDDEN_FAULT_DISTRIBUTION: { fault: HiddenFault; weight: number }[] = [
  { fault: 'battery', weight: 40 },
  { fault: 'screen', weight: 25 },
  { fault: 'board', weight: 15 },
  { fault: 'minor', weight: 15 },
  { fault: 'none', weight: 5 },
]

/** 修复成本占市值：电池 8% / 屏幕 25% / 主板 45% / 小毛病 2% */
export const HIDDEN_FAULT_RATES: Record<Exclude<HiddenFault, 'none'>, number> = {
  battery: 0.08,
  screen: 0.25,
  board: 0.45,
  minor: 0.02,
}

export const HIDDEN_FAULT_LABELS: Record<HiddenFault, string> = {
  battery: '电池老化',
  screen: '屏幕/外屏',
  board: '主板进水',
  minor: '小毛病（系统/清理）',
  none: '无故障',
}

/** 验机：¥30 + 20 分钟，检出率 80% */
export const INSPECTION_FEE = 30
export const INSPECTION_MINUTES = 20
export const INSPECTION_DETECT_RATE = 0.8

/** 卖家底价 = 市值 × 成色系数 × 0.5；成色系数 0.6–1.0（成色 0 时 0.6，100 时 1.0） */
export const SELLER_FLOOR_FACTOR = 0.5
export const CONDITION_FACTOR_BASE = 0.6
export const CONDITION_FACTOR_RANGE = 0.4

export interface TradeInSeller {
  id: string
  day: number
  name: string
  kind: RecycledKind
  model: string
  /** 行情价（成色完美时能卖到的价） */
  marketValue: number
  /** 0–100，外观成色（可见） */
  condition: number
  /** 卖家没说、外观看不出来的故障 */
  hiddenFault: HiddenFault
  /** 是否已花 ¥30 验过机 */
  inspected: boolean
  /** 验机是否成功（80%）；true 才能看到 hiddenFault 的真实值 */
  faultKnown: boolean
  /** 卖家心理底价；低于它，卖家直接走人 */
  sellerFloor: number
  seed: number
  note: string
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** 确定性 PRNG（mulberry32），同一个 seed 永远得到同一串结果 */
export function mulberry32(seed: number): () => number {
  let t = seed >>> 0
  return () => {
    t = (t + 0x6d2b79f5) >>> 0
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

/** 按 40/25/15/15/5 的权重掷一次隐藏故障 */
export function rollHiddenFault(seed: number): HiddenFault {
  const roll = mulberry32(seed)() * 100
  let acc = 0
  for (const entry of HIDDEN_FAULT_DISTRIBUTION) {
    acc += entry.weight
    if (roll < acc) return entry.fault
  }
  return 'none'
}

/** 成色系数：0.6（成色 0）～1.0（成色 100） */
export function conditionFactor(condition: number): number {
  return CONDITION_FACTOR_BASE + CONDITION_FACTOR_RANGE * clamp(condition, 0, 100) / 100
}

/** 卖家底价 = 市值 × 成色系数 × 0.5 */
export function sellerFloorFor(marketValue: number, condition: number): number {
  return Math.round(marketValue * conditionFactor(condition) * SELLER_FLOOR_FACTOR)
}

const MODELS: { name: string; kind: RecycledKind; marketValue: number; condition: number; note: string }[] = [
  { name: '二手办公整机（i5-10400 + 16G）', kind: 'pc', marketValue: 1500, condition: 56, note: '公司退役机，能开机，系统要重装。' },
  { name: '二手游戏整机（1660S）', kind: 'pc', marketValue: 2600, condition: 48, note: '网吧淘汰，机箱有磕碰，显卡可能矿过。' },
  { name: '二手 RTX 3060 12G', kind: 'gpu', marketValue: 1400, condition: 62, note: '个人升级换下，无箱说。' },
  { name: '二手 iPhone 12', kind: 'phone', marketValue: 1800, condition: 52, note: '一直带壳，电池健康未知。' },
  { name: '二手安卓机（8+128G）', kind: 'phone', marketValue: 700, condition: 42, note: '外观还行，卖家说“没修过”。' },
]

const SELLER_NAMES = ['老陈', '小林', '王姐', '阿凯', '赵叔', '陈同学', '李师傅', '周哥', '刘阿姨', '小郑']

/**
 * 每天开店刷新 1–3 位来卖二手的顾客。
 * 默认仅用 day 做种子，同一天进游戏看到的来客与故障完全一致（便于复现与截图）。
 */
export function tradeInSellersForDay(day: number, seed = day * 7919 + 17): TradeInSeller[] {
  const rng = mulberry32(seed)
  const count = 1 + Math.floor(rng() * 3)
  const sellers: TradeInSeller[] = []
  for (let i = 0; i < count; i++) {
    const model = MODELS[Math.floor(rng() * MODELS.length)]
    const condition = clamp(Math.round(model.condition + (rng() * 2 - 1) * 8), 20, 90)
    const marketValue = Math.max(50, Math.round(model.marketValue * (0.9 + rng() * 0.2) / 10) * 10)
    const sellerSeed = (seed * 31 + i * 977 + 101) >>> 0
    sellers.push({
      id: 'ti-' + day + '-' + i,
      day,
      name: SELLER_NAMES[Math.floor(rng() * SELLER_NAMES.length)],
      kind: model.kind,
      model: model.name,
      marketValue,
      condition,
      hiddenFault: rollHiddenFault(sellerSeed),
      inspected: false,
      faultKnown: false,
      sellerFloor: sellerFloorFor(marketValue, condition),
      seed: sellerSeed,
      note: model.note,
    })
  }
  return sellers
}

/** 验机是否命中（80%）。单独抽出来，便于测试与 UI 复用 */
export function inspectionSucceeds(seed: number): boolean {
  return mulberry32((seed ^ 0x9e3779b9) >>> 0)() < INSPECTION_DETECT_RATE
}

/** 花 ¥30 + 20 分钟后验机：成功则 faultKnown=true，能看到真实故障；失败仍按无故障报价 */
export function inspectSeller(seller: TradeInSeller): TradeInSeller {
  if (seller.inspected) return seller
  return { ...seller, inspected: true, faultKnown: inspectionSucceeds(seller.seed) }
}

/** 出价 ≥ 底价才收得到；否则卖家走人（返回 null） */
export function acceptTradeInOffer(seller: TradeInSeller, offer: number, day: number, seq = 0): RecycledUnit | null {
  if (!Number.isFinite(offer) || offer < seller.sellerFloor) return null
  return {
    id: 'ti-unit-' + seller.id + '-' + day + '-' + seq,
    listingId: seller.id,
    name: seller.model,
    kind: seller.kind,
    condition: seller.condition,
    currentValue: seller.marketValue,
    refurbished: false,
    boughtDay: day,
    hiddenFault: seller.hiddenFault,
    // 验机命中时玩家已经知道故障；没验/没检出则继续隐藏
    hiddenFaultRevealed: seller.inspected && seller.faultKnown,
  }
}

/** 隐藏故障的修复成本（占当前市值）；无故障 / 已翻新为 0 */
export function faultRepairCost(unit: RecycledUnit): number {
  const fault = unit.hiddenFault ?? 'none'
  if (fault === 'none' || unit.refurbished) return 0
  return Math.round(unit.currentValue * HIDDEN_FAULT_RATES[fault])
}

/** 带暗病的翻新总成本 = 基础翻新 + 暗病修复 */
export function refurbQuote(unit: RecycledUnit): number {
  return refurbCost(unit) + faultRepairCost(unit)
}

/** 翻新：成色拉到 85，同时把暗病一并修掉（玩家付了 faultRepairCost） */
export function applyRefurbish(unit: RecycledUnit): RecycledUnit {
  if (!canRefurbish(unit)) return unit
  const fixed = refurbish(unit)
  if ((unit.hiddenFault ?? 'none') === 'none') return fixed
  return { ...fixed, hiddenFault: 'none', hiddenFaultRevealed: true }
}

/** 卖出时暗病显形：买家按修复成本压价（“到手刀”的回收版） */
export function hiddenSalePenalty(unit: RecycledUnit): number {
  return faultRepairCost(unit)
}

/** 卖出实收 = 正常卖价 − 暗病压价，最低 1 元 */
export function realizedSalePrice(unit: RecycledUnit): number {
  return Math.max(1, resalePrice(unit) - hiddenSalePenalty(unit))
}


/** 盲盒价格占同型号正常二手价的比例：25%–45% */
export const BLIND_BOX_PRICE_MIN = 0.25
export const BLIND_BOX_PRICE_MAX = 0.45
/** 单台盲盒价不得超过当日现金的 30% */
export const BLIND_BOX_CASH_CAP = 0.3

export interface BlindBoxListing {
  id: string
  day: number
  name: string
  kind: RecycledKind
  /** 外观成色（可见） */
  condition: number
  marketValue: number
  /** 同型号正常二手价（用于定价与结算参考） */
  normalResale: number
  /** 盲盒价 = normalResale × 25%–45% */
  price: number
  seed: number
  note: string
}

/** 同型号正常二手价：沿用 recycle 的卖价公式 */
export function normalResaleValue(marketValue: number, condition: number): number {
  return resalePrice({
    id: 'normal',
    listingId: 'normal',
    name: 'normal',
    kind: 'pc',
    condition,
    currentValue: marketValue,
    refurbished: false,
    boughtDay: 0,
  })
}

/** 每天回收市场刷新 1–3 台盲盒机；只标型号/外观，不标故障 */
export function blindBoxesForDay(day: number, seed = day * 104729 + 31): BlindBoxListing[] {
  const rng = mulberry32(seed)
  const count = 1 + Math.floor(rng() * 3)
  const boxes: BlindBoxListing[] = []
  for (let i = 0; i < count; i++) {
    const model = MODELS[Math.floor(rng() * MODELS.length)]
    const condition = clamp(Math.round(model.condition + (rng() * 2 - 1) * 10), 20, 90)
    const marketValue = Math.max(50, Math.round(model.marketValue * (0.9 + rng() * 0.2) / 10) * 10)
    const normalResale = normalResaleValue(marketValue, condition)
    const ratio = BLIND_BOX_PRICE_MIN + rng() * (BLIND_BOX_PRICE_MAX - BLIND_BOX_PRICE_MIN)
    const price = Math.max(1, Math.round(normalResale * ratio))
    boxes.push({
      id: 'bb-' + day + '-' + i,
      day,
      name: model.name,
      kind: model.kind,
      condition,
      marketValue,
      normalResale,
      price,
      seed: (seed * 37 + i * 1543 + 71) >>> 0,
      note: '只保外观，不包故障；赌一把，修好赚，修不好拆件。',
    })
  }
  return boxes
}

/** 单台盲盒的现金上限（30%） */
export function blindBoxCashCap(cash: number): number {
  return Math.max(0, Math.floor(cash * BLIND_BOX_CASH_CAP))
}

/** 能不能买：既要有钱，又不能超过当日现金 30% */
export function canBuyBlindBox(box: BlindBoxListing, cash: number): boolean {
  return box.price <= cash && box.price <= blindBoxCashCap(cash)
}

/** 开盲盒：按台子的种子掷隐藏故障，入库时仍对玩家隐藏 */
export function openBlindBox(box: BlindBoxListing, day: number, seq = 0): RecycledUnit {
  return {
    id: 'bb-unit-' + box.id + '-' + day + '-' + seq,
    listingId: box.id,
    name: box.name,
    kind: box.kind,
    condition: box.condition,
    currentValue: box.marketValue,
    refurbished: false,
    boughtDay: day,
    hiddenFault: rollHiddenFault(box.seed),
    hiddenFaultRevealed: false,
  }
}

/** 开盒后的净收益（用于期望/方差测试）：正常二手价 − 盲盒价 − 暗病修复成本 */
export function blindBoxNet(box: BlindBoxListing): number {
  const unit = openBlindBox(box, box.day)
  return box.normalResale - box.price - faultRepairCost(unit)
}

