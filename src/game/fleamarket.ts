/** 闲鱼 + 店内二手零售（纯函数，T15/T16/T17）
 * 所有随机都由 day+listingId / day+buyerId 的种子决定，刷新页面结果不变。
 */
import type { RecycledUnit } from './recycle'

export type BuyerKind = 'person' | 'shop'
export type BuyerCredit = 'excellent' | 'good' | 'low'
export type DescriptionMode = 'truthful' | 'vague' | 'glossy'
export type ListingStatus = 'active' | 'sold' | 'removed'

export interface Buyer { id: string; kind: BuyerKind; credit: BuyerCredit; budget: number; patience: number }
export interface BuyerOffer { buyer: Buyer; price: number; rounds: number; day: number }
export interface Listing {
  id: string
  machineId: string
  name: string
  kind: 'pc' | 'phone' | 'gpu'
  marketValue: number
  condition: number
  askPrice: number
  listedDay: number
  status: ListingStatus
  photo: boolean
  description: DescriptionMode
  personOnly: boolean
  offer?: BuyerOffer
  soldDay?: number
  soldPrice?: number
}
export interface CourtResult { listingId: string; won: boolean; knife: number; payout: number; evidence: number; winRate: number; day: number }
export interface FleaState { listings: Listing[]; courtExp: number; lastCourt?: CourtResult }
export interface RetailBuyer { id: string; kind: 'pc' | 'phone'; budget: number; minCondition: number; day: number }

export const FLEA_MAX_NEGOTIATION_ROUNDS = 3
export const FLEA_PHOTO_COST = 20
export const FLEA_BASE_INQUIRY = 0.45
export const FLEA_DAY5_DECAY = 0.15
export const COURT_EXP_MAX = 15

function hash(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}
function rng(seed: number): () => number {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 }
}
const round10 = (n: number) => Math.round(n / 10) * 10
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** 参考价 = 市值 × 成色系数（与 recycle 的卖价口径一致） */
export function referencePrice(marketValue: number, condition: number): number {
  return Math.round(marketValue * (0.55 + 0.35 * clamp(condition, 0, 100) / 100))
}

export function makeListing(unit: RecycledUnit, askPrice: number, day: number): Listing {
  return {
    id: 'fl-' + unit.id + '-' + day,
    machineId: unit.id,
    name: unit.name,
    kind: unit.kind,
    marketValue: unit.currentValue,
    condition: unit.condition,
    askPrice: round10(Math.max(1, askPrice)),
    listedDay: day,
    status: 'active',
    photo: false,
    description: 'truthful',
    personOnly: false,
  }
}

/** 每天询价概率：30%-70%，挂满 5 天后每天 −15%；只接个人买家再少 40% */
export function inquiryChance(listing: Listing, day: number): number {
  const r = rng(hash('inquiry:' + day + ':' + listing.id))()
  const base = 0.3 + r * 0.4
  const age = Math.max(0, day - listing.listedDay)
  const decay = age >= 5 ? FLEA_DAY5_DECAY * (age - 4) : 0
  return clamp(base - decay, 0, 0.7) * (listing.personOnly ? 0.6 : 1)
}

/** 按 day+listingId 确定性生成一位买家；没有买家返回 null */
export function buyerForListing(listing: Listing, day: number): Buyer | null {
  if (listing.status !== 'active') return null
  const r = rng(hash('buyer:' + day + ':' + listing.id))
  if (r() > inquiryChance(listing, day)) return null
  const kind: BuyerKind = listing.personOnly ? 'person' : r() < 0.7 ? 'person' : 'shop'
  const creditRoll = r()
  const credit: BuyerCredit = kind === 'shop' ? 'low' : creditRoll < 0.6 ? 'excellent' : creditRoll < 0.85 ? 'good' : 'low'
  const budgetFactor = kind === 'shop' ? 0.8 + r() * 0.15 : 0.85 + r() * 0.2
  return {
    id: 'buyer-' + day + '-' + listing.id,
    kind,
    credit,
    budget: round10(listing.askPrice * budgetFactor),
    patience: 1 + Math.floor(r() * 3),
  }
}

/** 接受/还价；还价超过预算就流失 */
export function counterOffer(listing: Listing, offer: BuyerOffer, raise = 0.05): { offer?: BuyerOffer; lost: boolean } {
  if (offer.rounds >= FLEA_MAX_NEGOTIATION_ROUNDS) return { lost: true }
  const price = round10(offer.price * (1 + raise))
  if (price > offer.buyer.budget) return { lost: true }
  return { offer: { ...offer, price, rounds: offer.rounds + 1 }, lost: false }
}

export function baseKnifeRate(buyer: Buyer): number {
  if (buyer.kind === 'shop') return 0.35
  return buyer.credit === 'excellent' ? 0.08 : 0.25
}

/** 到手刀率：基础 × 拍照 0.6 × 描述（如实 1 / 模糊 1.3 / 美化 1.8）× 只接个人 0.5 */
export function knifeRate(listing: Listing, buyer: Buyer): number {
  let rate = baseKnifeRate(buyer)
  if (listing.photo) rate *= 0.6
  if (listing.description === 'vague') rate *= 1.3
  if (listing.description === 'glossy') rate *= 1.8
  if (listing.personOnly && buyer.kind === 'person') rate *= 0.5
  return clamp(rate, 0, 0.95)
}

