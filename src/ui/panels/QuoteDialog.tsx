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
  onQuoteChange: (value: number) => void
  onConfirm?: () => void
  onCancel?: () => void
}

export function QuoteDialog({
  title = '报价', costLines, partsCost, suggestedMin, suggestedMax, quote, onQuoteChange, onConfirm, onCancel,
}: QuoteDialogProps) {
  const profit = quote - partsCost
  const margin = partsCost > 0 ? (profit / partsCost) * 100 : 0
  const low = margin < 15
  const high = margin > 45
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
        <div><span>毛利</span><b className={low || high ? styles.warn : styles.ok}>{margin.toFixed(1)}%</b></div>
      </div>

      <footer className={styles.actions}>
        <button className={styles.primary} onClick={onConfirm} disabled={profit < 0}>确认报价</button>
        <button className={styles.ghost} onClick={onCancel}>取消</button>
      </footer>
    </section>
  )
}
