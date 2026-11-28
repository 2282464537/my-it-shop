import { describe, expect, it } from 'vitest'
import { createDayState } from '../../src/game/dayLoop'
import { deserializeDayState, serializeDayState } from '../../src/game/daySaves'
import type { RecycledUnit } from '../../src/game/recycle'
import {
  addListing, buyerForListing, channelSamples, counterOffer, courtWinRate, knifeAmount, knifeRate, knifeRoll,
  makeListing, matchRetailBuyer, referencePrice, resolveCourt, retailBuyersForDay, type BuyerOffer,
} from '../../src/game/fleamarket'

const unit: RecycledUnit = { id: 'u1', listingId: 'used-pc-office', name: '二手办公整机', kind: 'pc', condition: 60, currentValue: 1500, refurbished: false, boughtDay: 1 }
const listing = makeListing(unit, 1000, 1)

describe('闲鱼上架 / 询价 / 砍价（T15）', () => {
  it('参考价按成色系数，上架免费且进列表', () => {
    expect(referencePrice(1500, 60)).toBe(1140)
    const flea = addListing({ listings: [], courtExp: 0 }, unit, 1100, 1)
    expect(flea.listings).toHaveLength(1)
    expect(flea.listings[0].askPrice).toBe(1100)
  })

  it('同一天刷新买家完全一致（种子确定性）', () => {
    let day = 1
    let a = buyerForListing(listing, day)
    while (!a && day < 30) { day++; a = buyerForListing(listing, day) }
    expect(a).not.toBeNull()
    const b = buyerForListing(listing, day)
    expect(a).toEqual(b)
    expect(a!.budget).toBeGreaterThan(0)
  })

  it('还价超过买家预算就流失', () => {
    const buyer = { id: 'b', kind: 'person' as const, credit: 'good' as const, budget: 1000, patience: 2 }
    const offer: BuyerOffer = { buyer, price: 990, rounds: 1, day: 1 }
    expect(counterOffer(listing, offer, 0.05).lost).toBe(true)
  })

  it('三项防护让到手刀率单调下降', () => {
    const buyer = { id: 'b', kind: 'person' as const, credit: 'good' as const, budget: 1000, patience: 2 }
    const base = knifeRate(listing, buyer)
    const photo = knifeRate({ ...listing, photo: true }, buyer)
    const person = knifeRate({ ...listing, personOnly: true }, buyer)
    const vague = knifeRate({ ...listing, description: 'vague' }, buyer)
    const glossy = knifeRate({ ...listing, description: 'glossy' }, buyer)
    expect(photo).toBeLessThan(base)
    expect(person).toBeLessThan(base)
    expect(vague).toBeGreaterThan(base)
    expect(glossy).toBeGreaterThan(vague)
    expect(photo).toBeLessThan(base)
  })

  it('小法庭胜率三档 + 经验加成，判定可复现', () => {
    expect(courtWinRate(3, 0)).toBe(0.7)
    expect(courtWinRate(2, 0)).toBe(0.45)
    expect(courtWinRate(1, 0)).toBe(0.3)
    expect(courtWinRate(3, 15)).toBe(0.85)
    const buyer = { id: 'b', kind: 'shop' as const, credit: 'low' as const, budget: 1000, patience: 2 }
    const a = resolveCourt(listing, 1000, buyer, 3, 0)
    const b = resolveCourt(listing, 1000, buyer, 3, 0)
    expect(a.result).toEqual(b.result)
    expect(a.result.payout === 0 || a.result.payout === Math.round(a.result.knife * 1.5)).toBe(true)
    expect(a.nextExp === 0 || a.nextExp === 1).toBe(true)
  })

  it('鱼小铺到手刀率显著高于个人买家', () => {
    const person = { id: 'p', kind: 'person' as const, credit: 'excellent' as const, budget: 1000, patience: 2 }
    const shop = { id: 's', kind: 'shop' as const, credit: 'low' as const, budget: 1000, patience: 2 }
    expect(knifeRate(listing, shop)).toBeGreaterThan(knifeRate(listing, person) * 3)
    expect(knifeAmount(1000, shop)).toBeGreaterThan(knifeAmount(1000, person))
    expect(typeof knifeRoll(listing, person, 2, 1000)).toBe('boolean')
  })
})

describe('店内二手零售（T17）', () => {
  it('闲鱼 listing / 小法庭经验随日存档持久化', () => {
    const s = createDayState(3, 12000, 50, 1)
    s.flea = { listings: [makeListing(unit, 1100, 3)], courtExp: 7 }
    const back = deserializeDayState(serializeDayState(s))
    expect(back!.flea.listings[0].askPrice).toBe(1100)
    expect(back!.flea.courtExp).toBe(7)
  })
  it('闲鱼期望收益比店内高 15%–25%，方差更大', () => {
    const s = channelSamples(unit, 20)
    console.log('channel', s)
    expect(s.fleaMean).toBeGreaterThan(s.storeMean * 1.15)
    expect(s.fleaMean).toBeLessThan(s.storeMean * 1.25)
    expect(s.fleaVar).toBeGreaterThan(s.storeVar)
  })

  it('每天 0–2 位买货顾客，匹配才成交，价格 min(预算, 市值×65%)', () => {
    for (let day = 1; day <= 20; day++) expect(retailBuyersForDay(day).length).toBeLessThanOrEqual(2)
    const buyer = { id: 'b', kind: 'pc' as const, budget: 900, minCondition: 50, day: 1 }
    const match = matchRetailBuyer(unit, buyer)
    expect(match.ok).toBe(true)
    expect(match.price).toBe(Math.min(900, Math.round(1500 * 0.65)))
    expect(matchRetailBuyer({ ...unit, condition: 30 }, buyer).ok).toBe(false)
  })
})
