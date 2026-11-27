export interface PerfSnapshot {
  fps: number
  calls: number
  tris: number
}

type Listener = (perf: PerfSnapshot) => void

let current: PerfSnapshot = { fps: 0, calls: 0, tris: 0 }
const listeners = new Set<Listener>()

export function publishPerf(perf: PerfSnapshot) {
  current = perf
  listeners.forEach((l) => l(perf))
}

export function subscribeFps(listener: Listener): () => void {
  listeners.add(listener)
  listener(current)
  return () => {
    listeners.delete(listener)
  }
}
