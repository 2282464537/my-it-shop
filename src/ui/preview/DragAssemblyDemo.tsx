import { DragAssemblyPanel } from '../game/DragAssemblyPanel'

export function DragAssemblyDemo() {
  return (
    <div style={{ position: 'fixed', left: 24, top: 96, zIndex: 30 }}>
      <DragAssemblyPanel title="T33 · 单件拖拽装配" />
    </div>
  )
}
