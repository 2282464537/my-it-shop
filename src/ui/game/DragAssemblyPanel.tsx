import { useEffect } from 'react'
import { isGpuReady, type DragTool } from '../../game/dragAssembly'
import { cardForDragError } from '../../game/knowledge'
import { useDragAssembly } from '../../three/assembly/dragStore'
import styles from './DragAssemblyPanel.module.css'

const ERROR_TEXT: Record<string, string> = {
  'wrong-slot': '装错槽位：显卡只能插最长的 PCIe x16 槽。',
  'dropped-outside': '零件落在桌面外，已经回到右墙托盘，再试一次。',
  'no-tool': '还没拿工具：固定显卡要用十字螺丝刀。',
  'wrong-tool': '工具不对：镊子只能拆排线，不能拧螺丝。',
}

export function DragAssemblyPanel({ onFinish, onKeyboardMode, title = 'T33 · 单件拖拽装配' }: {
  onFinish?: () => void
  onKeyboardMode?: () => void
  title?: string
}) {
  const state = useDragAssembly((s) => s.state)
  const pickTool = useDragAssembly((s) => s.pickTool)
  const doScrew = useDragAssembly((s) => s.doScrew)
  const reset = useDragAssembly((s) => s.reset)
  const show = useDragAssembly((s) => s.show)
  const hide = useDragAssembly((s) => s.hide)
  const ready = isGpuReady(state)
  const card = state.error ? cardForDragError(state.error) : undefined

  useEffect(() => {
    show()
    return () => hide()
  }, [show, hide])

  const toolButton = (tool: DragTool, label: string) => (
    <button className={state.tool === tool ? styles.toolOn : styles.tool} onClick={() => pickTool(tool)}>
      {label}
    </button>
  )

  return (
    <section className={styles.panel} data-tutorial="DragAssembly">
      <header className={styles.head}>
        <div>
          <h2>{title}</h2>
          <p className={styles.sub}>从右墙托盘取显卡 → 拖进 PCIe x16 → 十字螺丝刀拧好</p>
        </div>
        <span className={ready ? styles.ready : styles.badge}>{ready ? '显卡已装好' : '显卡 0/1'}</span>
      </header>

      <div className={styles.steps}>
        <span className={state.phase === 'dragging' ? styles.stepOn : ''}>1 取卡</span>
        <span className={state.phase === 'snapped' || state.phase === 'screwed' ? styles.stepOn : ''}>2 插槽</span>
        <span className={ready ? styles.stepOn : ''}>3 拧螺丝</span>
      </div>

      <p className={styles.hint}>
        {state.phase === 'idle' || state.phase === 'error'
          ? '按住右墙托盘上的显卡，拖到机箱中间的金色插槽。拖拽时不会转视角。'
          : state.phase === 'dragging'
            ? '拖到最长的 PCIe x16 槽（金色标记），松手吸附。'
            : state.phase === 'snapped'
              ? '显卡已到位：点右墙螺丝刀（或下面按钮），再点显卡上的螺丝点。'
              : '显卡已拧好，可以交付。'}
      </p>

      <div className={styles.tools}>
        {toolButton('screwdriver', '🔧 十字螺丝刀')}
        {toolButton('tweezers', '🥢 镊子')}
        <button className={styles.tool} onClick={doScrew} disabled={state.phase !== 'snapped'}>拧螺丝</button>
      </div>

      {state.error && (
        <div className={styles.errorBox} role="alert">
          <b>{ERROR_TEXT[state.error]}</b>
          {card && (
            <div className={styles.card}>
              <span>知识卡 · {card.title}</span>
              <strong>{card.headline}</strong>
              <p>{card.body}</p>
            </div>
          )}
        </div>
      )}

      <div className={styles.foot}>
        <button className={styles.ghost} onClick={reset}>重置本件</button>
        {onKeyboardMode && <button className={styles.ghost} onClick={onKeyboardMode}>键盘模式</button>}
        {onFinish && (
          <button className={styles.primary} disabled={!ready} onClick={onFinish} title={ready ? '进入交付' : '先把显卡拖进插槽并拧好螺丝'}>
            装配完成，进入交付
          </button>
        )}
      </div>
      <p className={styles.attempts}>失误 {state.attempts} 次 · 所有失误都会说明原因，不扣钱</p>
    </section>
  )
}
