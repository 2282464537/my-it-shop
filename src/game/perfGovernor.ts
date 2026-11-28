/**
 * 自适应画质（纯函数，便于单测）
 *
 * 为什么需要：项目承诺"集显 60fps"，但集显机型差异大（Iris Xe ↔ Radeon 660M）。
 * 与其靠一台机器拍脑袋定死画质，不如让游戏自己看两个信号：
 *  1. 帧率（低于 48 连续 6 个采样 ≈ 3 秒 → 降档；高于 58 连续 20 个 ≈ 10 秒 → 回升）
 *  2. 场景开销（draw calls > 140 或 tris > 250k 连续 3 次 → 直接降档）
 * 第二个信号是给集显兜底的：有些机器帧率读数还凑合，但调用数已经贴在天花板上，
 * 再叠加一个弹层就会掉帧——提前降档比掉帧后再救体验更好。
 */

export type ResolvedQuality = 'high' | 'perf'

export const LOW_FPS = 48
export const HIGH_FPS = 58
export const DOWNGRADE_SAMPLES = 6
export const UPGRADE_SAMPLES = 20
export const CALLS_BUDGET = 140
export const TRIS_BUDGET = 250000
export const OVER_BUDGET_SAMPLES = 3

export interface PerfCost {
  calls?: number
  tris?: number
}

export interface GovernorState {
  resolved: ResolvedQuality
  lowStreak: number
  highStreak: number
  overBudgetStreak: number
}

export interface GovernorInput extends GovernorState {
  fps: number
  cost?: PerfCost
}

/** 场景开销是否已经超出预算（draw calls / 三角面） */
export function overBudget(cost?: PerfCost): boolean {
  if (!cost) return false
  const calls = cost.calls ?? 0
  const tris = cost.tris ?? 0
  return calls > CALLS_BUDGET || tris > TRIS_BUDGET
}

/** 一个采样后的新状态（纯函数，不读环境、不写状态） */
export function decideQuality(input: GovernorInput): GovernorState {
  const { resolved, lowStreak, highStreak, overBudgetStreak, fps, cost } = input
  if (!Number.isFinite(fps) || fps <= 0) return { resolved, lowStreak, highStreak, overBudgetStreak }

  const low = fps < LOW_FPS
  const high = fps >= HIGH_FPS
  const over = overBudget(cost)

  const nextLow = low ? lowStreak + 1 : 0
  const nextOver = over ? overBudgetStreak + 1 : 0
  const nextHigh = high && !over ? highStreak + 1 : 0

  if (resolved === 'high' && (nextLow >= DOWNGRADE_SAMPLES || nextOver >= OVER_BUDGET_SAMPLES)) {
    return { resolved: 'perf', lowStreak: 0, highStreak: 0, overBudgetStreak: 0 }
  }
  if (resolved === 'perf' && nextHigh >= UPGRADE_SAMPLES) {
    return { resolved: 'high', lowStreak: 0, highStreak: 0, overBudgetStreak: 0 }
  }
  return { resolved, lowStreak: nextLow, highStreak: nextHigh, overBudgetStreak: nextOver }
}

/** 降档后的实际渲染参数（App.tsx 与文档共用，避免两处写死） */
export function renderParams(resolved: ResolvedQuality): { dpr: number | [number, number]; shadows: boolean } {
  return resolved === 'perf' ? { dpr: 1, shadows: false } : { dpr: [1, 1.5], shadows: true }
}
