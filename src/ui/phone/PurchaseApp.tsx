import { useMemo, useState } from 'react'
import { ALL_PARTS, canExpedite, leadTimeDays, partById, purchaseCreditGap, purchaseUnitPrice, stockOf, type InboundShipment, type StockMap } from '../../game/inventory'
import type { Part, PartCategory } from '../../data/types'
import { ShopScreen, type ShopItem } from '../game/ShopScreen'
import { clampQuantity, creditSnapshot, purchaseEstimate, shipmentStatusLabel, shipmentTrackingNo, sortShipments } from './purchaseLog'
import styles from './PurchaseApp.module.css'

export interface PurchaseAppProps {
  day: number
  cash: number
  inventory: StockMap
  inbound: InboundShipment[]
  purchaseArrears?: number
  onBuy: (skuId: string, units: number, expedite: boolean) => void
  /** 店铺升级（复用第 2 批 ShopScreen） */
  shopItems?: ShopItem[]
  shopMessage?: string
  onBuyUpgrade?: (id: string, price: number) => void
  /** 截图/演示用：直接打开某一页，不入档 */
  initialTab?: Tab
}

const CATEGORY_LABEL: Record<PartCategory, string> = {
  gpu: '显卡',
  cpu: 'CPU',
  mb: '主板',
  mem: '内存',
  ssd: '硬盘',
  psu: '电源',
  case: '机箱',
  cooler: '散热',
}

const CATEGORY_ORDER: PartCategory[] = ['gpu', 'cpu', 'mb', 'mem', 'ssd', 'psu', 'case', 'cooler']

type Tab = 'goods' | 'logistics' | 'upgrade'

