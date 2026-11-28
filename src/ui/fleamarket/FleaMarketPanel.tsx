import { useState } from 'react'
import type { RecycledUnit } from '../../game/recycle'
import {
  buyerForListing, counterOffer, knifeAmount, knifeRoll, matchRetailBuyer,
  referencePrice, resolveCourt, type BuyerOffer, type FleaState, type Listing, type RetailBuyer,
} from '../../game/fleamarket'
import styles from './FleaMarketPanel.module.css'

export interface FleaMarketPanelProps {
  flea: FleaState
  recycleStock: RecycledUnit[]
  retailBuyers: RetailBuyer[]
  day: number
  cash: number
  onList: (unitId: string, askPrice: number) => void
  onPhoto: (listingId: string) => void
  onChange: (flea: FleaState) => void
  onSold: (listingId: string, income: number) => void
  onRetailSold: (buyerId: string, unitId: string, price: number) => void
  /** 手机 / 电脑小窗口内使用：单列布局、不设最大高度 */
  compact?: boolean
}

/** 闲鱼独立组件（第 6 批可整体塞进手机 App 外壳，不依赖采购页布局） */
export function FleaMarketPanel({ flea, recycleStock, retailBuyers, day, cash, onList, onPhoto, onChange, onSold, onRetailSold, compact = false }: FleaMarketPanelProps) {
  const [unitId, setUnitId] = useState('')
  const unit = recycleStock.find((u) => u.id === unitId) ?? recycleStock[0]
  const [ask, setAsk] = useState(() => (unit ? referencePrice(unit.currentValue, unit.condition) : 0))
  const [pending, setPending] = useState<{ listing: Listing; offer: BuyerOffer; price: number; knife: number } | null>(null)
  const [note, setNote] = useState('')

  const active = flea.listings.filter((l) => l.status === 'active')
  const sold = flea.listings.filter((l) => l.status === 'sold')

  const patchListing = (id: string, patch: Partial<Listing>) => {
    onChange({ ...flea, listings: flea.listings.map((l) => (l.id === id ? { ...l, ...patch } : l)) })
  }
  const accept = (listing: Listing, offer: BuyerOffer) => {
    const price = offer.price
    if (knifeRoll(listing, offer.buyer, day, price)) {
      setPending({ listing, offer, price, knife: knifeAmount(price, offer.buyer) })
      setNote('买家申请「到手刀」：' + (offer.buyer.kind === 'shop' ? '鱼小铺' : '个人买家') + '，刀 ¥' + knifeAmount(price, offer.buyer))
      return
    }
    onSold(listing.id, price)
  }
  const goCourt = () => {
    if (!pending) return
    const { result, nextExp } = resolveCourt(pending.listing, pending.price, pending.offer.buyer, day, flea.courtExp)
    onChange({ ...flea, courtExp: nextExp, lastCourt: result })
    onSold(pending.listing.id, result.won ? pending.price : pending.price - result.payout)
    setNote(result.won ? '小法庭判你赢，不赔。' : '小法庭判你输，赔 ¥' + result.payout + '，经验 +1。')
    setPending(null)
  }

  return (
    <section className={compact ? styles.panel + ' ' + styles.compact : styles.panel} aria-label="闲鱼二手市场" data-tutorial="FleaMarket">
      <header className={styles.head}><h2>闲鱼 / 二手零售</h2><span className={styles.cash}>现金 ¥{cash} · 小法庭经验 {flea.courtExp}/15</span></header>
      <div className={styles.grid}>
        <div className={styles.box}>
          <h3>上架（免费，占货架）</h3>
          {recycleStock.length === 0 && <p className={styles.muted}>货架是空的，先去回收页收货。</p>}
          {unit && (
            <>
              <select value={unit.id} onChange={(e) => { const u = recycleStock.find((x) => x.id === e.target.value); setUnitId(e.target.value); if (u) setAsk(referencePrice(u.currentValue, u.condition)) }}>
                {recycleStock.map((u) => <option key={u.id} value={u.id}>{u.name} · 成色 {u.condition} · 市值 ¥{u.currentValue}</option>)}
              </select>
              <p className={styles.muted}>参考价 ¥{referencePrice(unit.currentValue, unit.condition)}（市值 × 成色系数）</p>
              <label className={styles.rowLabel}>挂价 <input type="number" value={ask} onChange={(e) => setAsk(Number(e.target.value))} /></label>
              <button className={styles.primary} onClick={() => { onList(unit.id, ask); setNote('已上架。') }}>上架到闲鱼</button>
            </>
          )}
        </div>
        <div className={styles.box}>
          <h3>在售 {active.length} 台</h3>
          {active.length === 0 && <p className={styles.muted}>没有在售商品。</p>}
          {active.map((l) => {
            const offer = l.offer ?? (() => { const b = buyerForListing(l, day); return b ? { buyer: b, price: b.budget, rounds: 1, day } : null })()
            return (
              <div key={l.id} className={styles.listing}>
                <b>{l.name}</b><span>挂价 ¥{l.askPrice} · 成色 {l.condition}</span>
                <div className={styles.protect}>
                  <button className={styles.small} onClick={() => onPhoto(l.id)} disabled={l.photo}>拍照留证 ¥20{l.photo ? ' ✓' : ''}</button>
                  <select value={l.description} onChange={(e) => patchListing(l.id, { description: e.target.value as Listing['description'] })}>
                    <option value="truthful">如实描述</option><option value="vague">模糊描述</option><option value="glossy">美化描述</option>
                  </select>
                  <label><input type="checkbox" checked={l.personOnly} onChange={(e) => patchListing(l.id, { personOnly: e.target.checked })} />只接个人</label>
                </div>
                {!offer && <p className={styles.muted}>今天没有买家询价。</p>}
                {offer && (
                  <div className={styles.offer}>
                    <p>{offer.buyer.kind === 'shop' ? '鱼小铺' : '个人买家'} · 信用 {offer.buyer.credit} · 出价 ¥{offer.price}（预算 ¥{offer.buyer.budget}）</p>
                    <div className={styles.actions}>
                      <button className={styles.primary} onClick={() => accept(l, offer)}>答应 ¥{offer.price}</button>
                      <button className={styles.small} onClick={() => { const r = counterOffer(l, offer); if (r.lost) { setNote('买家嫌贵走了。'); patchListing(l.id, { offer: undefined }) } else if (r.offer) { patchListing(l.id, { offer: r.offer }); setNote('还价到 ¥' + r.offer.price) } }}>还价 +5%</button>
                      <button className={styles.ghost} onClick={() => { patchListing(l.id, { offer: undefined }); setNote('已拉黑该买家。') }}>拉黑</button>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
          {note && <p className={styles.warn}>{note}</p>}
          {pending && (
            <div className={styles.court}>
              <p>到手刀 ¥{pending.knife}（成交 ¥{pending.price}）</p>
              <div className={styles.actions}>
                <button className={styles.small} onClick={() => { onSold(pending.listing.id, pending.price - pending.knife); setPending(null); setNote('认了，扣刀价。') }}>认了</button>
                <button className={styles.primary} onClick={goCourt}>上小法庭</button>
              </div>
            </div>
          )}
          {flea.lastCourt && <p className={styles.muted}>上次小法庭：{flea.lastCourt.won ? '赢' : '输'} · 证据 {flea.lastCourt.evidence}/3 · 胜率 {Math.round(flea.lastCourt.winRate * 100)}%</p>}
        </div>
        <div className={styles.box}>
          <h3>店内零售（今天 {retailBuyers.length} 位买货顾客）</h3>
          {retailBuyers.length === 0 && <p className={styles.muted}>今天没有买货顾客。</p>}
          {retailBuyers.map((b) => {
            const match = recycleStock.map((u) => ({ u, m: matchRetailBuyer(u, b) })).find((x) => x.m.ok)
            return (
              <div key={b.id} className={styles.buyer}>
                <b>{b.kind === 'pc' ? '要整机' : '要手机'}</b><span>预算 ¥{b.budget} · 成色 ≥{b.minCondition}</span>
                {match ? (
                  <button className={styles.primary} onClick={() => onRetailSold(b.id, match.u.id, match.m.price)}>卖 {match.u.name} ¥{match.m.price}</button>
                ) : <span className={styles.muted}>没有匹配的货。</span>}
              </div>
            )
          })}
          {sold.length > 0 && <p className={styles.muted}>闲鱼已卖出 {sold.length} 台。</p>}
        </div>
      </div>
    </section>
  )
}
