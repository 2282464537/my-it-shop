import styles from './RecyclePanel.module.css'
import { RECYCLE_MARKET, canRefurbish, disassemblyPreview, offerPrice, refurbDecision, resalePrice, type RecycledPart, type RecycledUnit } from '../../game/recycle'
import { refurbQuote } from '../../game/tradeIn'

export interface RecyclePanelProps {
  cash: number
  stock: RecycledUnit[]
  parts: RecycledPart[]
  toolTier: number
  notice?: string
  onBuy: (listingId: string) => void
  onRefurbish: (unitId: string) => void
  onSell: (unitId: string) => void
  onDisassemble: (unitId: string) => void
  onSellPart: (partId: string) => void
}

const KIND_LABEL: Record<string, string> = { pc: '整机', phone: '手机', gpu: '显卡' }

export function RecyclePanel({ cash, stock, parts, toolTier, notice, onBuy, onRefurbish, onSell, onDisassemble, onSellPart }: RecyclePanelProps) {
  return (
    <section className={styles.panel} aria-label="二手回收与翻新" data-tutorial="Recycle">
      <header className={styles.head}>
        <h2>二手回收 / 翻新 / 拆件</h2>
        <span className={styles.cash}>货架 {stock.length} 件 · 配件 {parts.length} 件</span>
      </header>
      {notice && <p className={styles.notice}>{notice}</p>}
      <p className={styles.hint}>
        收价按成色压到市价的 34%–50%，卖出拿 55%–90%；每天压货贬值 1.5%。翻新能把成色拉到 85，只值当修"成色差"的机器；当天收当天卖可赚周转差价（建议每周 2 台）。拆件卖单件更便宜，但全部拆完的总价可能比整机高 10%–30%，代价是卖 6–8 次和 20% 砸手风险。
      </p>

      {stock.length > 0 && (
        <ul className={styles.list}>
          {stock.map((u) => {
            const decision = refurbDecision(u)
            const preview = disassemblyPreview(u, toolTier)
            return (
              <li key={u.id} className={styles.row}>
                <div className={styles.info}>
                  <p className={styles.name}>{u.name}</p>
                  <p className={styles.meta}>
                    {KIND_LABEL[u.kind]} · 成色 {u.condition} · 市值 ¥{u.currentValue} · 可卖 ¥{resalePrice(u)}
                  </p>
                  <p className={decision.worthIt ? styles.good : styles.note}>{decision.note}</p>
                  <p className={styles.partPreview}>
                    拆件预览：{preview.count} 件 · 预计 ¥{preview.totalMin}–{preview.totalMax}（整机 110%–130%）· 卖 {preview.salesCount} 次 · {Math.round(preview.stuckChance * 100)}% 砸手 / {Math.round(preview.damageChance * 100)}% 拆坏
                  </p>
                </div>
                <div className={styles.actions}>
                  {canRefurbish(u) && (
                    <button className={styles.refurb} disabled={cash < refurbQuote(u)} onClick={() => onRefurbish(u.id)}>
                      翻新 ¥{refurbQuote(u)}
                    </button>
                  )}
                  <button className={styles.sell} onClick={() => onSell(u.id)}>
                    卖 ¥{resalePrice(u)}
                  </button>
                  <button className={styles.partOut} onClick={() => onDisassemble(u.id)}>
                    拆件 30min
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {parts.length > 0 && (
        <div className={styles.parts}>
          <h3 className={styles.partsHead}>拆件货架（{parts.length} 件）</h3>
          <ul className={styles.list}>
            {parts.map((p) => (
              <li key={p.id} className={styles.row}>
                <div className={styles.info}>
                  <p className={styles.name}>{p.name}</p>
                  <p className={styles.meta}>来自 {p.unitName} · {KIND_LABEL[p.kind]}</p>
                  <p className={p.unsellable ? styles.bad : styles.note}>
                    {p.unsellable
                      ? (p.damaged ? '拆坏了 · ' : '砸手里 · ') + '只能按废品 ¥' + p.scrapValue + ' 出'
                      : '可卖 ¥' + p.price}
                  </p>
                </div>
                <button className={p.unsellable ? styles.scrap : styles.sell} onClick={() => onSellPart(p.id)}>
                  卖 ¥{p.unsellable ? p.scrapValue : p.price}
                </button>
              </li>
            ))}
          </ul>
        </div>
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
