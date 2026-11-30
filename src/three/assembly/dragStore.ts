import { create } from 'zustand'
import { beginDrag, resetDrag, screw, selectTool, type DragState, type DragTool } from '../../game/dragAssembly'

interface DragAssemblyStore {
  visible: boolean
  state: DragState
  show: () => void
  hide: () => void
  setState: (state: DragState) => void
  pickTool: (tool: DragTool) => void
  doScrew: () => void
  reset: () => void
}

export const useDragAssembly = create<DragAssemblyStore>((set, get) => ({
  visible: false,
  state: resetDrag(),
  show: () => set({ visible: true, state: resetDrag() }),
  hide: () => set({ visible: false, state: resetDrag() }),
  setState: (state) => set({ state }),
  pickTool: (tool) => set({ state: selectTool(get().state, tool) }),
  doScrew: () => set({ state: screw(get().state) }),
  reset: () => set({ state: beginDrag('gpu') }),
}))
