import { useMemo } from 'react'
import * as THREE from 'three'
import { mergedBoxes, mergedCylinders } from '../geometry'
import { woodTexture } from '../materials'

/** 工作台：木桌 + 防静电垫 + 显示器 + 工具盘 + 线缆卷 + 纸箱 */
export function Workbench() {
  const woodMap = useMemo(() => {
    const tex = woodTexture()
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(1, 1)
    return tex
  }, [])
  const woodMat = useMemo(
    () => new THREE.MeshStandardMaterial({ map: woodMap, color: '#b09074', roughness: 0.6, metalness: 0.04 }),
    [woodMap],
  )
  const legMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#3f4549', roughness: 0.45, metalness: 0.95 }), [])
  const matMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#39443f', roughness: 0.9, metalness: 0.02 }), [])
  const monitorMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#22262a', roughness: 0.5, metalness: 0.4 }), [])
  const screenMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#101a22', emissive: '#2b4a5e', emissiveIntensity: 0.35, roughness: 0.25 }),
    [],
  )

  const legs = useMemo(
    () =>
      mergedBoxes([
        { size: [0.05, 0.705, 0.05], pos: [-0.72, 0.3525, -0.83] },
        { size: [0.05, 0.705, 0.05], pos: [0.72, 0.3525, -0.83] },
        { size: [0.05, 0.705, 0.05], pos: [-0.72, 0.3525, -0.17] },
        { size: [0.05, 0.705, 0.05], pos: [0.72, 0.3525, -0.17] },
        { size: [1.44, 0.035, 0.035], pos: [0, 0.06, -0.83] },
        { size: [1.44, 0.035, 0.035], pos: [0, 0.06, -0.17] },
      ]),
    [],
  )

  /** 工具盘：螺丝刀、镊子、尖嘴钳、螺丝 */
  const tools = useMemo(
    () =>
      mergedBoxes([
        // 托盘
        { size: [0.24, 0.012, 0.12], pos: [-0.42, 0.756, -0.24] },
        { size: [0.24, 0.008, 0.004], pos: [-0.42, 0.762, -0.298] },
        // 螺丝刀手柄 + 杆
        { size: [0.018, 0.018, 0.1], pos: [-0.5, 0.77, -0.24] },
        { size: [0.006, 0.006, 0.09], pos: [-0.44, 0.765, -0.24] },
        // 镊子
        { size: [0.004, 0.004, 0.11], pos: [-0.36, 0.763, -0.24] },
        // 尖嘴钳
        { size: [0.008, 0.006, 0.12], pos: [-0.32, 0.766, -0.24] },
        // 螺丝散件
        { size: [0.005, 0.005, 0.005], pos: [-0.46, 0.764, -0.275] },
        { size: [0.004, 0.004, 0.004], pos: [-0.4, 0.763, -0.275] },
      ]),
    [],
  )
  const toolMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2c3134', roughness: 0.55, metalness: 0.55 }), [])
  const handleMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#8a3b2f', roughness: 0.7, metalness: 0.1 }), [])

  const coil = useMemo(() => new THREE.TorusGeometry(0.05, 0.007, 8, 32), [])

  return (
    <group>
      <mesh material={woodMat} position={[0, 0.7275, -0.5]} castShadow receiveShadow>
        <boxGeometry args={[1.6, 0.045, 0.8]} />
      </mesh>
      <mesh geometry={legs} material={legMat} castShadow />

      {/* 防静电垫 */}
      <mesh material={matMat} position={[-0.04, 0.7515, -0.5]} receiveShadow>
        <boxGeometry args={[1.0, 0.003, 0.5]} />
      </mesh>

      {/* 工具盘 */}
      <mesh geometry={tools} material={toolMat} castShadow />
      <mesh material={handleMat} position={[-0.5, 0.77, -0.24]}>
        <boxGeometry args={[0.02, 0.02, 0.1]} />
      </mesh>

      {/* 线缆卷 */}
      <mesh geometry={coil} material={toolMat} position={[-0.66, 0.758, -0.34]} rotation-x={Math.PI / 2} />

      {/* 显示器（右侧） */}
      <group position={[0.58, 0.75, -0.84]} rotation-y={-0.35}>
        <mesh material={monitorMat} position={[0, 0.17, 0]}>
          <boxGeometry args={[0.46, 0.28, 0.018]} />
        </mesh>
        <mesh material={screenMat} position={[0, 0.17, 0.01]}>
          <planeGeometry args={[0.435, 0.255]} />
        </mesh>
        <mesh material={monitorMat} position={[0, 0.02, -0.02]}>
          <boxGeometry args={[0.06, 0.04, 0.06]} />
        </mesh>
        <mesh material={monitorMat} position={[0, 0.0, 0.04]} rotation-x={0}>
          <boxGeometry args={[0.22, 0.012, 0.18]} />
        </mesh>
      </group>
    </group>
  )
}
