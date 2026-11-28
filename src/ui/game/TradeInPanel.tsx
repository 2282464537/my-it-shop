import { useState } from 'react'
import styles from './TradeInPanel.module.css'
import { BLIND_BOX_CASH_CAP, HIDDEN_FAULT_LABELS, INSPECTION_FEE, INSPECTION_MINUTES, blindBoxCashCap, canBuyBlindBox, type BlindBoxListing, type TradeInSeller } from '../../game/tradeIn'
import type { RecycledKind } from '../../game/recycle'

export interface TradeInPanelProps {
  cash: number
  sellers: TradeInSeller[]
  blindBoxes: BlindBoxListing[]
  notice?: string
  section?: 'all' | 'sellers' | 'blindboxes'
  onInspect: (sellerId: string) => void
  onOffer: (sellerId: string, offer: number) => void
  onBuyBlind: (boxId: string) => void
}

const KIND_LABEL: Record<RecycledKind, string> = { pc: '整机', phone: '手机', gpu: '显卡' }

export function TradeInPanel({ cash, sellers, blindBoxes, notice, section = 'all', onInspect, onOffer, onBuyBlind }: TradeInPanelProps) {
  const [offers, setOffers] = useState<Record<string, string>>({})
  const showSellers = section !== 'blindboxes'
  const showBlind = section !== 'sellers'

  return (
    <section className={styles.panel} aria-label="来卖二手 / 盲盒 / 验机" data-tutorial="TradeIn">
      <header className={styles.head}>
        <h2>{section === 'blindboxes' ? '赌坏机（盲盒）' : '来卖二手 / 验机'}</h2>
        <span className={styles.cash}>现金 ¥{cash}</span>
      </header>
      {showSellers && (
        <p className={styles.hint}>
          卖家不会主动说暗病。花 ¥{INSPECTION_FEE} + {INSPECTION_MINUTES} 分钟验机，80% 能查出真实故障；没验或没检出，就按“无故障”赌一把。出价低于卖家底价，人会直接走。
        </p>
      )}
      {notice && <p className={styles.notice}>{notice}</p>}
      {showSellers && (
        sellers.length === 0 ? (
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
        )
      )}

      {showBlind && (
        <>
          {section !== 'blindboxes' && (
            <h3 className={styles.subhead}>赌坏机（盲盒）<span>单台 ≤ 现金 {Math.round(BLIND_BOX_CASH_CAP * 100)}%（今天 ¥{blindBoxCashCap(cash)}）</span></h3>
          )}
          <p className={styles.hint}>只标型号与外观，不标故障。价格是同型号正常二手的 25%–45%，单台 ≤ 现金 {Math.round(BLIND_BOX_CASH_CAP * 100)}%（今天 ¥{blindBoxCashCap(cash)}）；开出主板/报废就认栽，修好可走卖货渠道，修不好拖去拆件。</p>
          {blindBoxes.length === 0 ? (
            <p className={styles.empty}>今天的盲盒机被挑完了。</p>
          ) : (
            <ul className={styles.list}>
              {blindBoxes.map((box) => {
                const affordable = canBuyBlindBox(box, cash)
                return (
                  <li key={box.id} className={styles.row}>
                    <div className={styles.info}>
                      <p className={styles.name}>盲盒机 · {box.name}</p>
                      <p className={styles.meta}>{KIND_LABEL[box.kind]} · 外观成色 {box.condition} · 故障未知</p>
                      <p className={styles.note}>{box.note}</p>
                    </div>
                    <div className={styles.actions}>
                      <button className={styles.blindBuy} disabled={!affordable} onClick={() => onBuyBlind(box.id)}>
                        收 ¥{box.price}
                      </button>
                      {!affordable && <span className={styles.capNote}>{box.price > blindBoxCashCap(cash) ? '超出 30% 上限' : '现金不够'}</span>}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}
    </section>
  )
}
