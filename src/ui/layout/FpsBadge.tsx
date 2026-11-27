import { useEffect, useState } from 'react'
import styles from './Hud.module.css'
import { subscribeFps, type PerfSnapshot } from './fpsStore'

export function FpsBadge({ showStats = false }: { showStats?: boolean }) {
  const [perf, setPerf] = useState<PerfSnapshot>({ fps: 0, calls: 0, tris: 0 })
  useEffect(() => subscribeFps(setPerf), [])
  return (
    <div className={styles.fps}>
      <span className={styles.fpsValue}>{perf.fps || '--'}</span>
      <span className={styles.fpsUnit}>FPS</span>
      {showStats && (
        <span className={styles.fpsStats}>
          {perf.calls} calls · {(perf.tris / 1000).toFixed(0)}k tris
        </span>
      )}
    </div>
  )
}
