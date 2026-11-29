import { useEffect, useMemo, useState } from 'react'
import {
  GRADE_LABEL,
  REPAIR_LAYERS,
  TOOLS,
  createRepairSession,
  gradeOptions,
  performRepairLayer,
  repairNextLayer,
  repairOutcome,
  repairQuote,
  repairToolStatus,
  riskLabel,
  RISKS,
  type RepairOrderInfo,
  type RepairOutcome,
  type RepairSession,
  type RepairTool,
  type ScreenGrade,
} from '../../game/phoneRepair'
import { pickCardForFlop } from '../../game/knowledge'
import { urgentQuote } from '../../game/commission'
import { useRepairStage } from '../../three/assembly/repairStore'
import { useSettings } from '../../game/settings'
import styles from './PhoneRepairScreen.module.css'

export interface PhoneRepairScreenProps {
  orderId: string
  info: RepairOrderInfo
  customer?: string
  /** 结算回调：quote 为最终报价 */
  onComplete: (outcome: RepairOutcome, quote: number) => void
  onCancel?: () => void
  /** 演示缺工具时可传不全的工具 */
  tools?: RepairTool[]
  /** 急单：顾客同意在正常报价上加付 40% */
  urgent?: boolean
  /** 右侧有便签叠时，宽屏把工作台往左让 236px，避免压住便签 */
  withNotes?: boolean
}

