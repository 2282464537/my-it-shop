import { describe, expect, it } from 'vitest'
import type { RecycledUnit } from '../../src/game/recycle'
import { channelSamples, matchRetailBuyer, retailBuyersForDay } from '../../src/game/fleamarket'

const unit: RecycledUnit = { id: 'u1', listingId: 'used-pc-office', name: '二手办公整机', kind: 'pc', condition: 60, currentValue: 1500, refurbished: false, boughtDay: 1 }

describe('店内二手零售（T17）', () => {
  it('买家 0–2 位、匹配成交、闲鱼期望更高且方差更大', () => {
    for (let d = 1; d <= 20; d++) expect(retailBuyersForDay(d).length).toBeLessThanOrEqual(2)
    expect(matchRetailBuyer(unit, { id: 'b', kind: 'pc', budget: 1000, minCondition: 50, day: 1 }).price).toBe(975)
    const s = channelSamples(unit, 20)
    expect(s.fleaMean).toBeGreaterThan(s.storeMean * 1.15)
    expect(s.fleaMean).toBeLessThan(s.storeMean * 1.25)
    expect(s.fleaVar).toBeGreaterThan(s.storeVar)
  })
})
