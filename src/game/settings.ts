import { create } from 'zustand'

export type QualityMode = 'auto' | 'high' | 'perf'

export interface SettingsData {
  volume: number
  muted: boolean
  reducedMotion: boolean
  highContrast: boolean
  quality: QualityMode
}

interface SettingsActions {
  setVolume: (v: number) => void
  setMuted: (v: boolean) => void
  setReducedMotion: (v: boolean) => void
  setHighContrast: (v: boolean) => void
  setQuality: (v: QualityMode) => void
  resetSettings: () => void
}

const KEY = 'my-it-shop:settings'

const DEFAULTS: SettingsData = {
  volume: 0.7,
  muted: false,
  reducedMotion: false,
  highContrast: false,
  quality: 'auto',
}

function load(): SettingsData {
  if (typeof window === 'undefined') return { ...DEFAULTS }
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { ...DEFAULTS }
    const parsed = JSON.parse(raw) as Partial<SettingsData>
    return {
      volume: typeof parsed.volume === 'number' ? Math.min(1, Math.max(0, parsed.volume)) : DEFAULTS.volume,
      muted: Boolean(parsed.muted),
      reducedMotion: Boolean(parsed.reducedMotion),
      highContrast: Boolean(parsed.highContrast),
      quality: parsed.quality === 'high' || parsed.quality === 'perf' ? parsed.quality : 'auto',
    }
  } catch {
    return { ...DEFAULTS }
  }
}

function persist(data: SettingsData) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(KEY, JSON.stringify(data))
  } catch {
    /* private mode: keep in memory */
  }
}

export const useSettings = create<SettingsData & SettingsActions>((set, get) => ({
  ...load(),
  setVolume: (volume) => {
    const next = { ...pick(get()), volume: Math.min(1, Math.max(0, volume)) }
    persist(next)
    set(next)
  },
  setMuted: (muted) => {
    const next = { ...pick(get()), muted }
    persist(next)
    set(next)
  },
  setReducedMotion: (reducedMotion) => {
    const next = { ...pick(get()), reducedMotion }
    persist(next)
    set(next)
  },
  setHighContrast: (highContrast) => {
    const next = { ...pick(get()), highContrast }
    persist(next)
    set(next)
  },
  setQuality: (quality) => {
    const next = { ...pick(get()), quality }
    persist(next)
    set(next)
  },
  resetSettings: () => {
    persist(DEFAULTS)
    set({ ...DEFAULTS })
  },
}))

function pick(s: SettingsData): SettingsData {
  return {
    volume: s.volume,
    muted: s.muted,
    reducedMotion: s.reducedMotion,
    highContrast: s.highContrast,
    quality: s.quality,
  }
}

export function getSettingsData(): SettingsData {
  return pick(useSettings.getState())
}
