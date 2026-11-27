import styles from './OrderCard.module.css'

export interface OrderCriterion {
  id: string
  label: string
  target: string
}

export interface OrderCardProps {
  customer: string
  kind: string
  budget: number
  deadlineDays: number
  urgent?: boolean
  requirements: string[]
  criteria: OrderCriterion[]
  onAccept?: () => void
  onReject?: () => void
}

export function OrderCard({ customer, kind, budget, deadlineDays, urgent, requirements, criteria, onAccept, onReject }: OrderCardProps) {
  return (
    <article className={styles.card} aria-label={'订单：' + customer}>
      <header className={styles.head}>
        <div>
          <h2 className={styles.name}>{customer}</h2>
          <p className={styles.kind}>{kind}</p>
        </div>
        {urgent && <span className={styles.urgent}>急单</span>}
      </header>

      <dl className={styles.meta}>
        <div><dt>预算</dt><dd>¥{budget}</dd></div>
        <div><dt>交期</dt><dd>{deadlineDays} 天</dd></div>
      </dl>

      <section className={styles.block}>
        <h3>需求</h3>
        <ul>{requirements.map((r) => <li key={r}>{r}</li>)}</ul>
      </section>

      <section className={styles.block}>
        <h3>验收标准</h3>
        <ul>{criteria.map((c) => <li key={c.id}><span>{c.label}</span><b>{c.target}</b></li>)}</ul>
      </section>

      <footer className={styles.actions}>
        <button className={styles.primary} onClick={onAccept}>接单</button>
        <button className={styles.ghost} onClick={onReject}>放弃</button>
      </footer>
    </article>
  )
}
