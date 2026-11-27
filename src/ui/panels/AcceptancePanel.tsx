import styles from './AcceptancePanel.module.css'

export interface AcceptanceItem {
  id: string
  label: string
  passed: boolean
  reason: string
}

export interface AcceptancePanelProps {
  title?: string
  items: AcceptanceItem[]
  payout: number
  onDeliver?: () => void
}

export function AcceptancePanel({ title = '交付验收', items, payout, onDeliver }: AcceptancePanelProps) {
  const passedCount = items.filter((i) => i.passed).length
  const allPassed = passedCount === items.length
  return (
    <section className={styles.panel} aria-label={title}>
      <header className={styles.head}>
        <h2>{title}</h2>
        <span className={allPassed ? styles.ok : styles.fail}>
          {passedCount}/{items.length} 项达标
        </span>
      </header>
      <ul className={styles.list}>
        {items.map((i) => (
          <li key={i.id} className={i.passed ? styles.pass : styles.miss}>
            <span className={styles.mark}>{i.passed ? '✓' : '✗'}</span>
            <div>
              <p className={styles.label}>{i.label}</p>
              <p className={styles.reason}>{i.reason}</p>
            </div>
          </li>
        ))}
      </ul>
      <footer className={styles.foot}>
        <div><span>收款</span><b>¥{payout}</b></div>
        <button className={styles.primary} onClick={onDeliver} disabled={!allPassed}>
          {allPassed ? '交付收款' : '需返工'}
        </button>
      </footer>
    </section>
  )
}
