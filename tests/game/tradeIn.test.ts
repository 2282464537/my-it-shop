import { describe, expect, it } from 'vitest'
import { createDayState, dayReducer } from '../../src/game/dayLoop'
import { refurbCost, resalePrice, type HiddenFault, type RecycledUnit } from '../../src/game/recycle'
import {
  HIDDEN_FAULT_RATES,
  INSPECTION_FEE,
  INSPECTION_MINUTES,
  acceptTradeInOffer,
  applyRefurbish,
  faultRepairCost,
  hiddenSalePenalty,
  inspectSeller,
  inspectionSucceeds,
  realizedSalePrice,
  refurbQuote,
  sellerFloorFor,
  tradeInSellersForDay,
} from '../../src/game/tradeIn'

function unitWithFault(fault: HiddenFault, over: Partial<RecycledUnit> = {}): RecycledUnit {
  return {
    id: 'u-' + fault,
    listingId: 'l-' + fault,
    name: '测试机 ' + fault,
    kind: 'pc',
    condition: 50,
    currentValue: 2000,
    refurbished: false,
    boughtDay: 1,
    hiddenFault: fault,
    ...over,
  }
}

/** 找一台“确实有暗病”且验机结果符合预期的来卖机器 */
function findSeller(wantKnown: boolean) {
  for (let day = 1; day <= 120; day++) {
    for (const seller of tradeInSellersForDay(day, day * 7919 + 17)) {
      if (seller.hiddenFault === 'none') continue
      const inspected = inspectSeller(seller)
      if (inspected.faultKnown === wantKnown) return inspected
    }
  }
  throw new Error('没有找到符合条件的卖家')
}

describe('暗病回收 / 验机', () => {
  it('验机检出率约 80%（1000 个种子）', () => {
    let hit = 0
    for (let i = 0; i < 1000; i++) if (inspectionSucceeds(i * 7919 + 3)) hit++
    const rate = hit / 1000
    expect(rate).toBeGreaterThan(0.75)
    expect(rate).toBeLessThan(0.85)
  })

  it('验机后才显示真实故障；没验机保留未知，没检出仍按无故障', () => {
    const base = tradeInSellersForDay(1, 20261128)[0]
    expect(base.inspected).toBe(false)
    expect(base.faultKnown).toBe(false)

    const known = findSeller(true)
    expect(known.inspected).toBe(true)
    expect(known.faultKnown).toBe(true)
    expect(known.hiddenFault).not.toBe('none')

    const missed = findSeller(false)
    expect(missed.inspected).toBe(true)
    expect(missed.faultKnown).toBe(false)
    // 没检出时故障仍然存在，只是玩家不知道
    expect(missed.hiddenFault).not.toBe('none')
  })

  it('出价低于卖家底价被拒并走人；达到底价才成交入库', () => {
    const seller = tradeInSellersForDay(3)[0]
    expect(seller.sellerFloor).toBe(sellerFloorFor(seller.marketValue, seller.condition))
    const s0 = createDayState(3, 6000, 50, 1)
    const low = dayReducer(s0, { type: 'OFFER_TRADE_IN', sellerId: seller.id, offer: seller.sellerFloor - 1 })
    expect(low.tradeInSellers.some((s) => s.id === seller.id)).toBe(false)
    expect(low.recycleStock.length).toBe(0)
    expect(low.cash).toBe(s0.cash)
    expect(low.tradeInNotice).toContain('走了')

    const deal = dayReducer(s0, { type: 'OFFER_TRADE_IN', sellerId: seller.id, offer: seller.sellerFloor })
    expect(deal.tradeInSellers.some((s) => s.id === seller.id)).toBe(false)
    expect(deal.recycleStock.length).toBe(1)
    expect(deal.cash).toBe(s0.cash - seller.sellerFloor)
    expect(deal.recycleStock[0].hiddenFault).toBe(seller.hiddenFault)
    expect(deal.recycleStock[0].boughtDay).toBe(3)
  })

  it('验机扣 ¥30 + 20 分钟，重复验机不再扣钱', () => {
    const seller = tradeInSellersForDay(5)[0]
    const s0 = createDayState(5, 6000, 50, 1)
    const before = s0.tradeInSellers.find((s) => s.id === seller.id)!
    const s1 = dayReducer(s0, { type: 'INSPECT_TRADE_IN', sellerId: seller.id })
    expect(s1.cash).toBe(s0.cash - INSPECTION_FEE)
    expect(s1.clock).toBe(s0.clock + INSPECTION_MINUTES)
    expect(s1.tradeInSellers.find((s) => s.id === seller.id)!.inspected).toBe(true)
    expect(s1.tradeInNotice).toContain('验机完成')
    const s2 = dayReducer(s1, { type: 'INSPECT_TRADE_IN', sellerId: seller.id })
    expect(s2.cash).toBe(s1.cash)
    expect(s2.clock).toBe(s1.clock)
    expect(before.inspected).toBe(false)
  })

  it('隐藏故障推高翻新成本：小毛病 < 电池 < 屏幕 < 主板，且翻新后故障清掉', () => {
    const minor = faultRepairCost(unitWithFault('minor'))
    const battery = faultRepairCost(unitWithFault('battery'))
    const screen = faultRepairCost(unitWithFault('screen'))
    const board = faultRepairCost(unitWithFault('board'))
    expect(minor).toBeLessThan(battery)
    expect(battery).toBeLessThan(screen)
    expect(screen).toBeLessThan(board)
    expect(board).toBe(Math.round(2000 * HIDDEN_FAULT_RATES.board))

    const unit = unitWithFault('board')
    expect(refurbQuote(unit)).toBe(refurbCost(unit) + board)
    const fixed = applyRefurbish(unit)
    expect(fixed.condition).toBe(85)
    expect(fixed.hiddenFault).toBe('none')
    expect(faultRepairCost(fixed)).toBe(0)
  })

  it('卖出时暗病显形：压价 = 修复成本，现金按实收结算', () => {
    const unit = unitWithFault('screen')
    const penalty = hiddenSalePenalty(unit)
    expect(penalty).toBe(Math.round(2000 * HIDDEN_FAULT_RATES.screen))
    expect(realizedSalePrice(unit)).toBe(resalePrice(unit) - penalty)
    expect(realizedSalePrice(unit)).toBeLessThan(resalePrice(unit))

    const s0 = createDayState(6, 6000, 50, 1)
    const s1 = dayReducer({ ...s0, recycleStock: [unit] }, { type: 'SELL_USED', unitId: unit.id })
    expect(s1.cash).toBe(s0.cash + realizedSalePrice(unit))
    expect(s1.recycleStock.length).toBe(0)
  })

  it('同一种子重复生成同一批卖家；每天 1–3 位', () => {
    const a = tradeInSellersForDay(9, 42)
    const b = tradeInSellersForDay(9, 42)
    expect(a).toEqual(b)
    expect(a.length).toBeGreaterThanOrEqual(1)
    expect(a.length).toBeLessThanOrEqual(3)
    for (const s of a) {
      expect(s.marketValue).toBeGreaterThan(0)
      expect(s.condition).toBeGreaterThanOrEqual(20)
      expect(s.condition).toBeLessThanOrEqual(90)
      expect(s.sellerFloor).toBeGreaterThan(0)
    }
    // 出价函数是纯函数：低于底价返回 null
    expect(acceptTradeInOffer(a[0], a[0].sellerFloor - 1, 9)).toBeNull()
    expect(acceptTradeInOffer(a[0], a[0].sellerFloor, 9)).not.toBeNull()
  })
})
