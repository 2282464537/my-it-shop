import { describe, expect, it } from 'vitest'
import { createDayState, dayReducer, settleFixedCosts } from '../../src/game/dayLoop'
import { GPUS } from '../../src/data/parts'
import { addShipment, outstandingPurchase, purchaseCreditGap, purchaseCreditLimit } from '../../src/game/inventory'

const gpu = GPUS.find((p) => p.price > 3000)!

describe('采购赊账护栏（T10）', () => {
  it('超额下单被拒，且不动现金/在途', () => {
    const s0 = createDayState(3, 1000, 50, 1) // 额度 1000×0.6+2000 = 2600
    expect(purchaseCreditLimit(1000)).toBe(2600)
    expect(purchaseCreditGap(1000, 0, gpu.price)).toBeGreaterThan(0)
    const s1 = dayReducer(s0, { type: 'BUY_SKU', skuId: gpu.id, units: 1 })
    expect(s1.inbound).toEqual([])
    expect(s1.cash).toBe(s0.cash)
  })

  it('额度只算未付款在途 + 已到货采购欠款', () => {
    const inbound = addShipment([], { skuId: gpu.id, units: 1, arriveDay: 5, dueAmount: 1200 })
    expect(outstandingPurchase(inbound, 300)).toBe(1500)
    expect(purchaseCreditGap(2000, 1500, 600)).toBe(0) // 额度 3200，余额够
  })

  it('到货现金不足：purchaseArrears 单列、口碑 −1、应付有记录', () => {
    const s0 = createDayState(3, 1000, 50, 1)
    const inbound = addShipment([], { skuId: gpu.id, units: 1, arriveDay: 4, dueAmount: 5000 })
    const s1 = dayReducer({ ...s0, inbound }, { type: 'NEXT_DAY' })
    expect(s1.cash).toBe(0)
    expect(s1.purchaseArrears).toBe(4000)
    expect(s1.arrears).toBe(4000)
    expect(s1.reputation).toBe(49)
    expect(s1.lastArrivalDue).toBe(5000)
    expect(s1.lastArrivalShortfall).toBe(4000)
  })

  it('日报把采购欠款 / 房租工资欠款拆两栏', () => {
    const s = createDayState(6, 500, 50, 1)
    const after = settleFixedCosts({ ...s, arrears: 500, purchaseArrears: 300, phase: 'DayEndReport' })
    expect(after.lastCosts?.purchaseArrears).toBe(300)
    expect(after.lastCosts?.rentArrears).toBe(200)
    expect((after.lastCosts?.purchaseArrears ?? 0) + (after.lastCosts?.rentArrears ?? 0)).toBe(after.lastCosts?.arrears)
  })
})
