import type { FlopRecord } from '../../game/flops'
import { pickCardForFlop } from '../../game/knowledge'
import styles from './FlopDrawer.module.css'

export function FlopDrawer({ records, open, onClose }: { records: FlopRecord[]; open: boolean; onClose: () => void }) {
  if (!open) return null
  return (
    <div className={styles.scrim} role="dialog" aria-modal="true" aria-label="翻车收藏">
      <section className={styles.card}>
        <header className={styles.head}>
          <h2>翻车收藏 · {records.length} 条</h2>
          <button className={styles.close} onClick={onClose}>关闭</button>
        </header>
        {records.length === 0 ? (
          <p className={styles.empty}>还没有翻车记录，继续保持。</p>
        ) : (
          <ul className={styles.list}>
            {records.map((r) => (
              <li key={r.id} className={r.kind === 'repair' ? styles.repair : styles.pc}>
                <span className={styles.day}>第 {r.day} 天</span>
                <span className={styles.who}>{r.customer}</span>
                <span className={styles.reason}>{r.reason}</span>
                <b className={styles.loss}>-¥{r.loss}</b>
                {(() => {
                  const card = pickCardForFlop({ kind: r.kind, reason: r.reason })
                  return card ? <em className={styles.knowledge}>知识卡 · {card.title}：{card.headline}</em> : null
                })()}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
