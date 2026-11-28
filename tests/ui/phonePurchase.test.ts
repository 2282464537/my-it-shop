import { describe, expect, it } from 'vitest'
import { createDayState, dayReducer } from '../../src/game/dayLoop'
import { ALL_PARTS, purchaseUnitPrice, leadTimeDays } from '../../src/game/inventory'
import {
  clampQuantity,
  creditSnapshot,
  purchaseEstimate,
  shipmentStatusLabel,
  shipmentTrackingNo,
  sortShipments,
} from '../../src/ui/phone/purchaseLog'

const gpu = ALL_PARTS.find((p) => p.category === 'gpu')!
const mem = ALL_PARTS.find((p) => p.category === 'mem')!

describe('采购 App 纯逻辑（T24）', () => {
  it('物流状态文案：已下单 / 运输中 / 明天到 / 已到货', () => {
    expect(shipmentStatusLabel(3, 6)).toBe('已下单')
    expect(shipmentStatusLabel(3, 5)).toBe('运输中')
    expect(shipmentStatusLabel(3, 4)).toBe('明天到')
    expect(shipmentStatusLabel(3, 3)).toBe('已到货')
    expect(shipmentStatusLabel(3, 2)).toBe('已到货')
  })

  it('运单号确定性生成，同输入同号，格式 SF1128-003', () => {
    expect(shipmentTrackingNo(1, 2)).toBe('SF1128-003')
    expect(shipmentTrackingNo(1, 2)).toBe(shipmentTrackingNo(1, 2))
    expect(shipmentTrackingNo(4, 0)).toBe('SF1131-001')
    expect(shipmentTrackingNo(1, 2)).not.toBe(shipmentTrackingNo(1, 3))
  })

  it('下单预估与第 3 批的 purchaseUnitPrice / leadTimeDays 完全一致', () => {
    const est = purchaseEstimate(2, gpu, 3, false)
    expect(est.unitPrice).toBe(purchaseUnitPrice(gpu, false))
    expect(est.total).toBe(purchaseUnitPrice(gpu, false) * 3)
    expect(est.arriveDay).toBe(2 + leadTimeDays('gpu', false))
    expect(est.arrivalLabel).toBe('预计第 5 天到货')
    expect(est.dueLabel).toBe('届时应付 ¥' + est.total)

    const rush = purchaseEstimate(2, gpu, 1, true)
    expect(rush.unitPrice).toBe(purchaseUnitPrice(gpu, true))
    expect(rush.arriveDay).toBe(2 + leadTimeDays('gpu', true))
  })

  it('数量限制 1–5', () => {
    expect(clampQuantity(0)).toBe(1)
    expect(clampQuantity(9)).toBe(5)
    expect(clampQuantity(3)).toBe(3)
  })

  it('额度快照用第 3 批口径：额度=现金×60%+2000，未付款在途合计不含欠款', () => {
    const snap = creditSnapshot(10000, [{ skuId: 'gpu-x', units: 1, arriveDay: 3, dueAmount: 1000 }], 500)
    expect(snap.limit).toBe(8000)
    expect(snap.inboundTotal).toBe(1000)
    expect(snap.outstanding).toBe(1500)
    expect(snap.remaining).toBe(6500)
  })

  it('BUY_SKU 落库金额 / 到货日与 App 的预估一致（UI 不另算）', () => {
    const base = createDayState(1, 20000, 52, 1)
    const est = purchaseEstimate(base.day, mem, 2, false)
    const next = dayReducer(base, { type: 'BUY_SKU', skuId: mem.id, units: 2, expedite: false })
    expect(next.inbound).toHaveLength(1)
    expect(next.inbound[0].dueAmount).toBe(est.total)
    expect(next.inbound[0].arriveDay).toBe(est.arriveDay)
    expect(next.cash).toBe(base.cash)
  })

  it('物流列表稳定排序：先到货日，再 SKU', () => {
    const sorted = sortShipments([
      { skuId: 'b', units: 1, arriveDay: 5, dueAmount: 100 },
      { skuId: 'c', units: 1, arriveDay: 3, dueAmount: 100 },
      { skuId: 'a', units: 1, arriveDay: 5, dueAmount: 100 },
    ])
    expect(sorted.map((s) => s.skuId)).toEqual(['c', 'a', 'b'])
  })
})
