import { create } from 'zustand'
import { useSettings, type QualityMode } from '../game/settings'
import { decideQuality, renderParams, type PerfCost, type ResolvedQuality } from '../game/perfGovernor'

export type { ResolvedQuality }

interface QualityState {
  resolved: ResolvedQuality
  lowStreak: number
  highStreak: number
  overBudgetStreak: number
  /** 每次采样上报：fps 必填，场景开销可选（draw calls / tris） */
  report: (fps: number, mode?: QualityMode, cost?: PerfCost) => void
  reset: () => void
}

/**
 * 自动画质：判定逻辑全在 game/perfGovernor.ts（纯函数、可单测），
 * 这里只负责"读设置 → 算一次 → 写回"。
 */
export const useQuality = create<QualityState>((set, get) => ({
  resolved: 'high',
  lowStreak: 0,
  highStreak: 0,
  overBudgetStreak: 0,
  report: (fps, mode, cost) => {
    const qualityMode = mode ?? useSettings.getState().quality
    if (qualityMode !== 'auto') return
    const s = get()
    const next = decideQuality({
      resolved: s.resolved,
      lowStreak: s.lowStreak,
      highStreak: s.highStreak,
      overBudgetStreak: s.overBudgetStreak,
      fps,
      cost,
    })
    if (
      next.resolved !== s.resolved ||
      next.lowStreak !== s.lowStreak ||
      next.highStreak !== s.highStreak ||
      next.overBudgetStreak !== s.overBudgetStreak
    ) {
      set(next)
    }
  },
  reset: () => set({ resolved: 'high', lowStreak: 0, highStreak: 0, overBudgetStreak: 0 }),
}))

export function useEffectiveQuality(): ResolvedQuality {
  const mode = useSettings((s) => s.quality)
  const resolved = useQuality((s) => s.resolved)
  if (mode === 'perf') return 'perf'
  if (mode === 'high') return 'high'
  return resolved
}

/** 当前画质对应的渲染参数（dpr / 阴影），App.tsx 直接消费 */
export function useRenderParams(): { dpr: number | [number, number]; shadows: boolean } {
  return renderParams(useEffectiveQuality())
}
