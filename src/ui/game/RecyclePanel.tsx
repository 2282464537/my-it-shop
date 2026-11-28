import styles from './RecyclePanel.module.css'
import { RECYCLE_MARKET, canRefurbish, offerPrice, refurbCost, refurbDecision, resalePrice, type RecycledUnit } from '../../game/recycle'

export interface RecyclePanelProps {
  cash: number
  stock: RecycledUnit[]
  onBuy: (listingId: string) => void
  onRefurbish: (unitId: string) => void
  onSell: (unitId: string) => void
}

const KIND_LABEL: Record<string, string> = { pc: '整机', phone: '手机', gpu: '显卡' }

export function RecyclePanel({ cash, stock, onBuy, onRefurbish, onSell }: RecyclePanelProps) {
  return (
    <section className={styles.panel} aria-label="二手回收与翻新" data-tutorial="Recycle">
      <header className={styles.head}>
        <h2>二手回收 / 翻新 / 出售</h2>
        <span className={styles.cash}>货架 {stock.length} 件</span>
      </header>
      <p className={styles.hint}>
        收价按成色压到市价的 34%–50%，卖出拿 55%–90%；每天压货贬值 1.5%。翻新能把成色拉到 85，只值当修"成色差"的机器；当天收当天卖可赚周转差价（建议每周 2 台）。
      </p>

      {stock.length > 0 && (
        <ul className={styles.list}>
          {stock.map((u) => {
            const decision = refurbDecision(u)
            return (
              <li key={u.id} className={styles.row}>
                <div className={styles.info}>
                  <p className={styles.name}>{u.name}</p>
                  <p className={styles.meta}>
                    {KIND_LABEL[u.kind]} · 成色 {u.condition} · 市值 ¥{u.currentValue} · 可卖 ¥{resalePrice(u)}
                  </p>
                  <p className={decision.worthIt ? styles.good : styles.note}>{decision.note}</p>
                </div>
                <div className={styles.actions}>
                  {canRefurbish(u) && (
                    <button className={styles.refurb} disabled={cash < refurbCost(u)} onClick={() => onRefurbish(u.id)}>
                      翻新 ¥{refurbCost(u)}
                    </button>
                  )}
                  <button className={styles.sell} onClick={() => onSell(u.id)}>
                    卖 ¥{resalePrice(u)}
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <ul className={styles.list}>
        {RECYCLE_MARKET.map((l) => (
          <li key={l.id} className={styles.row}>
            <div className={styles.info}>
              <p className={styles.name}>{l.name}</p>
              <p className={styles.meta}>
                成色 {l.condition} · 行情 ¥{l.marketValue} · 收价 ¥{offerPrice(l)} · 预估可卖 ¥{resalePrice({
                  id: l.id, listingId: l.id, name: l.name, kind: l.kind, condition: l.condition,
                  currentValue: l.marketValue, refurbished: false, boughtDay: 0,
                })}
              </p>
              <p className={styles.note}>{l.note}</p>
            </div>
            <button className={styles.buy} disabled={cash < offerPrice(l)} onClick={() => onBuy(l.id)}>
              收 ¥{offerPrice(l)}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
