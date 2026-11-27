import { describe, expect, it } from 'vitest'
import { createDayState, dayReducer } from '../../src/game/dayLoop'
import { SHOP_EVENTS } from '../../src/data/events'
import {
  DAILY_VALUE_LOSS_RATE,
  RECYCLE_MARKET,
  canRefurbish,
  decayValue,
  listingById,
  offerPrice,
  refurbCost,
  refurbDecision,
  refurbish,
  resalePrice,
  buyUsed,
} from '../../src/game/recycle'

const OFFICE = listingById('used-pc-office')!
const BROKEN = listingById('used-phone-broken')!

describe('二手回收 / 翻新 / 出售', () => {
  it('收价成色越好越贵，卖价成色越好越贵，且卖出恒高于收价', () => {
    const low = { ...BROKEN, condition: 20 }
    const high = { ...BROKEN, condition: 90 }
    expect(offerPrice(high)).toBeGreaterThan(offerPrice(low))
    const unitLow = buyUsed(low, 3, 0)
    const unitHigh = buyUsed(high, 3, 1)
    expect(resalePrice(unitHigh)).toBeGreaterThan(resalePrice(unitLow))
    // 收进来当天直接转手就有差价（这是这门生意的毛利润度）
    for (const listing of RECYCLE_MARKET) {
      expect(resalePrice(buyUsed(listing, 1))).toBeGreaterThan(offerPrice(listing))
    }
  })

  it('压货贬值：每天 −1.5%，3 天后市值明显缩水，且只贬不涨', () => {
    const unit = buyUsed(OFFICE, 2)
    const after1 = decayValue([unit], 1)[0]
    const after3 = decayValue([unit], 3)[0]
    expect(after1.currentValue).toBeLessThan(unit.currentValue)
    expect(after3.currentValue).toBeLessThan(after1.currentValue)
    const expected = Math.round(OFFICE.marketValue * Math.pow(1 - DAILY_VALUE_LOSS_RATE, 3))
    expect(after3.currentValue).toBe(expected)
    expect(decayValue([], 2).length).toBe(0)
  })

  it('翻新只值当一次：低成色修了划算，高成色修了不划算', () => {
    const rough = buyUsed(BROKEN, 1)
    expect(canRefurbish(rough)).toBe(true)
    const fixed = refurbish(rough)
    expect(fixed.condition).toBe(85)
    expect(fixed.refurbished).toBe(true)
    expect(resalePrice(fixed)).toBeGreaterThan(resalePrice(rough))
    expect(decideBroke(rough)).toBe(true)

    // 已经到 85 成色的机器不再值得修
    const nice = { ...rough, condition: 85 }
    expect(canRefurbish(nice)).toBe(false)
    expect(refurbDecision(nice).worthIt).toBe(false)
  })

  it('翻新成本随市值走：贵的机器修起来更贵', () => {
    const cheap = buyUsed({ ...BROKEN, marketValue: 700, condition: 20 }, 1)
    const pricey = buyUsed({ ...OFFICE, marketValue: 5000, condition: 20 }, 1)
    expect(refurbCost(pricey)).toBeGreaterThan(refurbCost(cheap))
    expect(refurbCost(cheap)).toBe(Math.round(700 * 0.12))
  })
})

function decideBroke(unit: { id: string; listingId: string; name: string; kind: 'pc' | 'phone' | 'gpu'; condition: number; currentValue: number; refurbished: boolean; boughtDay: number }): boolean {
  return refurbDecision(unit as never).worthIt
}

describe('回收接进日循环', () => {
  it('收货扣现金入货架；卖出收现金出货架并计入累计利润', () => {
    const s0 = createDayState(3, 6000, 50, 1)
    const s1 = dayReducer(s0, { type: 'BUY_USED', listingId: 'used-pc-office' })
    const unit = s1.recycleStock[0]
    expect(s1.recycleStock.length).toBe(1)
    expect(s1.cash).toBe(s0.cash - offerPrice(OFFICE))
    expect(unit.currentValue).toBe(OFFICE.marketValue)

    const expectPrice = resalePrice(unit)
    const s2 = dayReducer(s1, { type: 'SELL_USED', unitId: unit.id })
    expect(s2.recycleStock.length).toBe(0)
    expect(s2.cash).toBe(s1.cash + expectPrice)
    expect(s2.totalProfit).toBe(s0.totalProfit + expectPrice)
  })

  it('翻新要先修再卖：现金不够修不了，修过不能重复修', () => {
    const s0 = createDayState(3, 6000, 50, 1)
    const s1 = dayReducer(s0, { type: 'BUY_USED', listingId: 'used-phone-broken' })
    const unit = s1.recycleStock[0]
    const cost = refurbCost(unit)
    const broke = dayReducer({ ...s1, cash: 0 }, { type: 'REFURBISH', unitId: unit.id })
    expect(broke.recycleStock[0].refurbished).toBe(false)

    const fixed = dayReducer(s1, { type: 'REFURBISH', unitId: unit.id })
    expect(fixed.recycleStock[0].condition).toBe(85)
    expect(fixed.cash).toBe(s1.cash - cost)
    const again = dayReducer(fixed, { type: 'REFURBISH', unitId: unit.id })
    expect(again.cash).toBe(fixed.cash)
  })

  it('事件「二手捡漏」收货直接上货架，不走采购价', () => {
    const s0 = createDayState(4, 6000, 50, 1)
    const event = SHOP_EVENTS.find((x) => x.id === 'used-deal')!
    const choice = event.choices.find((c) => c.id === 'buy')!
    const s1 = dayReducer({ ...s0, phase: 'RandomEvent', events: [event] }, { type: 'RESOLVE_EVENT', choiceId: choice.id })
    expect(s1.recycleStock.length).toBe(1)
    expect(s1.recycleStock[0].currentValue).toBe(1400)
    expect(s1.recycleStock[0].condition).toBe(60)
    // 现金只按事件写的 -450 扣，不额外出采购款
    expect(s1.cash).toBe(s0.cash - 450)
    // 通用 stock 计数不再变化（那条路留给「囤货」类事件）
    expect(s1.stockUnits).toBe(s0.stockUnits)
    expect(s1.stock).toBe(s0.stock)
  })

  it('跨天压货：过一天货架市值自动贬值', () => {
    const s0 = createDayState(3, 6000, 50, 1)
    const s1 = dayReducer(s0, { type: 'BUY_USED', listingId: 'used-pc-office' })
    const before = s1.recycleStock[0].currentValue
    const s2 = dayReducer({ ...s1, phase: 'NextDay' }, { type: 'NEXT_DAY' })
    expect(s2.recycleStock[0].currentValue).toBeLessThan(before)
    expect(s2.day).toBe(4)
  })
})
