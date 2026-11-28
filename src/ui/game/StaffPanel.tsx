import styles from './StaffPanel.module.css'
import { STAFF_POOL, assemblyMinutes, dailyPayroll, repairMinutes, severanceFor, signingFeeFor, staffExtraOrders, type Staff } from '../../game/staff'
import { baseOrderCount, extraOrdersWasted } from '../../game/orders'

export interface StaffPanelProps {
  cash: number
  staff: Staff[]
  day: number
  reputation: number
  onHire: (candidateId: string) => void
  onFire: (staffId: string) => void
}

const ROLE_LABEL: Record<string, string> = { technician: '技师', frontdesk: '前台' }

export function StaffPanel({ cash, staff, day, reputation, onHire, onFire }: StaffPanelProps) {
  const payroll = dailyPayroll(staff)
  const wasted = extraOrdersWasted(baseOrderCount(day, reputation), staffExtraOrders(staff))
  return (
    <section className={styles.panel} aria-label="员工与工资" data-tutorial="Staff">
      <header className={styles.head}>
        <h2>员工 / 工资</h2>
        <span className={styles.pay}>每日工资 ¥{payroll}</span>
      </header>
      <p className={styles.hint}>
        每名员工每天多 1 位顾客（前台招客 / 技师并行）；技师另缩短工时（现在 {assemblyMinutes(staff)} 分钟/台、换屏 {repairMinutes(staff)} 分钟），前台让没翻车的日子多 +1 口碑。工资每天打烊扣，欠薪和房租一样记欠款。
      </p>
      {wasted && <p className={styles.warn}>客流已满（5 单上限），额外客源今天没生效。</p>}

      {staff.length > 0 && (
        <ul className={styles.list}>
          {staff.map((m) => (
            <li key={m.id} className={styles.row}>
              <div>
                <p className={styles.name}>{m.name}</p>
                <p className={styles.meta}>{ROLE_LABEL[m.role]} · 技能 {m.skill} · 日薪 ¥{m.dailyWage}</p>
              </div>
              <button className={styles.fire} disabled={cash < severanceFor(m)} onClick={() => onFire(m.id)}>
                解雇（赔 ¥{severanceFor(m)}）
              </button>
            </li>
          ))}
        </ul>
      )}

      <ul className={styles.list}>
        {STAFF_POOL.filter((c) => !staff.some((m) => m.id === c.id)).map((c) => {
          const fee = signingFeeFor(c)
          return (
            <li key={c.id} className={styles.row}>
              <div>
                <p className={styles.name}>{c.name}</p>
                <p className={styles.meta}>
                  {ROLE_LABEL[c.role]} · 技能 {c.skill} · 日薪 ¥{c.dailyWage} · 签约 ¥{fee}
                </p>
                <p className={styles.note}>{c.note}</p>
              </div>
              <button className={styles.hire} disabled={cash < fee} onClick={() => onHire(c.id)}>
                录用
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
