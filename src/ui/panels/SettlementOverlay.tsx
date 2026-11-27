import styles from './SettlementOverlay.module.css'

export interface SettlementCriterion {
  id: string
  label: string
  target: string
  actual: string
  passed: boolean
}

export interface SettlementOrderLine {
  id: string
  customer: string
  amount: number
  status: 'paid' | 'failed'
}

export interface SettlementOverlayProps {
  success: boolean
  profit: number
  income: number
  cost: number
  reputationBefore: number
  reputationAfter: number
  tip: number
  customerReaction: string
  criteria: SettlementCriterion[]
  recentOrders: SettlementOrderLine[]
  onCollect: () => void
  onBack: () => void
  onViewFlop?: () => void
}

export function SettlementOverlay({
  success, profit, income, cost, reputationBefore, reputationAfter, tip, customerReaction, criteria, recentOrders, onCollect, onBack, onViewFlop,
}: SettlementOverlayProps) {
  const repDelta = reputationAfter - reputationBefore
  return (
    <div className={styles.scrim} role="dialog" aria-modal="true" aria-label="交付结算">
      <section className={success ? styles.card : styles.cardFail} data-tutorial="OrderSettlement">
        <header className={styles.head}>
          <span className={success ? styles.chipOk : styles.chipFail}>{success ? '交付成功' : '翻车了'}</span>
          <div className={styles.profitWrap}>
            <span className={styles.profitLabel}>本次利润</span>
            <strong className={success ? styles.profit : styles.profitBad}>
              {profit >= 0 ? '+' : '-'}¥{Math.abs(profit)}
            </strong>
          </div>
        </header>

        <div className={styles.cols}>
          <div>
            <h3>成本</h3>
            <p><span>配件成本</span><b>¥{cost}</b></p>
            <p className={styles.mutedRow}><span>房租水电</span><b>已计入</b></p>
          </div>
          <div>
            <h3>收入</h3>
            <p><span>客户付款</span><b>¥{income}</b></p>
            <p><span>小费</span><b>¥{tip}</b></p>
          </div>
          <div>
            <h3>口碑</h3>
            <p><span>结算前</span><b>{reputationBefore}</b></p>
            <p>
              <span>结算后</span>
              <b className={repDelta >= 0 ? styles.up : styles.down}>{reputationAfter}（{repDelta >= 0 ? '+' : ''}{repDelta}）</b>
            </p>
          </div>
        </div>

        <div className={styles.criteria}>
          {criteria.map((c) => (
            <div key={c.id} className={c.passed ? styles.pass : styles.miss}>
              <span className={styles.mark}>{c.passed ? '✓' : '✗'}</span>
              <span className={styles.cLabel}>{c.label}</span>
              <span className={styles.cTarget}>要求 {c.target}</span>
              <span className={styles.cActual}>实际 {c.actual}</span>
            </div>
          ))}
        </div>

        <p className={styles.quote}>“{customerReaction}”</p>

        <div className={styles.actions}>
          <button className={styles.primary} onClick={onCollect}>收款并进入下一天</button>
          <button className={styles.ghost} onClick={onBack}>退回工作台</button>
          {!success && onViewFlop && <button className={styles.danger} onClick={onViewFlop}>查看翻车收藏</button>}
        </div>

        <div className={styles.ledger}>
          <h3>最近 5 单</h3>
          <ul>
            {recentOrders.slice(0, 5).map((o) => (
              <li key={o.id}>
                <span>{o.customer}</span>
                <b>¥{o.amount}</b>
                <em className={o.status === 'paid' ? styles.paid : styles.failed}>{o.status === 'paid' ? '已收款' : '翻车'}</em>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  )
}
