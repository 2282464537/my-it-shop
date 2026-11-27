import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { GRADE_COLOR } from '../../game/phoneRepair'
import { useSettings } from '../../game/settings'
import { useRepairStage } from './repairStore'

const PHONE_POS: [number, number, number] = [0.16, 0.753, -0.42]

/** 简化叠层：机身 → 屏幕 → 排线/电池 → 后盖；已拆层向上浮起并轻微倾斜 */
export function PhoneRepair3D() {
  const visible = useRepairStage((s) => s.visible)
  const doneLayers = useRepairStage((s) => s.doneLayers)
  const grade = useRepairStage((s) => s.grade)
  const activeLayer = useRepairStage((s) => s.activeLayer)
  const reducedMotion = useSettings((s) => s.reducedMotion)
  const screenRef = useRef<THREE.Group>(null)
  const cableRef = useRef<THREE.Group>(null)
  const backRef = useRef<THREE.Group>(null)
  const tRef = useRef(0)

  useFrame((_, delta) => {
    if (!visible) return
    tRef.current += delta
    const smooth = reducedMotion ? 1 : 1 - Math.pow(0.001, delta)
    const set = (ref: React.RefObject<THREE.Group>, done: boolean, baseY: number, upY: number, tilt: number, active: boolean) => {
      const g = ref.current
      if (!g) return
      const targetY = done ? upY : baseY
      g.position.y += (targetY - g.position.y) * smooth
      const targetRot = done ? tilt : 0
      g.rotation.z += (targetRot - g.rotation.z) * smooth
      const targetScale = active ? 1.04 + Math.sin(tRef.current * 18) * 0.02 : 1
      g.scale.x += (targetScale - g.scale.x) * smooth
      g.scale.y += (targetScale - g.scale.y) * smooth
      g.scale.z += (targetScale - g.scale.z) * smooth
    }
    set(screenRef, doneLayers.includes('screen'), 0.01, 0.19, 0.12, activeLayer === 'screen')
    set(cableRef, doneLayers.includes('cable'), 0.018, 0.13, -0.2, activeLayer === 'cable')
    set(backRef, doneLayers.includes('back'), 0.026, 0.09, 0.3, activeLayer === 'back')
  })

  if (!visible) return null

  return (
    <group position={PHONE_POS} scale={1.35}>
      {/* 机身底板 */}
      <mesh position={[0, 0.005, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.092, 0.01, 0.178]} />
        <meshStandardMaterial color="#1d2226" metalness={0.75} roughness={0.32} />
      </mesh>
      {/* 屏幕总成（按档位染色） */}
      <group ref={screenRef} position={[0, 0.01, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.09, 0.004, 0.174]} />
          <meshStandardMaterial color={GRADE_COLOR[grade]} metalness={0.25} roughness={0.12} emissive={GRADE_COLOR[grade]} emissiveIntensity={0.18} />
        </mesh>
        <mesh position={[0, 0.003, 0.06]}>
          <boxGeometry args={[0.012, 0.001, 0.012]} />
          <meshStandardMaterial color="#101417" roughness={0.4} />
        </mesh>
      </group>
      {/* 排线 + 电池 */}
      <group ref={cableRef} position={[0, 0.018, 0]}>
        <mesh position={[-0.012, 0, 0.004]}>
          <boxGeometry args={[0.032, 0.003, 0.1]} />
          <meshStandardMaterial color="#c98a3a" metalness={0.4} roughness={0.5} />
        </mesh>
        <mesh position={[0.022, 0, -0.035]}>
          <boxGeometry args={[0.04, 0.005, 0.07]} />
          <meshStandardMaterial color="#2c3237" metalness={0.5} roughness={0.5} />
        </mesh>
      </group>
      {/* 后盖 */}
      <group ref={backRef} position={[0, 0.026, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.094, 0.005, 0.18]} />
          <meshStandardMaterial color="#343b41" metalness={0.8} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.0035, 0.055]}>
          <cylinderGeometry args={[0.012, 0.012, 0.002, 20]} />
          <meshStandardMaterial color="#0d1114" metalness={0.6} roughness={0.2} />
        </mesh>
      </group>
      <pointLight position={[0.02, 0.16, 0.08]} intensity={0.5} distance={0.6} color="#ffe9d0" />
      {/* 维修垫 */}
      <mesh position={[0, -0.003, 0]} receiveShadow>
        <boxGeometry args={[0.24, 0.004, 0.3]} />
        <meshStandardMaterial color="#3d4a43" roughness={0.9} />
      </mesh>
    </group>
  )
}
