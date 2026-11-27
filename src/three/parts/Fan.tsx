import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { fanBladesGeometry } from '../geometry'
import type { PartMaterials } from '../materials'

interface FanProps {
  radius?: number
  blades?: number
  /** 每秒弧度，截图时可设 0 */
  spin?: number
  materials: PartMaterials
  /** 是否画外圈（机箱风扇用） */
  ring?: boolean
}

/** 可复用的风扇：叶片合并成单几何体 + 轮毂 + 外圈 */
export function Fan({ radius = 0.046, blades = 9, spin = 0.6, materials, ring = true }: FanProps) {
  const bladesGeo = useMemo(() => fanBladesGeometry(radius, blades), [radius, blades])
  const rotor = useRef<THREE.Group>(null)
  useFrame((_, delta) => {
    if (rotor.current) rotor.current.rotation.y += delta * spin
  })
  return (
    <group>
      <group ref={rotor}>
        <mesh geometry={bladesGeo} material={materials.fanBlade} />
        <mesh material={materials.darkPlastic} position={[0, 0.001, 0]}>
          <cylinderGeometry args={[radius * 0.24, radius * 0.26, 0.012, 20]} />
        </mesh>
      </group>
      {ring && (
        <mesh rotation-x={Math.PI / 2} material={materials.darkSteel}>
          <torusGeometry args={[radius * 0.99, 0.0035, 8, 40]} />
        </mesh>
      )}
    </group>
  )
}
