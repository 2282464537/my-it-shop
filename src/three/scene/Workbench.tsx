import { useMemo } from 'react'
import * as THREE from 'three'
import { woodTexture } from '../materials'

/** 工作台：1.6 × 0.8 米木桌，钢板桌腿，台面铺防静电垫 */
export function Workbench() {
  const woodMap = useMemo(() => woodTexture(), [])
  const woodMat = useMemo(
    () => new THREE.MeshStandardMaterial({ map: woodMap, color: '#a8876a', roughness: 0.62, metalness: 0.04 }),
    [woodMap],
  )
  const legMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#3f4549', roughness: 0.45, metalness: 0.95 }),
    [],
  )
  const matMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#39443f', roughness: 0.9, metalness: 0.02 }),
    [],
  )

  return (
    <group>
      <mesh material={woodMat} position={[0, 0.7275, -0.5]} castShadow receiveShadow>
        <boxGeometry args={[1.6, 0.045, 0.8]} />
      </mesh>
      {([
        [-0.72, -0.83],
        [0.72, -0.83],
        [-0.72, -0.17],
        [0.72, -0.17],
      ] as const).map(([x, z], i) => (
        <mesh key={i} material={legMat} position={[x, 0.3525, z]} castShadow>
          <boxGeometry args={[0.05, 0.705, 0.05]} />
        </mesh>
      ))}
      <mesh material={legMat} position={[0, 0.06, -0.83]}>
        <boxGeometry args={[1.44, 0.035, 0.035]} />
      </mesh>
      <mesh material={legMat} position={[0, 0.06, -0.17]}>
        <boxGeometry args={[1.44, 0.035, 0.035]} />
      </mesh>

      {/* 防静电垫 */}
      <mesh material={matMat} position={[-0.04, 0.7515, -0.5]} receiveShadow>
        <boxGeometry args={[1.0, 0.003, 0.5]} />
      </mesh>
    </group>
  )
}
