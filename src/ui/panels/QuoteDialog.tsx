import styles from './QuoteDialog.module.css'

export interface CostLine {
  label: string
  amount: number
}

export interface QuoteDialogProps {
  title?: string
  costLines: CostLine[]
  partsCost: number
  suggestedMin: number
  suggestedMax: number
  quote: number
  /** 加价率 = 利润/成本；不传则内部计算 */
  markupRate?: number
  /** 毛利率 = 利润/报价；不传则内部计算 */
  marginRate?: number
  onQuoteChange: (value: number) => void
  onConfirm?: () => void
  onCancel?: () => void
}

export function QuoteDialog({
  title = '报价', costLines, partsCost, suggestedMin, suggestedMax, quote, markupRate, marginRate, onQuoteChange, onConfirm, onCancel,
}: QuoteDialogProps) {
  const profit = quote - partsCost
  const markup = markupRate ?? (partsCost > 0 ? profit / partsCost : 0)
  const margin = marginRate ?? (quote > 0 ? profit / quote : 0)
  const low = markup < 0.15
  const high = markup > 0.45
  return (
    <section className={styles.dialog} role="dialog" aria-label={title}>
      <header className={styles.head}>
        <h2>{title}</h2>
        <span className={styles.range}>建议 ¥{suggestedMin}–{suggestedMax}</span>
      </header>

      <ul className={styles.lines}>
        {costLines.map((l) => (
          <li key={l.label}><span>{l.label}</span><b>¥{l.amount}</b></li>
        ))}
        <li className={styles.total}><span>配件成本</span><b>¥{partsCost}</b></li>
      </ul>

      <label className={styles.slider}>
        <span>报价 ¥{quote}</span>
        <input
          type="range"
          min={Math.round(partsCost * 1.05)}
          max={Math.round(partsCost * 1.9)}
          step={10}
          value={quote}
          onChange={(e) => onQuoteChange(Number(e.target.value))}
        />
      </label>

      <div className={styles.result}>
        <div><span>利润</span><b className={profit < 0 ? styles.bad : ''}>¥{profit}</b></div>
        <div><span>加价率</span><b className={low || high ? styles.warn : styles.ok}>{(markup * 100).toFixed(1)}%</b></div>
        <div><span>毛利率</span><b className={(margin < 0.12 || margin > 0.32) ? styles.warn : styles.ok}>{(margin * 100).toFixed(1)}%</b></div>
      </div>

      <footer className={styles.actions}>
        <button className={styles.primary} onClick={onConfirm} disabled={profit < 0}>确认报价</button>
        <button className={styles.ghost} onClick={onCancel}>取消</button>
      </footer>
    </section>
  )
}
