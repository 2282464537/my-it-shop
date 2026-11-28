import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { publishPerf } from '../ui/layout/fpsStore'
import { useQuality } from './qualityStore'

/** 采样真实帧率 + 场景静态开销（避免受 transmission 额外渲染通道影响） */
export function FpsProbe() {
  const acc = useRef({ frames: 0, time: 0 })
  useFrame((state, delta) => {
    acc.current.frames += 1
    acc.current.time += delta
    if (acc.current.time < 0.5) return
    let calls = 0
    let tris = 0
    state.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh & { isInstancedMesh?: boolean; count?: number }
      if (!(mesh as any).isMesh || !mesh.visible) return
      const geo = mesh.geometry as THREE.BufferGeometry | undefined
      if (!geo) return
      calls += 1
      const count = geo.index ? geo.index.count : geo.attributes.position?.count ?? 0
      const instances = (mesh as any).isInstancedMesh ? (mesh as any).count : 1
      tris += (count / 3) * instances
    })
    const fps = Math.round(acc.current.frames / acc.current.time)
    publishPerf({ fps, calls, tris })
    useQuality.getState().report(fps, undefined, { calls, tris })
    acc.current.frames = 0
    acc.current.time = 0
  })
  return null
}
