import { useLayoutEffect, useState } from 'react'
import type { DayPhase } from '../../game/dayLoop'
import styles from './TutorialCoach.module.css'

interface Step {
  phase: DayPhase
  title: string
  text: string
}

const STEPS: Step[] = [
  { phase: 'DayStart', title: '开门营业', text: '点「开门营业」开始今天。房租水电已自动扣除。' },
  { phase: 'RandomEvent', title: '今日事件', text: '看事件影响，二选一；没有绝对最优，按现金和口碑取舍。' },
  { phase: 'CustomerQueue', title: '顾客排队', text: '点「接待」选一位客人；预算和耐心决定能不能接。' },
  { phase: 'OrderQuote', title: '报价', text: '报价要覆盖配件成本；超预算可以拒单，别做亏本买卖。' },
  { phase: 'Workbench', title: '工作台', text: '整机按步骤装配；手机维修按三层拆机，先看工具再动手。' },
  { phase: 'Delivery', title: '交付验收', text: '验收达标才收全款；失败会进翻车收藏，但还能继续营业。' },
  { phase: 'OrderSettlement', title: '单笔结算', text: '核对收入、成本、小费和口碑；点「收款」回到队列。' },
  { phase: 'DayEndReport', title: '打烊日报', text: '看今天赚了多少、哪单翻车，再决定明天怎么调整。' },
  { phase: 'ShopPhase', title: '采购与次日', text: '买工具/备件提升效率，然后进入下一天。' },
]

interface Rect { left: number; top: number; width: number; height: number }

function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v))
}

export function TutorialCoach({ phase, enabled, onFinish }: { phase: DayPhase; enabled: boolean; onFinish: () => void }) {
  const stepIndex = STEPS.findIndex((s) => s.phase === phase)
  const step = stepIndex >= 0 ? STEPS[stepIndex] : undefined
  const [rect, setRect] = useState<Rect | null>(null)

  useLayoutEffect(() => {
    if (!enabled || !step) return
    let alive = true
    const update = () => {
      if (!alive) return
      const el = document.querySelector('[data-tutorial="' + phase + '"]') as HTMLElement | null
      if (!el) return
      const r = el.getBoundingClientRect()
      if (r.width < 2 && r.height < 2) return
      setRect((prev) => {
        const next = { left: r.left, top: r.top, width: r.width, height: r.height }
        if (prev && Math.abs(prev.left - next.left) < 1 && Math.abs(prev.top - next.top) < 1 && Math.abs(prev.width - next.width) < 1) return prev
        return next
      })
    }
    update()
    const timer = window.setInterval(update, 400)
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    return () => {
      alive = false
      window.clearInterval(timer)
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
    }
  }, [enabled, phase, step])

  if (!enabled || !step) return null

  const vw = typeof window === 'undefined' ? 1280 : window.innerWidth
  const vh = typeof window === 'undefined' ? 800 : window.innerHeight
  const cardW = Math.min(330, vw - 24)
  const estH = 170
  const left = clamp(rect ? rect.left + rect.width / 2 - cardW / 2 : vw / 2 - cardW / 2, 12, vw - cardW - 12)
  const below = rect ? rect.top + rect.height + estH + 16 < vh : false
  const top = rect ? (below ? rect.top + rect.height + 12 : Math.max(12, rect.top - estH - 12)) : vh - estH - 24
  const last = stepIndex === STEPS.length - 1

  return (
    <div className={styles.root}>
      {rect ? (
        <div
          className={styles.spot}
          style={{ left: rect.left - 5, top: rect.top - 5, width: rect.width + 10, height: rect.height + 10 }}
        />
      ) : (
        <div className={styles.dim} />
      )}
      <section
        className={styles.card}
        style={{ left, top, width: cardW }}
        role="status"
        aria-live="polite"
        aria-label={'首日引导：' + step.title}
      >
        <div className={styles.head}>
          <span className={styles.badge}>首日引导 · {stepIndex + 1} / {STEPS.length}</span>
          <button className={styles.skip} onClick={onFinish}>{last ? '完成' : '跳过'}</button>
        </div>
        <h2>{step.title}</h2>
        <p>{step.text}</p>
        {last && <button className={styles.done} onClick={onFinish}>开始经营</button>}
      </section>
    </div>
  )
}
