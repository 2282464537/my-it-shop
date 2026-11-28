import { useMemo } from 'react'
import { ALL_PARTS } from '../../game/inventory'
import { leadTimeDays, canExpedite, purchaseCreditLimit, outstandingPurchase, purchaseCreditGap, purchaseUnitPrice, stockOf, type InboundShipment, type StockMap } from '../../game/inventory'
import type { Part, PartCategory } from '../../data/types'
import styles from './InventoryPanel.module.css'

export interface InventoryPanelProps {
  cash: number
  inventory: StockMap
  inbound: InboundShipment[]
  purchaseArrears?: number
  day: number
  onBuy: (skuId: string, units: number, expedite: boolean) => void
}

const CATEGORY_LABEL: Record<PartCategory, string> = {
  cpu: '处理器',
  gpu: '显卡',
  mb: '主板',
  mem: '内存',
  ssd: '硬盘',
  case: '机箱',
  cooler: '散热',
  psu: '电源',
}

const CATEGORY_ORDER: PartCategory[] = ['cpu', 'gpu', 'mb', 'mem', 'ssd', 'case', 'cooler', 'psu']

/** 采购面板：按品类列出 SKU、库存、在途与交期，直接下单补货 */
export function InventoryPanel({ cash, inventory, inbound, purchaseArrears = 0, day, onBuy }: InventoryPanelProps) {
  const outstanding = outstandingPurchase(inbound, purchaseArrears)
  const limit = purchaseCreditLimit(cash)
  const nextDayDue = inbound.filter((s) => s.arriveDay === day + 1).reduce((sum, s) => sum + (s.dueAmount ?? 0), 0)
  const groups = useMemo(() => {
    return CATEGORY_ORDER.map((category) => {
      const parts = ALL_PARTS.filter((p) => p.category === category)
      const onHand = parts.reduce((n, p) => n + stockOf(inventory, p.id), 0)
      const inTransit = inbound.filter((s) => (ALL_PARTS.find((p) => p.id === s.skuId)?.category ?? '') === category)
      return { category, parts, onHand, inTransit }
    })
  }, [inventory, inbound])

  const inboundFor = (skuId: string) => {
    const rows = inbound.filter((s) => s.skuId === skuId)
    if (rows.length === 0) return ''
    const units = rows.reduce((n, s) => n + s.units, 0)
    const soonest = Math.min(...rows.map((s) => s.arriveDay))
    return '在途 ' + units + '（' + rows.map((s) => '第 ' + s.arriveDay + ' 天到 · 付 ¥' + (s.dueAmount ?? 0)).join('；') + '）'
  }

  return (
    <section className={styles.panel} aria-label="配件库存与补货" data-tutorial="Inventory">
      <header className={styles.head}>
        <h2>配件库存 / 补货</h2>
        <span className={styles.cash}>现金 ¥{cash}</span>
      </header>
      <p className={styles.hint}>到货才付款（账期），在途不计库存费；高端件空仓很正常：先下单等交期，急着交就加急（+12%，早 1 天）。</p>
      <p className={styles.hint}>赊账已用 ¥{outstanding} / 额度 ¥{limit}（现金×60% + ¥2000）· 明日在途应付 ¥{nextDayDue}</p>
      <div className={styles.groups}>
        {groups.map((g) => (
          <details key={g.category} className={styles.group} open={g.onHand > 0 || g.inTransit.length > 0}>
            <summary className={styles.summary}>
              <span>{CATEGORY_LABEL[g.category]}</span>
              <span className={styles.count}>库存 {g.onHand} · 交期 {leadTimeDays(g.category)} 天</span>
            </summary>
            <ul className={styles.list}>
              {g.parts.map((part: Part) => {
                const have = stockOf(inventory, part.id)
                const transit = inboundFor(part.id)
                const price = purchaseUnitPrice(part)
                const rushPrice = purchaseUnitPrice(part, true)
                const canRush = canExpedite(part.category)
                const gap = purchaseCreditGap(cash, outstanding, price)
                const rushGap = purchaseCreditGap(cash, outstanding, rushPrice)
                return (
                  <li key={part.id} className={styles.row}>
                    <div className={styles.nameBox}>
                      <p className={styles.name}>{part.brand} {part.model}</p>
                      <p className={styles.meta}>
                        ¥{price} · 库存 {have}
                        {transit ? ' · ' + transit : ''}
                        {gap > 0 ? ' · 赊账不足，还差 ¥' + gap : ''}
                      </p>
                    </div>
                    <div className={styles.actions}>
                      <button className={styles.buy} disabled={gap > 0} onClick={() => onBuy(part.id, 1, false)}>
                        进 1
                      </button>
                      {canRush && (
                        <button className={styles.rush} disabled={rushGap > 0} onClick={() => onBuy(part.id, 1, true)}>
                          加急 ¥{rushPrice}
                        </button>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          </details>
        ))}
      </div>
    </section>
  )
}
