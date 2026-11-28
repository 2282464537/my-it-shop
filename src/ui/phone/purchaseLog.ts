/**
 * 采购 App 的纯逻辑（T24）：物流状态文案 / 运单号 / 下单预估 / 额度快照。
 *
 * 所有价格、交期、额度都调用第 3 批 src/game/inventory.ts 的既有函数，
 * UI 不重算规则；下单本身仍走 dayReducer 的 BUY_SKU。
 */
import { canExpedite, leadTimeDays, outstandingPurchase, purchaseCreditLimit, purchaseUnitPrice, type InboundShipment } from '../../game/inventory'
import type { Part } from '../../data/types'

export type ShipmentStatus = '已下单' | '运输中' | '明天到' | '已到货'

/** 物流状态文案：距到货 0 天=已到货，1 天=明天到，2 天=运输中，≥3 天=已下单 */
export function shipmentStatusLabel(day: number, arriveDay: number): ShipmentStatus {
  const remain = Math.floor(arriveDay) - Math.floor(day)
  if (remain <= 0) return '已到货'
  if (remain === 1) return '明天到'
  if (remain === 2) return '运输中'
  return '已下单'
}

/** 运单号：确定性生成（同输入永远同号），形如 SF1128-003 */
export function shipmentTrackingNo(arriveDay: number, index: number): string {
  const datePart = 1127 + Math.max(1, Math.floor(arriveDay))
  return 'SF' + datePart + '-' + String(Math.max(0, Math.floor(index)) + 1).padStart(3, '0')
}

/** 下单数量限制 1–5 */
export function clampQuantity(units: number): number {
  return Math.min(5, Math.max(1, Math.floor(units) || 1))
}

export interface PurchaseEstimate {
  units: number
  expedited: boolean
  unitPrice: number
  total: number
  arriveDay: number
  /** 「预计第 N 天到货」 */
  arrivalLabel: string
  /** 「届时应付 ¥X」 */
  dueLabel: string
}

/** 下单前预估：价格用 purchaseUnitPrice，交期用 leadTimeDays（与 BUY_SKU 同一套规则） */
export function purchaseEstimate(day: number, part: Part, units: number, expedite: boolean): PurchaseEstimate {
  const qty = clampQuantity(units)
  const expedited = !!expedite && canExpedite(part.category)
  const unitPrice = purchaseUnitPrice(part, expedited)
  const total = unitPrice * qty
  const arriveDay = Math.floor(day) + leadTimeDays(part.category, expedited)
  return {
    units: qty,
    expedited,
    unitPrice,
    total,
    arriveDay,
    arrivalLabel: '预计第 ' + arriveDay + ' 天到货',
    dueLabel: '届时应付 ¥' + total,
  }
}

export interface CreditSnapshot {
  /** 赊账额度（现金×60% + ¥2000） */
  limit: number
  /** 未付款在途合计（不含已到货欠款） */
  inboundTotal: number
  /** 额度已用（未付款在途 + 采购欠款） */
  outstanding: number
  /** 额度剩余 */
  remaining: number
}

export function creditSnapshot(cash: number, inbound: InboundShipment[], purchaseArrears = 0): CreditSnapshot {
  const limit = purchaseCreditLimit(cash)
  const inboundTotal = outstandingPurchase(inbound, 0)
  const outstanding = outstandingPurchase(inbound, purchaseArrears)
  return { limit, inboundTotal, outstanding, remaining: Math.max(0, limit - outstanding) }
}

/** 物流页稳定排序：先到货日，再 SKU，再加急 */
export function sortShipments(inbound: InboundShipment[]): InboundShipment[] {
  return [...inbound].sort((a, b) =>
    a.arriveDay - b.arriveDay ||
    a.skuId.localeCompare(b.skuId) ||
    Number(!!a.expedited) - Number(!!b.expedited),
  )
}
