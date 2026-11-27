/** T4 放置动画：托盘→插槽的纯状态机（无 DOM、无 three，可单测） */
import type { SlotId } from './assembly'

export interface Vec3 {
  x: number
  y: number
  z: number
}

export type PlacementPhase = 'flying' | 'snapping' | 'screwing' | 'done'

export interface PlacementTiming {
  /** 托盘→插槽的飞行补间（0–1s） */
  flyMs: number
  /** 到位吸附下压 */
  snapMs: number
  /** 螺丝旋转阶段 */
  screwMs: number
  screwTurns: number
}

export const DEFAULT_TIMING: PlacementTiming = { flyMs: 620, snapMs: 160, screwMs: 220, screwTurns: 2.5 }

/** 动画舞台局部坐标（米）。舞台由 PlacementAnim 放在 Workbench 台面上。 */
export const TRAY_ANCHOR: Vec3 = { x: 0.46, y: 0.015, z: 0.14 }

/** 每个槽位的吸附点（舞台局部坐标）。 */
export const SLOT_SNAP: Record<SlotId, Vec3> = {
  mb: { x: -0.16, y: 0.19, z: 0 },
  cpu: { x: -0.16, y: 0.245, z: 0.02 },
  cooler: { x: -0.13, y: 0.265, z: 0.02 },
  mem: { x: -0.09, y: 0.235, z: 0.08 },
  m2: { x: -0.12, y: 0.15, z: 0.035 },
  gpu: { x: -0.02, y: 0.14, z: 0.045 },
  psu: { x: -0.02, y: 0.055, z: -0.09 },
  post: { x: -0.16, y: 0.35, z: 0.14 },
}

export const SLOT_COLOR: Record<SlotId, string> = {
  mb: '#c9a06a',
  cpu: '#d8dde3',
  cooler: '#8fa3b5',
  mem: '#7fc0a8',
  m2: '#b58fd8',
  gpu: '#d8b46a',
  psu: '#8a9aa8',
  post: '#e7b46a',
}

export interface PlacementState {
  partId: string
  slotId: SlotId
  phase: PlacementPhase
  /** 已播放毫秒 */
  elapsed: number
  /** 总时长（毫秒） */
  total: number
  timing: PlacementTiming
  position: Vec3
  scale: number
  rotationY: number
  /** 螺丝旋转角（弧度），吸附后从 0 转到 screwTurns*2π */
  screwAngle: number
}

function clamp01(t: number): number {
  return Math.min(1, Math.max(0, t))
}

/** 慢进慢出，适合托盘到插槽的手感 */
export function easeInOutCubic(t: number): number {
  const x = clamp01(t)
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}

export function easeOutQuad(t: number): number {
  const x = clamp01(t)
  return 1 - (1 - x) * (1 - x)
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

export function lerpVec3(a: Vec3, b: Vec3, t: number): Vec3 {
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t) }
}

export function placementTotal(timing: PlacementTiming = DEFAULT_TIMING): number {
  return timing.flyMs + timing.snapMs + timing.screwMs
}

export interface CreatePlacementOptions {
  timing?: PlacementTiming
  /** 无障碍/减少动效：直接落到吸附点 */
  reducedMotion?: boolean
}

export function createPlacement(
  partId: string,
  slotId: SlotId,
  options: CreatePlacementOptions = {},
): PlacementState {
  const timing = options.timing ?? DEFAULT_TIMING
  const target = SLOT_SNAP[slotId]
  const base: PlacementState = {
    partId,
    slotId,
    phase: 'flying',
    elapsed: 0,
    total: placementTotal(timing),
    timing,
    position: { ...TRAY_ANCHOR },
    scale: 1.06,
    rotationY: -0.5,
    screwAngle: 0,
  }
  if (options.reducedMotion) return skipPlacement(base)
  return base
}

function withPhase(s: PlacementState, phase: PlacementPhase, elapsed: number): PlacementState {
  const timing = s.timing
  const fly = timing.flyMs
  const snap = timing.snapMs
  const target = SLOT_SNAP[s.slotId]
  if (phase === 'flying') {
    const t = easeInOutCubic(elapsed / fly)
    return {
      ...s,
      phase,
      elapsed,
      position: lerpVec3(TRAY_ANCHOR, target, t),
      scale: lerp(1.06, 1, t),
      rotationY: lerp(-0.5, 0, t),
      screwAngle: 0,
    }
  }
  if (phase === 'snapping') {
    const t = clamp01((elapsed - fly) / snap)
    return {
      ...s,
      phase,
      elapsed,
      position: { ...target, y: target.y - 0.006 * Math.sin(Math.PI * t) },
      scale: 1 + 0.05 * Math.sin(Math.PI * t),
      rotationY: 0,
      screwAngle: 0,
    }
  }
  if (phase === 'screwing') {
    const t = clamp01((elapsed - fly - snap) / timing.screwMs)
    return {
      ...s,
      phase,
      elapsed,
      position: { ...target },
      scale: 1,
      rotationY: 0,
      screwAngle: easeOutQuad(t) * timing.screwTurns * Math.PI * 2,
    }
  }
  return {
    ...s,
    phase: 'done',
    elapsed: s.total,
    position: { ...target },
    scale: 1,
    rotationY: 0,
    screwAngle: timing.screwTurns * Math.PI * 2,
  }
}

/** 推进动画；纯函数，deltaMs 可任意大（内部夹紧到结束） */
export function advancePlacement(state: PlacementState, deltaMs: number): PlacementState {
  if (state.phase === 'done') return state
  const elapsed = Math.min(state.total, state.elapsed + Math.max(0, deltaMs))
  const fly = state.timing.flyMs
  const snap = state.timing.snapMs
  if (elapsed < fly) return withPhase(state, 'flying', elapsed)
  if (elapsed < fly + snap) return withPhase(state, 'snapping', elapsed)
  if (elapsed < state.total) return withPhase(state, 'screwing', elapsed)
  return withPhase(state, 'done', state.total)
}

/** 跳过动画：直接到完成态 */
export function skipPlacement(state: PlacementState): PlacementState {
  return withPhase(state, 'done', state.total)
}

export function placementProgress(state: PlacementState): number {
  return state.total > 0 ? clamp01(state.elapsed / state.total) : 1
}

export type PlacementSound = 'whoosh' | 'snap' | 'screw' | 'done'

/** 阶段切换时的音效提示（纯映射，方便测试与静音） */
export function placementSoundCue(from: PlacementPhase, to: PlacementPhase): PlacementSound | null {
  if (from === to) return null
  if (to === 'snapping') return 'snap'
  if (to === 'screwing') return 'screw'
  if (to === 'done') return 'done'
  if (to === 'flying') return 'whoosh'
  return null
}
