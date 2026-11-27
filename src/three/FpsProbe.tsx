import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { publishPerf } from '../ui/layout/fpsStore'

/** 采样真实帧率与渲染开销，供 HUD 显示（不看 FPS 无法判断性能预算） */
export function FpsProbe() {
  const acc = useRef({ frames: 0, time: 0 })
  useFrame((state, delta) => {
    acc.current.frames += 1
    acc.current.time += delta
    if (acc.current.time >= 0.5) {
      const info = state.gl.info.render
      publishPerf({
        fps: Math.round(acc.current.frames / acc.current.time),
        calls: info.calls,
        tris: info.triangles,
      })
      acc.current.frames = 0
      acc.current.time = 0
    }
  })
  return null
}
