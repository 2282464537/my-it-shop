import type { Commission } from '../../game/commission'
import styles from './CommissionNotes.module.css'

const STATUS_LABEL: Record<Commission['status'], string> = {
  queued: '待开工',
  working: '在修',
  done: '已交付',
  cancelled: '已取消',
}

/** 便签纸：压在手上有几张单，一眼看见（2D，不做 3D 贴纸） */
export function CommissionNotes({ commissions, day, onStart }: { commissions: Commission[]; day: number; onStart: (id: string) => void }) {
  const visible = commissions.filter((c) => c.status !== 'cancelled')
  if (visible.length === 0) return null
  const shown = visible.slice(0, 6)
  return (
    <aside className={styles.root} data-tutorial="CommissionNotes">
      <div className={styles.head}>
        <span>待办便签</span>
        <span className={styles.count}>{visible.length} 张</span>
      </div>
      <ul>
        {shown.map((c) => {
          const late = (c.status === 'queued' || c.status === 'working') && c.promiseDay < day
          return (
            <li key={c.id} className={[styles.note, styles[c.status], late ? styles.late : '', c.urgent ? styles.urgentNote : ''].join(' ')}>
              <div className={styles.name}>{c.customer.name}</div>
              <div className={styles.meta}>
                {c.order.kind === 'repair' ? '手机换屏' : '整机装配'}
                {c.urgent ? ' · 报酬 +40%' : ''} · 第 {c.promiseDay} 天取
              </div>
              <div className={styles.row}>
                <span className={styles.badge}>{late ? '超期' : c.urgent ? '急单 · ' + STATUS_LABEL[c.status] : STATUS_LABEL[c.status]}</span>
                {c.status === 'queued' && (
                  <button className={styles.start} onClick={() => onStart(c.id)}>开工</button>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </aside>
  )
}