export function PhoneRepairScreen({ orderId, info, customer, onComplete, onCancel, tools, urgent, withNotes }: PhoneRepairScreenProps) {
  const [grade, setGrade] = useState<ScreenGrade>(info.grade)
  const [session, setSession] = useState<RepairSession>(() =>
    createRepairSession({ orderId, phoneId: info.phoneId, grade: info.grade, tools }),
  )
  const [phase, setPhase] = useState<'prepare' | 'running' | 'done'>('prepare')
  const [activeLayer, setActiveLayer] = useState<string | null>(null)
  const [lastIncident, setLastIncident] = useState<string | null>(null)
  const options = useMemo(() => {
    const base = gradeOptions()
    if (!urgent) return base
    return base.map((o) => {
      const suggested = urgentQuote(o.suggested)
      return { ...o, suggested, profit: suggested - o.partsCost - o.labor }
    })
  }, [urgent])
  const quote = useMemo(() => {
    const base = repairQuote({ grade, model: session.phone })
    if (!urgent) return base
    const suggested = urgentQuote(base.suggested)
    return { ...base, suggested, profit: suggested - base.partsCost - base.labor }
  }, [grade, session.phone, urgent])
  const next = repairNextLayer(session)
  const toolStatus = repairToolStatus(session.tools)

  useEffect(() => {
    useRepairStage.getState().show(grade)
    return () => useRepairStage.getState().hide()
  }, [])

  useEffect(() => {
    useRepairStage.getState().setGrade(grade)
  }, [grade])

  useEffect(() => {
    useRepairStage.getState().setDone(session.doneLayers)
  }, [session.doneLayers])

  const chooseGrade = (g: ScreenGrade) => {
    if (phase !== 'prepare' || session.doneLayers.length > 0) return
    setGrade(g)
    setSession(createRepairSession({ orderId, phoneId: info.phoneId, grade: g, tools }))
  }

  const start = () => {
    if (!toolStatus.every((t) => t.owned)) return
    setPhase('running')
    setLastIncident(null)
  }

  const runLayer = (layerId: string) => {
    if (phase !== 'running' || activeLayer) return
    const layer = REPAIR_LAYERS.find((l) => l.id === layerId)
    if (!layer || !session.tools.includes(layer.tool)) return
    setActiveLayer(layerId)
    useRepairStage.getState().setActive(layerId)
    const rig = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('rig')
    const roll = rig === 'ok' ? 0.99 : rig === 'bad' ? 0.001 : Math.random()
    const delay = useSettings.getState().reducedMotion ? 40 : 420
    window.setTimeout(() => {
      setSession((prev) => {
        const nextSession = performRepairLayer(prev, layerId, roll)
        if (nextSession === prev) return prev
        useRepairStage.getState().setDone(nextSession.doneLayers)
        const incident = nextSession.incidents.find((i) => i.layer.id === layerId)
        setLastIncident(incident ? incident.risk : null)
        return nextSession
      })
      setActiveLayer(null)
      useRepairStage.getState().setActive(null)
    }, delay)
  }

  const finish = () => {
    const outcome = repairOutcome(session, quote.suggested)
    setPhase('done')
    onComplete(outcome, quote.suggested)
  }

  const missingTools = toolStatus.filter((t) => !t.owned)
  const incidentCard = lastIncident
    ? pickCardForFlop({ kind: 'repair', reason: '换屏事故：' + riskLabel(lastIncident as never) })
    : undefined

  return (
    <section className={[styles.panel, withNotes ? styles.withNotes : ''].join(' ')} aria-label="手机换屏工作台" data-tutorial="Workbench">
      <header className={styles.head}>
        <div>
          <h2>1B 手机换屏 · {session.phone.brand} {session.phone.model}</h2>
          <p className={styles.sub}>{customer ? customer + ' · ' : ''}{info.fault} · 3 层拆机</p>
        </div>
        <div className={styles.badges}>
          {urgent && <span className={styles.urgentBadge}>急单 +40%</span>}
          <span className={styles.stepBadge}>{phase === 'prepare' ? '准备' : phase === 'running' ? '维修中' : '已结算'}</span>
        </div>
      </header>

      <div className={styles.grades}>
        {options.map((o) => (
          <button
            key={o.grade}
            className={grade === o.grade ? styles.gradeOn : styles.grade}
            onClick={() => chooseGrade(o.grade)}
            disabled={phase !== 'prepare'}
          >
            <b style={{ color: o.color }}>{o.label}</b>
            <span>成本 ¥{o.partsCost}</span>
            <small>建议报价 ¥{o.suggested} · 利润 ¥{o.profit}</small>
          </button>
        ))}
      </div>

      <div className={styles.quote}>
        <span>配件成本 <b>¥{quote.partsCost}</b></span>
        <span>工费 <b>¥{quote.labor}</b></span>
        <span>{urgent ? '急单报价' : '建议报价'} <b>¥{quote.suggested}</b></span>
        <span>预计利润 <b className={styles.profit}>¥{quote.profit}</b></span>
      </div>
      {urgent && <p className={styles.urgentHint}>急单：顾客在正常报价基础上加付 40%，已计入上方报价与利润。</p>}

      <div className={styles.tools}>
        {toolStatus.map((t) => (
          <span key={t.id} className={t.owned ? styles.toolOk : styles.toolMissing} title={t.purpose}>
            {t.owned ? '✓' : '✗'} {t.label}
          </span>
        ))}
      </div>
      {missingTools.length > 0 && (
        <p className={styles.warn}>缺少工具：{missingTools.map((t) => t.label).join('、')}，无法开工。</p>
      )}

      <ol className={styles.layers}>
        {REPAIR_LAYERS.map((layer, i) => {
          const done = session.doneLayers.includes(layer.id)
          const isNext = next?.id === layer.id && phase === 'running'
          const risk = repairToolStatus(session.tools).find((t) => t.id === layer.tool)
          return (
            <li key={layer.id} className={done ? styles.layerDone : isNext ? styles.layerNext : styles.layerLocked}>
              <span className={styles.layerNo}>{done ? '✓' : i + 1}</span>
              <div className={styles.layerText}>
                <p>{layer.label}</p>
                <small>{TOOLS.find((t) => t.id === layer.tool)?.label} · 风险：{riskLabel(layer.risk)} {Math.round(RISKS[layer.risk].chance * 100)}%</small>
              </div>
              {isNext && <button className={styles.runBtn} onClick={() => runLayer(layer.id)} disabled={Boolean(activeLayer) || !risk?.owned}>拆这层</button>}
              {done && <span className={styles.layerMin}>{layer.minutes} 分钟</span>}
            </li>
          )
        })}
      </ol>

      {lastIncident && (
        <div className={styles.incidentBox}>
          <p className={styles.incident}>⚠ 本次操作触发：{riskLabel(lastIncident as never)}</p>
          {incidentCard && (
            <p className={styles.incidentKnowledge}>知识卡 · {incidentCard.title}：{incidentCard.headline}</p>
          )}
        </div>
      )}

      <footer className={styles.foot}>
        {phase === 'prepare' && (
          <button className={styles.primary} onClick={start} disabled={!toolStatus.every((t) => t.owned)}>开始拆机</button>
        )}
        {phase === 'running' && (
          <button className={styles.primary} onClick={finish} disabled={session.status !== 'done'}>完成维修 · 进入结算</button>
        )}
        {phase === 'running' && onCancel && <button className={styles.ghost} onClick={onCancel}>稍后再说</button>}
        {phase === 'done' && <p className={styles.doneText}>维修完成，等待结算。</p>}
      </footer>
    </section>
  )
}
