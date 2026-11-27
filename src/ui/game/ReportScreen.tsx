import styles from './ReportScreen.module.css'

export interface ReportEventLine {
  title: string
  choice: string
  effect: string
}

export interface ReportScreenProps {
  day: number
  income: number
  cost: number
  tips: number
  profit: number
  reputationBefore: number
  reputationAfter: number
  served: number
  failed: number
  events: ReportEventLine[]
  review: string
  recentOrders: { id: string; customer: string; amount: number; status: 'paid' | 'failed' }[]
  nextPreview: string
  onShop: () => void
}

export function ReportScreen(p: ReportScreenProps) {
  const delta = p.reputationAfter - p.reputationBefore
  return (
    <section className={styles.panel} aria-label="打烊日报" data-tutorial="DayEndReport">
      <header className={styles.head}>
        <div>
          <h2>第 {p.day} 天 · 打烊日报</h2>
          <p className={styles.sub}>{p.served} 单成交 · {p.failed} 单翻车</p>
        </div>
        <strong className={p.profit >= 0 ? styles.profit : styles.loss}>{p.profit >= 0 ? '+' : '-'}¥{Math.abs(p.profit)}</strong>
      </header>

      <div className={styles.grid}>
        <div><span>营收</span><b>¥{p.income}</b></div>
        <div><span>成本</span><b>¥{p.cost}</b></div>
        <div><span>小费</span><b>¥{p.tips}</b></div>
        <div><span>利润</span><b>¥{p.profit}</b></div>
        <div><span>口碑</span><b>{p.reputationBefore} → {p.reputationAfter}（{delta >= 0 ? '+' : ''}{delta}）</b></div>
      </div>

      <div className={styles.block}>
        <h3>事件影响</h3>
        <ul>
          {p.events.map((e) => (
            <li key={e.title}><b>{e.title}</b><span>{e.choice}</span><em>{e.effect}</em></li>
          ))}
        </ul>
      </div>

      <p className={styles.review}>评价：{p.review}</p>

      <div className={styles.block}>
        <h3>最近 5 单</h3>
        <ul>
          {p.recentOrders.slice(0, 5).map((o) => (
            <li key={o.id}><span>{o.customer}</span><b>¥{o.amount}</b><em className={o.status === 'paid' ? styles.paid : styles.failed}>{o.status === 'paid' ? '已收款' : '翻车'}</em></li>
          ))}
        </ul>
      </div>

      <p className={styles.next}>明天预告：{p.nextPreview}</p>
      <button className={styles.primary} onClick={p.onShop}>去采购 / 升级</button>
    </section>
  )
}
