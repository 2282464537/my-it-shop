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
  /** 固定成本明细（房租/水电/折旧/库存/欠款） */
  costs?: { rent: number; utilities: number; depreciation: number; inventory: number; payroll?: number; total: number; arrears: number; purchaseArrears?: number; rentArrears?: number; note: string }
  /** 昨日欠款提示 */
  arrears?: number
  lastArrivalDue?: number
  lastArrivalShortfall?: number
  /** 教学日标注（第 1 天房租减半） */
  teachingDay?: boolean
  /** 今天达成的主线节点（有才显示） */
  milestone?: { title: string; cash: number; reputation: number }
  onShop: () => void
}

export function ReportScreen(p: ReportScreenProps) {
  const delta = p.reputationAfter - p.reputationBefore
  return (
    <section className={styles.panel} aria-label="打烊日报" data-tutorial="DayEndReport">
      {p.milestone && (
        <p className={styles.sub}>主线达成：{p.milestone.title} · 奖励 ¥{p.milestone.cash} + 口碑 {p.milestone.reputation}</p>
      )}
      <header className={styles.head}>
        <div>
          <h2>第 {p.day} 天 · 打烊日报{p.teachingDay ? '（教学日）' : ''}</h2>
          <p className={styles.sub}>{p.served} 单成交 · {p.failed} 单翻车</p>
        </div>
        <strong className={p.profit >= 0 ? styles.profit : styles.loss}>{p.profit >= 0 ? '+' : '-'}¥{Math.abs(p.profit)}</strong>
      </header>

      <div className={styles.grid}>
        <div><span>营收</span><b>¥{p.income}</b></div>
        <div><span>配件成本</span><b>¥{p.cost}</b></div>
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

      {p.costs && (
        <div className={styles.block}>
          <h3>固定成本</h3>
          <ul>
            <li><b>房租</b><span>¥{p.costs.rent}</span><em>水电 ¥{p.costs.utilities}</em></li>
            <li><b>工具折旧</b><span>¥{p.costs.depreciation}</span><em>等级越高越贵</em></li>
            <li><b>库存占用</b><span>¥{p.costs.inventory}</span><em>压货会吃现金</em></li>
            {(p.costs.payroll ?? 0) > 0 && <li><b>员工工资</b><span>¥{p.costs.payroll}</span><em>雇了人每天都要发</em></li>}
            {(p.costs.purchaseArrears ?? 0) > 0 && <li><b>采购欠款</b><span>¥{p.costs.purchaseArrears}</span><em>到货时现金不足</em></li>}
            {(p.costs.rentArrears ?? Math.max(0, p.costs.arrears - (p.costs.purchaseArrears ?? 0))) > 0 && <li><b>房租工资欠款</b><span>¥{p.costs.rentArrears ?? Math.max(0, p.costs.arrears - (p.costs.purchaseArrears ?? 0))}</span><em>现金不足欠了一天</em></li>}
            <li><b>合计</b><span>¥{p.costs.total}</span><em>{p.costs.note}</em></li>
          </ul>
        </div>
      )}
      {(p.lastArrivalDue ?? 0) > 0 && (
        <p className={styles.next}>
          今日到货应付 ¥{p.lastArrivalDue}
          {(p.lastArrivalShortfall ?? 0) > 0 ? '，现金不足欠 ¥' + p.lastArrivalShortfall + '（口碑 −1）' : '，已付清。'}
        </p>
      )}
      {typeof p.arrears === 'number' && p.arrears > 0 && (
        <p className={styles.next}>欠款提醒：仍欠 ¥{p.arrears}，明天开门会先扣。</p>
      )}
      <p className={styles.next}>明天预告：{p.nextPreview}</p>
      <button className={styles.primary} onClick={p.onShop}>去采购 / 升级</button>
    </section>
  )
}
