import { create } from 'zustand'
import { useSettings, type QualityMode } from '../game/settings'

export type ResolvedQuality = 'high' | 'perf'

interface QualityState {
  resolved: ResolvedQuality
  lowStreak: number
  highStreak: number
  report: (fps: number, mode?: QualityMode) => void
  reset: () => void
}

const LOW_FPS = 48
const HIGH_FPS = 58
const DOWNGRADE_SAMPLES = 6
const UPGRADE_SAMPLES = 20

/** 自动画质：连续约 3 秒低于 48fps 切性能模式；稳定 10 秒再回升 */
export const useQuality = create<QualityState>((set, get) => ({
  resolved: 'high',
  lowStreak: 0,
  highStreak: 0,
  report: (fps, mode) => {
    const qualityMode = mode ?? useSettings.getState().quality
    if (qualityMode !== 'auto') return
    if (!Number.isFinite(fps) || fps <= 0) return
    const low = fps < LOW_FPS
    const high = fps >= HIGH_FPS
    const s = get()
    const lowStreak = low ? s.lowStreak + 1 : 0
    const highStreak = high ? s.highStreak + 1 : 0
    let resolved = s.resolved
    if (resolved === 'high' && lowStreak >= DOWNGRADE_SAMPLES) resolved = 'perf'
    if (resolved === 'perf' && highStreak >= UPGRADE_SAMPLES) resolved = 'high'
    if (lowStreak !== s.lowStreak || highStreak !== s.highStreak || resolved !== s.resolved) {
      set({ lowStreak, highStreak, resolved })
    }
  },
  reset: () => set({ resolved: 'high', lowStreak: 0, highStreak: 0 }),
}))

export function useEffectiveQuality(): ResolvedQuality {
  const mode = useSettings((s) => s.quality)
  const resolved = useQuality((s) => s.resolved)
  if (mode === 'perf') return 'perf'
  if (mode === 'high') return 'high'
  return resolved
}
