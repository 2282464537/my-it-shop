import { useState } from 'react'
import styles from './TradeInPanel.module.css'
import { HIDDEN_FAULT_LABELS, INSPECTION_FEE, INSPECTION_MINUTES, type TradeInSeller } from '../../game/tradeIn'
import type { RecycledKind } from '../../game/recycle'

export interface TradeInPanelProps {
  cash: number
  sellers: TradeInSeller[]
  notice?: string
  onInspect: (sellerId: string) => void
  onOffer: (sellerId: string, offer: number) => void
}

const KIND_LABEL: Record<RecycledKind, string> = { pc: '整机', phone: '手机', gpu: '显卡' }

export function TradeInPanel({ cash, sellers, notice, onInspect, onOffer }: TradeInPanelProps) {
  const [offers, setOffers] = useState<Record<string, string>>({})

  return (
    <section className={styles.panel} aria-label="来卖二手与验机" data-tutorial="TradeIn">
      <header className={styles.head}>
        <h2>来卖二手 / 验机</h2>
        <span className={styles.cash}>现金 ¥{cash}</span>
      </header>
      <p className={styles.hint}>
        卖家不会主动说暗病。花 ¥{INSPECTION_FEE} + {INSPECTION_MINUTES} 分钟验机，80% 能查出真实故障；没验或没检出，就按“无故障”赌一把。出价低于卖家底价，人会直接走。
      </p>
      {notice && <p className={styles.notice}>{notice}</p>}
      {sellers.length === 0 ? (
        <p className={styles.empty}>今天没人来卖二手，明天再来看看。</p>
      ) : (
        <ul className={styles.list}>
          {sellers.map((seller) => {
            const inspected = seller.inspected
            const faultText = inspected
              ? seller.faultKnown
                ? HIDDEN_FAULT_LABELS[seller.hiddenFault]
                : '未检出异常（仍有暗病风险）'
              : '未验机 · 暗病未知'
            const faultClass = inspected && seller.faultKnown && seller.hiddenFault !== 'none' ? styles.bad : inspected && seller.faultKnown ? styles.good : styles.unknown
            const offerValue = offers[seller.id] ?? ''
            return (
              <li key={seller.id} className={styles.row}>
                <div className={styles.info}>
                  <p className={styles.name}>{seller.name} 的 {seller.model}</p>
                  <p className={styles.meta}>
                    {KIND_LABEL[seller.kind]} · 外观成色 {seller.condition} · 卖家底价未知
                  </p>
                  <p className={faultClass}>{faultText}</p>
                  <p className={styles.note}>{seller.note}</p>
                </div>
                <div className={styles.actions}>
                  {!inspected && (
                    <button className={styles.inspect} disabled={cash < INSPECTION_FEE} onClick={() => onInspect(seller.id)}>
                      验机 ¥{INSPECTION_FEE} · {INSPECTION_MINUTES}min
                    </button>
                  )}
                  <div className={styles.offerRow}>
                    <input
                      className={styles.offerInput}
                      inputMode="numeric"
                      placeholder="出价"
                      aria-label={'给' + seller.name + '出价'}
                      value={offerValue}
                      onChange={(e) => setOffers((prev) => ({ ...prev, [seller.id]: e.target.value }))}
                    />
                    <button
                      className={styles.offer}
                      onClick={() => {
                        const value = Math.floor(Number(offerValue))
                        if (!Number.isFinite(value) || value <= 0) return
                        onOffer(seller.id, value)
                        setOffers((prev) => ({ ...prev, [seller.id]: '' }))
                      }}
                    >
                      出价
                    </button>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
