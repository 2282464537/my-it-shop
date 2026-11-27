import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { fanBladesGeometry, fanFrameGeometry, mergedCylinders } from '../geometry'
import type { PartMaterials } from '../materials'

interface FanProps {
  radius?: number
  blades?: number
  /** 每秒弧度 */
  spin?: number
  materials: PartMaterials
  /** 是否画方形边框（机箱风扇） */
  frame?: boolean
}

/** 曲面叶片风扇：11 片曲面桨叶 + 轮毂 + 三颗固定螺丝 */
export function Fan({ radius = 0.048, blades = 11, spin = 0.6, materials, frame = false }: FanProps) {
  const bladesGeo = useMemo(() => fanBladesGeometry(radius, blades), [radius, blades])
  const hubGeo = useMemo(() => new THREE.CylinderGeometry(radius * 0.27, radius * 0.29, 0.016, 28), [radius])
  const capGeo = useMemo(() => new THREE.CylinderGeometry(radius * 0.2, radius * 0.24, 0.006, 24), [radius])
  const screwsGeo = useMemo(
    () =>
      mergedCylinders(
        [0, 1, 2].map((i) => {
          const a = (i / 3) * Math.PI * 2
          return {
            radius: 0.0016,
            length: 0.0035,
            pos: [Math.cos(a) * radius * 0.155, 0.0105, Math.sin(a) * radius * 0.155] as [number, number, number],
            axis: 'y' as const,
          }
        }),
      ),
    [radius],
  )
  const frameGeo = useMemo(() => (frame ? fanFrameGeometry(radius) : null), [frame, radius])
  const rotor = useRef<THREE.Group>(null)

  useFrame((_, delta) => {
    if (rotor.current) rotor.current.rotation.y += delta * spin
  })

  return (
    <group>
      <group ref={rotor}>
        <mesh geometry={bladesGeo} material={materials.fanBlade} />
        <mesh geometry={hubGeo} material={materials.blackPlastic} />
        <mesh geometry={capGeo} material={materials.darkSteel} position={[0, 0.01, 0]} />
        <mesh geometry={screwsGeo} material={materials.darkSteel} />
      </group>
      {frameGeo && <mesh geometry={frameGeo} material={materials.casePaint} />}
    </group>
  )
}
