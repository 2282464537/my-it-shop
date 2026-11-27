import { useMemo, useState } from 'react'
import { ALL_PARTS } from '../../data/parts'
import type { SlotId } from '../../game/assembly'
import type { PlacementPhase } from '../../game/placement'
import { clearPlacements, playPlacement, skipPlacementAnim } from '../../three/assembly/placementBus'
import { isPlacementMuted, setPlacementMuted } from '../../three/assembly/placementAudio'
import styles from './PlacementDemo.module.css'

interface DemoPart {
  slot: SlotId
  partId: string
  label: string
  meta: string
}

const SLOT_LABEL: Record<SlotId, string> = {
  mb: '主板', cpu: 'CPU', cooler: '散热器', mem: '内存', m2: 'M.2 固态', gpu: '显卡', psu: '电源', post: '点亮自检',
}

const PHASES: { id: PlacementPhase; label: string }[] = [
  { id: 'flying', label: '飞行' },
  { id: 'snapping', label: '吸附' },
  { id: 'screwing', label: '拧螺丝' },
  { id: 'done', label: '完成' },
]

function pick(category: string): string {
  return ALL_PARTS.find((p) => p.category === category)?.id ?? 'demo-' + category
}

export function PlacementDemo() {
  const parts = useMemo<DemoPart[]>(
    () => [
      { slot: 'mb', partId: pick('mb'), label: 'B650M 主板', meta: '主板入箱 · 四角对位' },
      { slot: 'cpu', partId: pick('cpu'), label: 'Ryzen 5 7600', meta: 'CPU · 三角缺口对齐' },
      { slot: 'cooler', partId: pick('cooler'), label: '单塔风冷', meta: '散热器 · 对角拧紧' },
      { slot: 'mem', partId: pick('mem'), label: '16GB DDR5', meta: '内存 · 听到卡扣声' },
      { slot: 'm2', partId: pick('ssd'), label: '1TB NVMe', meta: 'M.2 · 斜插压平' },
      { slot: 'gpu', partId: pick('gpu'), label: 'RTX 4060', meta: '显卡 · PCIe 卡扣回弹' },
      { slot: 'psu', partId: pick('psu'), label: '650W 金牌', meta: '电源 · 风扇朝下' },
      { slot: 'post', partId: 'post-check', label: '自检按钮', meta: '点亮自检' },
    ],
    [],
  )
  const [phase, setPhase] = useState<PlacementPhase>('done')
  const [activeSlot, setActiveSlot] = useState<SlotId | null>(null)
  const [placedSlots, setPlacedSlots] = useState<SlotId[]>([])
  const [muted, setMuted] = useState(() => isPlacementMuted())

  const start = (part: DemoPart) => {
    setActiveSlot(part.slot)
    setPhase('flying')
    const slow = typeof window === 'undefined' ? 0 : Number(new URLSearchParams(window.location.search).get('slow') ?? 0)
    playPlacement({
      partId: part.partId,
      slotId: part.slot,
      label: part.label,
      timing: slow > 0 ? { flyMs: 620 * slow, snapMs: 160 * slow, screwMs: 220 * slow, screwTurns: 2.5 } : undefined,
      onPhase: setPhase,
      onDone: () => {
        setPlacedSlots((prev) => (prev.includes(part.slot) ? prev : [...prev, part.slot]))
        setActiveSlot(null)
        setPhase('done')
      },
    })
  }

  const reset = () => {
    clearPlacements()
    setPlacedSlots([])
    setActiveSlot(null)
    setPhase('done')
  }

  const toggleSound = () => {
    const next = !muted
    setMuted(next)
    setPlacementMuted(next)
  }

  return (
    <div className={styles.wrap}>
      <section className={styles.status}>
        <h2>T4 装配放置动画</h2>
        <p className={styles.sub}>托盘 → 插槽 · 飞行 0.62s + 吸附 0.16s + 螺丝 0.22s</p>
        <ol className={styles.phaseList}>
          {PHASES.map((p) => (
            <li key={p.id} className={phase === p.id ? styles.phaseOn : phase === 'done' && p.id === 'done' ? styles.phaseOn : ''}>
              <span />
              {p.label}
            </li>
          ))}
        </ol>
        <div className={styles.statusRow}>
          <span>已放置 {placedSlots.length} / 8</span>
          <button className={styles.ghost} onClick={skipPlacementAnim} disabled={!activeSlot}>跳过动画</button>
        </div>
        <div className={styles.statusRow}>
          <button className={styles.ghost} onClick={toggleSound}>{muted ? '🔇 音效已关' : '🔊 音效开'}</button>
          <button className={styles.ghost} onClick={reset}>重置</button>
        </div>
        <p className={styles.hint}>点击右侧托盘中的配件，观察飞入、吸附与螺丝旋转；也可用「跳过动画」直接落位。</p>
      </section>

      <section className={styles.tray}>
        <h3>配件托盘</h3>
        <ul>
          {parts.map((part) => {
            const done = placedSlots.includes(part.slot)
            return (
              <li key={part.slot}>
                <button className={done ? styles.partDone : styles.part} onClick={() => start(part)} disabled={Boolean(activeSlot) && activeSlot !== part.slot}>
                  <span className={styles.slotTag}>{SLOT_LABEL[part.slot]}</span>
                  <span className={styles.partName}>{part.label}</span>
                  <small>{done ? '已安装' : part.meta}</small>
                </button>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
