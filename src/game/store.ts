import { create } from 'zustand'

/** 游戏主状态（MVP）：只放跨模块共享字段，业务规则留在 src/sim */
export interface GameState {
  schemaVersion: number
  day: number
  cash: number
  reputation: number
  level: number
  upgrades: string[]
  tutorial: boolean
  ordersToday: number
  ordersLimit: number
  setCash: (n: number) => void
  addReputation: (n: number) => void
  nextDay: () => void
  buyUpgrade: (id: string, cost: number) => boolean
  toggleTutorial: () => void
  restore: (s: Partial<GameState>) => void
  reset: () => void
}

const initialState = {
  schemaVersion: 1,
  day: 1,
  cash: 12000,
  reputation: 50,
  level: 1,
  upgrades: [] as string[],
  tutorial: true,
  ordersToday: 0,
  ordersLimit: 3,
}

export const useGameStore = create<GameState>((set, get) => ({
  ...initialState,
  setCash: (n) => set({ cash: n }),
  addReputation: (n) => set((s) => ({ reputation: Math.max(0, Math.min(100, s.reputation + n)) })),
  nextDay: () =>
    set((s) => ({ day: s.day + 1, ordersToday: 0, ordersLimit: Math.min(8, 3 + Math.floor(s.level / 2)) })),
  buyUpgrade: (id, cost) => {
    const s = get()
    if (s.cash < cost || s.upgrades.includes(id)) return false
    set({ cash: s.cash - cost, upgrades: [...s.upgrades, id], level: s.level + 1 })
    return true
  },
  toggleTutorial: () => set((s) => ({ tutorial: !s.tutorial })),
  restore: (partial) => set((s) => ({ ...s, ...partial })),
  reset: () => set({ ...initialState }),
}))

export const initialGameState = initialState
