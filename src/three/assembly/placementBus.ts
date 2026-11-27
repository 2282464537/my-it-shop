import type { SlotId } from '../../game/assembly'
import type { PlacementPhase, PlacementTiming } from '../../game/placement'

export interface PlacementRequest {
  partId: string
  slotId: SlotId
  label?: string
  /** 演示/录制可放慢节奏；默认 1s 不改 */
  timing?: PlacementTiming
  onPhase?: (phase: PlacementPhase) => void
  onDone?: () => void
}

export type PlacementEvent =
  | ({ type: 'play' } & PlacementRequest)
  | { type: 'remove'; slotId: SlotId }
  | { type: 'skip' }
  | { type: 'clear' }

type Listener = (event: PlacementEvent) => void

let listener: Listener | null = null

export function setPlacementListener(next: Listener | null) {
  listener = next
}

/** 请求播放一次托盘→插槽动画；没有 3D 场景时直接完成，保证功能可用 */
export function playPlacement(request: PlacementRequest) {
  if (listener) listener({ type: 'play', ...request })
  else request.onDone?.()
}

export function removePlacement(slotId: SlotId) {
  listener?.({ type: 'remove', slotId })
}

export function skipPlacementAnim() {
  listener?.({ type: 'skip' })
}

export function clearPlacements() {
  listener?.({ type: 'clear' })
}
