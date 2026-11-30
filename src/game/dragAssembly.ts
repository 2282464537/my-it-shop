/** T32 拖拽装配纯状态机：不 import React / three，所有失败由输入决定，无随机。 */

export type DragPart = 'gpu'
export type DragTool = 'screwdriver' | 'tweezers'
export type DragPhase = 'idle' | 'dragging' | 'snapped' | 'screwed' | 'error'
export type DragError = 'wrong-slot' | 'no-tool' | 'wrong-tool' | 'dropped-outside'

export interface DragState {
  phase: DragPhase
  part: DragPart | null
  tool: DragTool | null
  error: DragError | null
  slot: 'gpu' | null
  attempts: number
}

/** 合格落点：GPU 槽；距离阈值 0.06m（实现可微调，测试锁行为） */
export const GPU_SLOT = 'gpu'
export const SNAP_DISTANCE = 0.06

export function resetDrag(): DragState {
  return { phase: 'idle', part: null, tool: null, error: null, slot: null, attempts: 0 }
}

export function beginDrag(part: DragPart): DragState {
  return { phase: 'dragging', part, tool: null, error: null, slot: null, attempts: 0 }
}

export function selectTool(s: DragState, tool: DragTool): DragState {
  if (s.phase === 'screwed') return s
  const clearsToolError = s.error === 'no-tool' || s.error === 'wrong-tool'
  return { ...s, tool, error: clearsToolError ? null : s.error }
}

export function dropAt(s: DragState, slot: string | null, distance: number): DragState {
  if (s.phase !== 'dragging' || s.part !== 'gpu') return s
  if (slot === GPU_SLOT && distance <= SNAP_DISTANCE) {
    return { ...s, phase: 'snapped', part: 'gpu', slot: 'gpu', error: null }
  }
  if (slot && slot !== GPU_SLOT) {
    return { ...s, phase: 'error', part: null, slot: null, error: 'wrong-slot', attempts: s.attempts + 1 }
  }
  // 桌面空白，或靠近 GPU 槽但还没进阈值：回原位，不摔坏
  return { ...s, phase: 'idle', part: null, slot: null, error: 'dropped-outside', attempts: s.attempts + 1 }
}

export function screw(s: DragState): DragState {
  if (s.phase !== 'snapped' || s.part !== 'gpu' || s.slot !== 'gpu') return s
  if (!s.tool) {
    return { ...s, phase: 'snapped', error: 'no-tool', attempts: s.attempts + 1 }
  }
  if (s.tool !== 'screwdriver') {
    return { ...s, phase: 'snapped', error: 'wrong-tool', attempts: s.attempts + 1 }
  }
  return { ...s, phase: 'screwed', error: null }
}

/** 日循环 Workbench 用来判断「显卡是否装好」 */
export function isGpuReady(s: DragState): boolean {
  return s.phase === 'screwed' && s.part === 'gpu' && s.slot === 'gpu'
}