/** 采购 App（T24）：商品 → 下单 → 物流；下单只 dispatch BUY_SKU，价格/额度不在这里重算 */
export function PurchaseApp({ day, cash, inventory, inbound, purchaseArrears = 0, onBuy, shopItems, shopMessage, onBuyUpgrade, initialTab = 'goods' }: PurchaseAppProps) {
  const [tab, setTab] = useState<Tab>(initialTab)
  const [selected, setSelected] = useState<string | null>(null)
  const [units, setUnits] = useState(1)
  const [expedite, setExpedite] = useState(false)

  const credit = creditSnapshot(cash, inbound, purchaseArrears)
  const shipments = useMemo(() => sortShipments(inbound), [inbound])
  const groups = useMemo(
    () => CATEGORY_ORDER.map((category) => ({ category, parts: ALL_PARTS.filter((p) => p.category === category) })),
    [],
  )

  const pick = (part: Part) => {
    if (selected === part.id) { setSelected(null); return }
    setSelected(part.id)
    setUnits(1)
    setExpedite(false)
  }

  return (
    <div className={styles.root}>
      <div className={styles.stats}>
        <div className={styles.stat}><span>未付款在途合计</span><b>¥{credit.inboundTotal}</b></div>
        <div className={styles.stat}><span>赊账额度剩余</span><b>¥{credit.remaining}</b></div>
        <p className={styles.statNote}>已用 ¥{credit.outstanding} / 额度 ¥{credit.limit}（现金×60% + ¥2000）</p>
      </div>

      <div className={styles.tabs} role="tablist" aria-label="采购 App 页面">
        <button role="tab" aria-selected={tab === 'goods'} className={tab === 'goods' ? styles.tabOn : styles.tab} onClick={() => setTab('goods')}>商品</button>
        <button role="tab" aria-selected={tab === 'logistics'} className={tab === 'logistics' ? styles.tabOn : styles.tab} onClick={() => setTab('logistics')}>物流</button>
        <button role="tab" aria-selected={tab === 'upgrade'} className={tab === 'upgrade' ? styles.tabOn : styles.tab} onClick={() => setTab('upgrade')}>店铺</button>
      </div>

      <div className={styles.scroll}>
        {tab === 'goods' && (
          <div className={styles.groups}>
            {groups.map((group) => {
              const onHand = group.parts.reduce((n, p) => n + stockOf(inventory, p.id), 0)
              const inTransit = group.parts.some((p) => inbound.some((s) => s.skuId === p.id))
              return (
                <details key={group.category} className={styles.group} open={onHand > 0 || inTransit}>
                  <summary className={styles.summary}>
                    <span>{CATEGORY_LABEL[group.category]}</span>
                    <span className={styles.summaryMeta}>库存 {onHand} · 交期 {leadTimeDays(group.category)} 天</span>
                  </summary>
                  <ul className={styles.list}>
                    {group.parts.map((part) => {
                      const price = purchaseUnitPrice(part)
                      const rush = purchaseUnitPrice(part, true)
                      const have = stockOf(inventory, part.id)
                      const gap = purchaseCreditGap(cash, credit.outstanding, purchaseEstimate(day, part, units, expedite).total)
                      const chosen = selected === part.id
                      const estimate = purchaseEstimate(day, part, units, expedite)
                      return (
                        <li key={part.id} className={styles.item}>
                          <button className={chosen ? styles.rowOn : styles.row} onClick={() => pick(part)} aria-expanded={chosen}>
                            <span className={styles.model}>{part.brand} {part.model}</span>
                            <span className={styles.meta}>
                              现价 ¥{price} · 交期 {leadTimeDays(part.category)} 天 · 加急 ¥{rush} · 库存 {have > 0 ? '有 ' + have : '无'}
                            </span>
                          </button>

                          {chosen && (
                            <div className={styles.order}>
                              <div className={styles.orderRow}>
                                <label className={styles.qtyLabel}>
                                  数量
                                  <select value={units} onChange={(e) => setUnits(clampQuantity(Number(e.target.value)))}>
                                    {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
                                  </select>
                                </label>
                                {canExpedite(part.category) && (
                                  <label className={styles.check}>
                                    <input type="checkbox" checked={expedite} onChange={(e) => setExpedite(e.target.checked)} />
                                    加急（+12%，早 1 天）
                                  </label>
                                )}
                              </div>
                              <p className={styles.estimate}>{estimate.arrivalLabel}</p>
                              <p className={styles.estimate}>{estimate.dueLabel}</p>
                              {gap > 0 && <p className={styles.warn}>赊账不足，还差 ¥{gap}</p>}
                              <button
                                className={styles.buy}
                                disabled={gap > 0}
                                onClick={() => {
                                  onBuy(part.id, estimate.units, estimate.expedited)
                                  setSelected(null)
                                }}
                              >
                                {gap > 0 ? '额度不够，下不了单' : '下单'}
                              </button>
                            </div>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                </details>
              )
            })}
          </div>
        )}

        {tab === 'upgrade' && (
          shopItems && onBuyUpgrade ? (
            <ShopScreen compact cash={cash} items={shopItems} message={shopMessage} onBuy={onBuyUpgrade} />
          ) : (
            <p className={styles.empty}>店铺升级暂不可用。</p>
          )
        )}

        {tab === 'logistics' && (
          shipments.length === 0 ? (
            <p className={styles.empty}>暂无在途 · 去「商品」页下一单，快递会显示在这里。</p>
          ) : (
            <ul className={styles.shipList}>
              {shipments.map((ship, index) => {
                const part = partById(ship.skuId)
                const status = shipmentStatusLabel(day, ship.arriveDay)
                return (
                  <li key={ship.skuId + '-' + ship.arriveDay + '-' + index} className={styles.ship}>
                    <div className={styles.shipTop}>
                      <b>{shipmentTrackingNo(ship.arriveDay, index)}</b>
                      <span className={status === '明天到' ? styles.statusSoon : status === '已到货' ? styles.statusDone : styles.status}>{status}</span>
                    </div>
                    <p className={styles.shipLine}>{part ? part.brand + ' ' + part.model : ship.skuId} × {ship.units}{ship.expedited ? ' · 加急' : ''}</p>
                    <p className={styles.shipMeta}>到货日 第 {ship.arriveDay} 天 · 应付 ¥{ship.dueAmount ?? 0}</p>
                  </li>
                )
              })}
            </ul>
          )
        )}
      </div>
    </div>
  )
}
