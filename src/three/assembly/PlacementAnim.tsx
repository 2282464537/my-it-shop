import { useEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { SlotId } from '../../game/assembly'
import {
  SLOT_COLOR,
  SLOT_SNAP,
  advancePlacement,
  createPlacement,
  placementSoundCue,
  skipPlacement,
  type PlacementState,
} from '../../game/placement'
import { useSettings } from '../../game/settings'
import { playPlacementCue } from './placementAudio'
import { setPlacementListener, type PlacementEvent, type PlacementRequest } from './placementBus'

/** 简化机箱舞台：放在 Workbench 台面上，局部坐标与 placement.ts 的吸附点一致 */
const STAGE_POS: [number, number, number] = [0.04, 0.752, -0.46]

const PART_SIZE: Record<SlotId, [number, number, number]> = {
  mb: [0.2, 0.22, 0.012],
  cpu: [0.055, 0.055, 0.008],
  cooler: [0.09, 0.11, 0.06],
  mem: [0.13, 0.035, 0.01],
  m2: [0.08, 0.022, 0.006],
  gpu: [0.21, 0.055, 0.035],
  psu: [0.15, 0.08, 0.13],
  post: [0.035, 0.02, 0.02],
}

const TRAY_SLOTS = Object.keys(SLOT_SNAP) as SlotId[]

function slotPos(slot: SlotId): [number, number, number] {
  const p = SLOT_SNAP[slot]
  return [p.x, p.y, p.z]
}

export function PlacementAnim() {
  const [placed, setPlaced] = useState<Partial<Record<SlotId, string>>>({})
  const activeRef = useRef<PlacementState | null>(null)
  const requestRef = useRef<PlacementRequest | null>(null)
  const partRef = useRef<THREE.Group>(null)
  const screwRef = useRef<THREE.Group>(null)

  useEffect(() => {
    const handle = (event: PlacementEvent) => {
      if (event.type === 'play') {
        requestRef.current = event
        const reduced = useSettings.getState().reducedMotion
        if (reduced) {
          activeRef.current = null
          setPlaced((prev) => ({ ...prev, [event.slotId]: event.partId }))
          event.onPhase?.('done')
          event.onDone?.()
          playPlacementCue('done')
          return
        }
        activeRef.current = createPlacement(event.partId, event.slotId, { timing: event.timing })
        setPlaced((prev) => {
          const next = { ...prev }
          delete next[event.slotId]
          return next
        })
        event.onPhase?.('flying')
        playPlacementCue('whoosh')
      } else if (event.type === 'remove') {
        setPlaced((prev) => {
          const next = { ...prev }
          delete next[event.slotId]
          return next
        })
      } else if (event.type === 'skip') {
        if (activeRef.current) activeRef.current = skipPlacement(activeRef.current)
      } else {
        activeRef.current = null
        requestRef.current = null
        setPlaced({})
      }
    }
    setPlacementListener(handle)
    return () => setPlacementListener(null)
  }, [])

  useFrame((_, delta) => {
    const s = activeRef.current
    if (!s) {
      if (partRef.current) partRef.current.visible = false
      if (screwRef.current) screwRef.current.visible = false
      return
    }
    if (s.phase === 'done') return
    const next = advancePlacement(s, Math.min(delta, 0.12) * 1000)
    activeRef.current = next
    if (partRef.current) {
      const size = PART_SIZE[next.slotId]
      partRef.current.visible = true
      partRef.current.position.set(next.position.x, next.position.y, next.position.z)
      partRef.current.scale.set(size[0] * next.scale, size[1] * next.scale, size[2] * next.scale)
      partRef.current.rotation.y = next.rotationY
    }
    if (screwRef.current) {
      const target = SLOT_SNAP[next.slotId]
      screwRef.current.visible = next.phase === 'screwing'
      screwRef.current.position.set(target.x, target.y + 0.12, target.z + 0.05)
      screwRef.current.rotation.y = next.screwAngle
    }
    const cue = placementSoundCue(s.phase, next.phase)
    if (cue) {
      playPlacementCue(cue)
      requestRef.current?.onPhase?.(next.phase)
    }
    if (next.phase === 'done') {
      const req = requestRef.current
      activeRef.current = null
      requestRef.current = null
      setPlaced((prev) => ({ ...prev, [next.slotId]: next.partId }))
      req?.onDone?.()
    }
  })

  return (
    <group position={STAGE_POS}>
      {/* 简化机箱壳体（开口朝前，便于看到内部插槽） */}
      <mesh position={[-0.18, 0.18, -0.17]} castShadow receiveShadow>
        <boxGeometry args={[0.34, 0.36, 0.008]} />
        <meshStandardMaterial color="#2b3034" metalness={0.65} roughness={0.38} />
      </mesh>
      <mesh position={[-0.35, 0.18, -0.01]} castShadow receiveShadow>
        <boxGeometry args={[0.008, 0.36, 0.32]} />
        <meshStandardMaterial color="#343a3f" metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh position={[-0.18, 0.006, -0.01]} receiveShadow>
        <boxGeometry args={[0.34, 0.012, 0.32]} />
        <meshStandardMaterial color="#2b3034" metalness={0.6} roughness={0.45} />
      </mesh>
      <mesh position={[-0.18, 0.354, -0.01]} castShadow>
        <boxGeometry args={[0.34, 0.012, 0.32]} />
        <meshStandardMaterial color="#2b3034" metalness={0.6} roughness={0.45} />
      </mesh>

      {/* 插槽吸附点 */}
      {TRAY_SLOTS.map((slot) => (
        <mesh key={slot} position={[SLOT_SNAP[slot].x, SLOT_SNAP[slot].y - 0.012, SLOT_SNAP[slot].z]}>
          <boxGeometry args={[0.055, 0.004, 0.04]} />
          <meshStandardMaterial
            color={SLOT_COLOR[slot]}
            emissive={SLOT_COLOR[slot]}
            emissiveIntensity={0.45}
            metalness={0.25}
            roughness={0.5}
          />
        </mesh>
      ))}

      {/* 已放置配件（简化方块） */}
      {(Object.keys(placed) as SlotId[]).map((slot) => (
        <mesh key={'placed-' + slot} position={slotPos(slot)} castShadow>
          <boxGeometry args={PART_SIZE[slot]} />
          <meshStandardMaterial color={SLOT_COLOR[slot]} metalness={0.5} roughness={0.35} />
        </mesh>
      ))}

      {/* 托盘 */}
      <mesh position={[0.46, 0.004, 0.14]} receiveShadow>
        <boxGeometry args={[0.36, 0.008, 0.24]} />
        <meshStandardMaterial color="#3a3f42" metalness={0.35} roughness={0.6} />
      </mesh>
      {TRAY_SLOTS.map((slot, i) => (
        <mesh key={'tray-' + slot} position={[0.31 + (i % 4) * 0.085, 0.018, 0.07 + Math.floor(i / 4) * 0.09]}>
          <boxGeometry args={[0.055, 0.022, 0.045]} />
          <meshStandardMaterial color={SLOT_COLOR[slot]} metalness={0.35} roughness={0.45} />
        </mesh>
      ))}

      {/* 飞入的配件 */}
      <group ref={partRef} visible={false}>
        <mesh castShadow>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#e7b46a" metalness={0.55} roughness={0.28} emissive="#6b4a1f" emissiveIntensity={0.35} />
        </mesh>
      </group>

      {/* 螺丝刀：螺丝阶段出现并旋转 */}
      <group ref={screwRef} visible={false} scale={1.6}>
        <mesh position={[0, 0.08, 0]}>
          <cylinderGeometry args={[0.005, 0.005, 0.16, 10]} />
          <meshStandardMaterial color="#c3ccd4" metalness={0.95} roughness={0.12} />
        </mesh>
        <mesh position={[0, 0.165, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 0.075, 12]} />
          <meshStandardMaterial color="#2f3438" metalness={0.3} roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.17, 0]} rotation-y={Math.PI / 2}>
          <boxGeometry args={[0.012, 0.01, 0.13]} />
          <meshStandardMaterial color="#e7b46a" metalness={0.6} roughness={0.3} emissive="#8a6a30" emissiveIntensity={0.35} />
        </mesh>
        <mesh position={[0, -0.008, 0]}>
          <boxGeometry args={[0.02, 0.012, 0.02]} />
          <meshStandardMaterial color="#e7b46a" metalness={0.8} roughness={0.25} emissive="#8a6a30" emissiveIntensity={0.5} />
        </mesh>
      </group>
    </group>
  )
}
