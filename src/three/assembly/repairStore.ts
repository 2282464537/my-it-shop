import { create } from 'zustand'
import type { ScreenGrade } from '../../game/phoneRepair'

interface RepairStageState {
  visible: boolean
  grade: ScreenGrade
  doneLayers: string[]
  activeLayer: string | null
  show: (grade: ScreenGrade) => void
  hide: () => void
  setGrade: (grade: ScreenGrade) => void
  setDone: (layers: string[]) => void
  setActive: (layer: string | null) => void
}

export const useRepairStage = create<RepairStageState>((set) => ({
  visible: false,
  grade: 'third',
  doneLayers: [],
  activeLayer: null,
  show: (grade) => set({ visible: true, grade, doneLayers: [], activeLayer: null }),
  hide: () => set({ visible: false, doneLayers: [], activeLayer: null }),
  setGrade: (grade) => set({ grade }),
  setDone: (doneLayers) => set({ doneLayers }),
  setActive: (activeLayer) => set({ activeLayer }),
}))
