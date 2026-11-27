import type { AssemblyIssue, SlotDef, SlotId } from '../../game/assembly'
import type { Part } from '../../data/types'
import styles from './AssemblyPanel.module.css'

export interface AssemblySlotView {
  def: SlotDef
  part?: Part
  unlocked: boolean
  done: boolean
}

export interface AssemblyPanelProps {
  orderLabel: string
  budget: number
  slots: AssemblySlotView[]
  current?: SlotDef
  options: Part[]
  issues: AssemblyIssue[]
  progress: number
  onPick: (slot: SlotId, partId: string) => void
  onUndo: (slot: SlotId) => void
  onFinish: () => void
}

const CATEGORY_LABEL: Record<string, string> = {
  cpu: 'CPU', mb: '主板', mem: '内存', ssd: 'SSD', gpu: '显卡', psu: '电源', case: '机箱', cooler: '散热',
}

export function AssemblyPanel({ orderLabel, budget, slots, current, options, issues, progress, onPick, onUndo, onFinish }: AssemblyPanelProps) {
  return (
    <section className={styles.panel} aria-label="装机工作台">
      <header className={styles.head}>
        <div>
          <h2>本单装配进度 · {orderLabel}</h2>
          <p className={styles.sub}>预算 ¥{budget} · 按步骤顺序安装</p>
        </div>
        <div className={styles.progress} style={{ background: 'conic-gradient(#b18f63 ' + progress + '%, rgba(255,235,205,0.08) 0)' }}>
          <span>{progress}%</span>
        </div>
      </header>

      <ol className={styles.steps}>
        {slots.map((s) => (
          <li key={s.def.id} className={s.done ? styles.done : s.unlocked ? styles.active : styles.locked}>
            <span className={styles.dot} />
            <div className={styles.stepText}>
              <p>{s.def.label}</p>
              <small>{s.part ? s.part.brand + ' ' + s.part.model : s.def.hint}</small>
            </div>
            {s.done && <button className={styles.undo} onClick={() => onUndo(s.def.id)}>撤回</button>}
          </li>
        ))}
      </ol>

      {current && (
        <div className={styles.picker}>
          <h3>选择{current.label.replace('安装', '').replace('入箱', '')}</h3>
          <ul>
            {options.map((p) => (
              <li key={p.id}>
                <button className={styles.option} onClick={() => onPick(current.id, p.id)}>
                  <span className={styles.optName}>{p.brand} {p.model}</span>
                  <span className={styles.optMeta}>{CATEGORY_LABEL[p.category]} · ¥{p.price} · {p.tdpW}W</span>
                </button>
              </li>
            ))}
            {options.length === 0 && <li className={styles.empty}>库存没有可用配件</li>}
          </ul>
        </div>
      )}

      {issues.length > 0 && (
        <ul className={styles.issues}>
          {issues.map((i, idx) => (
            <li key={idx} className={i.severity === 'block' ? styles.block : styles.warn}>
              <b>{i.severity === 'block' ? '装不上' : '注意'}</b>
              <span>{i.message}</span>
              {i.hint && <small>{i.hint}</small>}
            </li>
          ))}
        </ul>
      )}

      <footer className={styles.foot}>
        <button className={styles.primary} disabled={progress < 100} onClick={onFinish}>点亮自检</button>
      </footer>
    </section>
  )
}