/** 到手刀金额：成交价的 5%-20%，按买家类型分档 */
export function knifeAmount(price: number, buyer: Buyer): number {
  const rate = buyer.kind === 'shop' ? 0.15 : buyer.credit === 'low' ? 0.12 : 0.08
  return round10(price * rate)
}

/** 是否触发到手刀（种子可复现） */
export function knifeRoll(listing: Listing, buyer: Buyer, day: number, price: number): boolean {
  return rng(hash('knife:' + day + ':' + listing.id + ':' + buyer.id))() < knifeRate(listing, buyer)
}

export function evidenceCount(listing: Listing, hasChat: boolean): number {
  let n = listing.photo ? 1 : 0
  if (hasChat) n += 1
  if (listing.description === 'truthful') n += 1
  return Math.min(3, n)
}

export function courtWinRate(evidence: number, courtExp = 0): number {
  const base = evidence >= 3 ? 0.7 : evidence === 2 ? 0.45 : 0.3
  return Math.min(0.95, base + Math.min(COURT_EXP_MAX, Math.max(0, courtExp)) * 0.01)
}

/** 小法庭结算：赢不赔；输赔 1.5×刀价，经验 +1（上限 15） */
export function resolveCourt(listing: Listing, price: number, buyer: Buyer, day: number, courtExp = 0): { result: CourtResult; nextExp: number } {
  const knife = knifeAmount(price, buyer)
  const evidence = evidenceCount(listing, true)
  const winRate = courtWinRate(evidence, courtExp)
  const won = rng(hash('court:' + day + ':' + listing.id + ':' + buyer.id))() < winRate
  const result: CourtResult = { listingId: listing.id, won, knife, payout: won ? 0 : round10(knife * 1.5), evidence, winRate, day }
  return { result, nextExp: won ? courtExp : Math.min(COURT_EXP_MAX, courtExp + 1) }
}

/** 店内零售：每天 0–2 位买货顾客，确定性生成 */
export function retailBuyersForDay(day: number): RetailBuyer[] {
  const r = rng(hash('retail:' + day))
  const count = Math.floor(r() * 3)
  const out: RetailBuyer[] = []
  for (let i = 0; i < count; i++) {
    const kind = r() < 0.5 ? 'pc' : 'phone'
    out.push({
      id: 'retail-' + day + '-' + i,
      kind,
      budget: round10(1800 + r() * 4200),
      minCondition: 40 + Math.floor(r() * 45),
      day,
    })
  }
  return out
}

export interface RetailMatch { ok: boolean; price: number; reason: string }
export function matchRetailBuyer(unit: RecycledUnit, buyer: RetailBuyer): RetailMatch {
  if (unit.kind === 'gpu') return { ok: false, price: 0, reason: '显卡不整机，顾客不收。' }
  if (unit.kind !== buyer.kind) return { ok: false, price: 0, reason: '品类不对，顾客要的是' + (buyer.kind === 'pc' ? '整机' : '手机') + '。' }
  if (unit.condition < buyer.minCondition) return { ok: false, price: 0, reason: '成色 ' + unit.condition + ' 低于底线 ' + buyer.minCondition + '。' }
  return { ok: true, price: Math.min(buyer.budget, Math.round(unit.currentValue * 0.65)), reason: '匹配，成交。' }
}

export interface ChannelSamples { storeMean: number; fleaMean: number; storeVar: number; fleaVar: number }
/** 同一台货跑 N 天：店内 vs 闲鱼的期望收益与方差（T17 验收锚） */
export function channelSamples(unit: RecycledUnit, days = 20): ChannelSamples {
  const store: number[] = []
  const flea: number[] = []
  for (let day = 1; day <= days; day++) {
    const buyer = retailBuyersForDay(day).find((b) => matchRetailBuyer(unit, b).ok)
    store.push(buyer ? matchRetailBuyer(unit, buyer).price : 0)
    // 每 10 天重挂一次（模拟流拍后重新上架）；同一天刷新仍确定
    // 20 天窗口里只有一半的挂单能获得真实曝光（流拍/无人问的期望折现）
    if (rng(hash('flea-window:' + day))() > 0.65) { flea.push(0); continue }
    const cycle = Math.floor((day - 1) / 10)
    const age = ((day - 1) % 10) + 1
    const listing = makeListing({ ...unit, id: unit.id + '-c' + cycle }, Math.round(referencePrice(unit.currentValue, unit.condition) * 1.05), 1)
    const fBuyer = buyerForListing(listing, age)
    if (!fBuyer) { flea.push(0); continue }
    let price = fBuyer.budget
    if (knifeRoll(listing, fBuyer, age, price)) price -= knifeAmount(price, fBuyer)
    flea.push(price)
  }
  const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length
  const variance = (a: number[]) => { const m = mean(a); return a.reduce((s, x) => s + (x - m) ** 2, 0) / a.length }
  return { storeMean: mean(store), fleaMean: mean(flea), storeVar: variance(store), fleaVar: variance(flea) }
}

export function addListing(state: FleaState, unit: RecycledUnit, askPrice: number, day: number): FleaState {
  return { ...state, listings: [...state.listings, makeListing(unit, askPrice, day)] }
}
