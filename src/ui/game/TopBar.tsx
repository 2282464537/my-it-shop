import type { DayPhase } from '../../game/dayLoop'
import styles from './TopBar.module.css'

const PHASE_LABEL: Record<DayPhase, string> = {
  DayStart: '开店准备',
  RandomEvent: '突发事件',
  CustomerQueue: '顾客排队',
  OrderQuote: '报价',
  Workbench: '本单装配',
  Delivery: '交付验收',
  OrderSettlement: '单笔结算',
  DayEndReport: '打烊日报',
  ShopPhase: '采购与升级',
  NextDay: '次日',
}

export interface TopBarProps {
  day: number
  hour: number
  phase: DayPhase
  queueCount: number
  cash: number
  reputation: number
}

export function TopBar({ day, hour, phase, queueCount, cash, reputation }: TopBarProps) {
  return (
    <header className={styles.bar}>
      <div className={styles.item}>
        <span className={styles.k}>第</span>
        <b>{day}</b>
        <span className={styles.k}>天</span>
      </div>
      <div className={styles.item}>
        <span className={styles.k}>营业</span>
        <b>{String(hour).padStart(2, '0')}:00</b>
      </div>
      <div className={styles.item}>
        <span className={styles.k}>阶段</span>
        <b>{PHASE_LABEL[phase]}</b>
      </div>
      <div className={styles.item}>
        <span className={styles.k}>排队</span>
        <b>{queueCount}</b>
      </div>
      <div className={styles.spacer} />
      <div className={styles.item}>
        <span className={styles.k}>现金</span>
        <b className={styles.cash}>¥{cash}</b>
      </div>
      <div className={styles.item}>
        <span className={styles.k}>口碑</span>
        <b className={styles.rep}>{reputation}</b>
      </div>
    </header>
  )
}
