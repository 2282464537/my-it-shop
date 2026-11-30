import { useMemo } from 'react'
import * as THREE from 'three'
import { mergedBoxes } from '../geometry'
import { concreteTexture, pegboardTexture } from '../materials'

/** 空工作室：水泥地 + 暖灰墙 + 百叶窗 + 洞洞板工具墙 + 货架与纸箱 */
export function StudioRoom({ trayGpu = true }: { trayGpu?: boolean } = {}) {
  const floorMap = useMemo(() => {
    const tex = concreteTexture()
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(3, 2)
    return tex
  }, [])
  const pegMap = useMemo(() => {
    const tex = pegboardTexture()
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(2, 1)
    return tex
  }, [])

  const floorMat = useMemo(
    () => new THREE.MeshStandardMaterial({ map: floorMap, color: '#6f6a64', roughness: 0.92, metalness: 0.02 }),
    [floorMap],
  )
  const wallMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#8d8377', roughness: 0.95, metalness: 0 }), [])
  const steelMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#5b6066', roughness: 0.5, metalness: 0.9 }), [])
  const woodMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#8a6242', roughness: 0.62, metalness: 0.05 }), [])
  const boardMat = useMemo(() => new THREE.MeshStandardMaterial({ map: pegMap, roughness: 0.8, metalness: 0.2 }), [pegMap])
  const cardboardMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#9a7d5c', roughness: 0.95, metalness: 0 }), [])
  const phoneBoxMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#4c5f6e', roughness: 0.72, metalness: 0.08 }), [])
  const toolMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2c3134', roughness: 0.55, metalness: 0.55 }), [])
  const handleMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#8a3b2f', roughness: 0.7, metalness: 0.1 }), [])
  const gpuMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#c8a35b', roughness: 0.38, metalness: 0.55 }), [])

  const windowFrame = useMemo(() => {
    const w = 1.46
    const h = 0.94
    const cx = 0.42
    const cy = 1.42
    const z = -0.985
    return mergedBoxes([
      { size: [w, 0.03, 0.045], pos: [cx, cy + h / 2, z] },
      { size: [w, 0.03, 0.045], pos: [cx, cy - h / 2, z] },
      { size: [0.03, h, 0.045], pos: [cx - w / 2, cy, z] },
      { size: [0.03, h, 0.045], pos: [cx + w / 2, cy, z] },
      { size: [0.018, h, 0.03], pos: [cx, cy, z - 0.005] },
    ])
  }, [])

  const blinds = useMemo(
    () =>
      mergedBoxes(
        Array.from({ length: 9 }, (_, i) => ({
          size: [1.38, 0.014, 0.014] as [number, number, number],
          pos: [0.42, 1.06 + i * 0.095, -0.968] as [number, number, number],
          rot: [0.16, 0, 0] as [number, number, number],
        })),
      ),
    [],
  )

  const shelf = useMemo(
    () =>
      mergedBoxes([
        { size: [0.95, 0.03, 0.24], pos: [-0.72, 1.56, -0.9] },
        { size: [0.95, 0.03, 0.24], pos: [-0.72, 1.84, -0.9] },
        { size: [0.02, 0.1, 0.18], pos: [-1.16, 1.54, -0.84] },
        { size: [0.02, 0.1, 0.18], pos: [-0.28, 1.54, -0.84] },
        { size: [0.02, 0.1, 0.18], pos: [-1.16, 1.82, -0.84] },
        { size: [0.02, 0.1, 0.18], pos: [-0.28, 1.82, -0.84] },
      ]),
    [],
  )

  const boxes = useMemo(
    () =>
      mergedBoxes([
        { size: [0.26, 0.16, 0.2], pos: [-0.86, 1.66, -0.9] },
        { size: [0.2, 0.13, 0.18], pos: [-0.56, 1.65, -0.9] },
        { size: [0.24, 0.15, 0.18], pos: [-0.86, 1.94, -0.9] },
      ]),
    [],
  )

  // 右墙：洞洞板 + 挂钩 + 工具/零件（灰盒阶段只做色块占位）
  const pegboard = useMemo(
    () =>
      mergedBoxes([
        { size: [0.02, 0.62, 0.95], pos: [1.62, 1.38, -0.35] },
        { size: [0.03, 0.03, 0.95], pos: [1.6, 1.68, -0.35] },
        { size: [0.03, 0.03, 0.95], pos: [1.6, 1.08, -0.35] },
      ]),
    [],
  )

  const hooks = useMemo(
    () =>
      mergedBoxes([
        { size: [0.012, 0.06, 0.012], pos: [1.59, 1.3, -0.62] },
        { size: [0.012, 0.06, 0.012], pos: [1.59, 1.18, -0.2] },
        { size: [0.012, 0.06, 0.012], pos: [1.59, 1.44, -0.05] },
        { size: [0.02, 0.02, 0.35], pos: [1.58, 1.25, -0.3] },
      ]),
    [],
  )

  const sideWalls = useMemo(
    () =>
      mergedBoxes([
        { size: [0.06, 2.35, 1.72], pos: [-1.65, 1.175, -0.175] },
        { size: [0.06, 2.35, 1.72], pos: [1.65, 1.175, -0.175] },
      ]),
    [],
  )

  const baseboards = useMemo(
    () =>
      mergedBoxes([
        { size: [0.08, 0.12, 1.72], pos: [-1.62, 0.06, -0.175] },
        { size: [0.08, 0.12, 1.72], pos: [1.62, 0.06, -0.175] },
      ]),
    [],
  )

  // 左墙：两层木架 + 待修机 / 配件纸箱
  const leftShelves = useMemo(
    () =>
      mergedBoxes([
        { size: [0.28, 0.03, 1.3], pos: [-1.5, 1.52, -0.22] },
        { size: [0.28, 0.03, 1.3], pos: [-1.5, 1.86, -0.22] },
        { size: [0.03, 0.14, 0.03], pos: [-1.46, 1.44, -0.78] },
        { size: [0.03, 0.14, 0.03], pos: [-1.46, 1.44, 0.3] },
        { size: [0.03, 0.14, 0.03], pos: [-1.46, 1.78, -0.78] },
        { size: [0.03, 0.14, 0.03], pos: [-1.46, 1.78, 0.3] },
      ]),
    [],
  )

  const leftBoxes = useMemo(
    () =>
      mergedBoxes([
        { size: [0.2, 0.16, 0.24], pos: [-1.44, 1.62, -0.68] },
        { size: [0.18, 0.13, 0.2], pos: [-1.43, 1.6, -0.28] },
        { size: [0.22, 0.15, 0.22], pos: [-1.44, 1.61, 0.12] },
        { size: [0.16, 0.12, 0.18], pos: [-1.42, 1.95, -0.6] },
        { size: [0.2, 0.14, 0.2], pos: [-1.44, 1.96, 0.08] },
      ]),
    [],
  )

  const leftPhoneBoxes = useMemo(
    () =>
      mergedBoxes([
        { size: [0.15, 0.2, 0.1], pos: [-1.38, 1.68, 0.44] },
        { size: [0.12, 0.17, 0.09], pos: [-1.4, 1.66, 0.58] },
        { size: [0.14, 0.18, 0.1], pos: [-1.39, 2.02, 0.38] },
      ]),
    [],
  )

  // 右墙：显卡托盘 + 工具 / 零件占位
  const rightTray = useMemo(
    () =>
      mergedBoxes([
        { size: [0.3, 0.03, 0.24], pos: [1.48, 0.97, -0.16] },
        { size: [0.03, 0.1, 0.03], pos: [1.33, 0.92, -0.26] },
        { size: [0.03, 0.1, 0.03], pos: [1.33, 0.92, -0.06] },
      ]),
    [],
  )

  const rightProps = useMemo(
    () =>
      mergedBoxes([
        { size: [0.12, 0.12, 0.12], pos: [1.55, 1.55, -0.12] },
        { size: [0.1, 0.18, 0.1], pos: [1.56, 1.6, -0.42] },
        { size: [0.16, 0.08, 0.12], pos: [1.56, 1.18, 0.04] },
      ]),
    [],
  )

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, -1.2]} material={floorMat} receiveShadow>
        <planeGeometry args={[14, 10]} />
      </mesh>
      <mesh position={[0, 2.1, -1.0]} material={wallMat} receiveShadow>
        <planeGeometry args={[12, 4.4]} />
      </mesh>

      {/* U 形小屋：左右两面墙 + 踢脚线（灰盒） */}
      <mesh geometry={sideWalls} material={wallMat} castShadow receiveShadow />
      <mesh geometry={baseboards} material={woodMat} receiveShadow />

      {/* 窗洞：发光面 + 窗框 + 百叶 */}
      <mesh position={[0.42, 1.42, -0.996]}>
        <planeGeometry args={[1.4, 0.9]} />
        <meshStandardMaterial color="#f7e6cd" emissive="#f6d9b0" emissiveIntensity={0.5} />
      </mesh>
      <mesh geometry={windowFrame} material={steelMat} />
      <mesh geometry={blinds} material={woodMat} />

      {/* 右墙：洞洞板工具墙 + 挂钩 + 工具 / 零件占位 */}
      <mesh geometry={pegboard} material={boardMat} castShadow />
      <mesh geometry={hooks} material={steelMat} />
      <mesh geometry={rightProps} material={toolMat} castShadow />
      <group position={[1.56, 1.28, -0.62]}>
        <mesh position={[0, 0.05, 0]} material={handleMat} castShadow>
          <boxGeometry args={[0.03, 0.1, 0.03]} />
        </mesh>
        <mesh position={[0, -0.04, 0]} material={steelMat}>
          <boxGeometry args={[0.008, 0.12, 0.008]} />
        </mesh>
      </group>

      {/* 右墙显卡托盘（T33 拖拽起点） */}
      <mesh geometry={rightTray} material={woodMat} castShadow />
      {trayGpu && (
        <mesh position={[1.47, 1.005, -0.16]} material={gpuMat} castShadow raycast={() => null}>
          <boxGeometry args={[0.22, 0.05, 0.04]} />
        </mesh>
      )}

      {/* 货架与纸箱（后墙） */}
      <mesh geometry={shelf} material={woodMat} castShadow />
      <mesh geometry={boxes} material={cardboardMat} castShadow />

      {/* 左墙：待修 / 配件墙 */}
      <mesh geometry={leftShelves} material={woodMat} castShadow />
      <mesh geometry={leftBoxes} material={cardboardMat} castShadow />
      <mesh geometry={leftPhoneBoxes} material={phoneBoxMat} castShadow />

      {/* 桌面吊灯 */}
      <group position={[0.3, 0, -0.42]}>
        <mesh position={[0, 2.55, 0]} material={steelMat}>
          <cylinderGeometry args={[0.004, 0.004, 0.6, 8]} />
        </mesh>
        <mesh position={[0, 2.14, 0]} rotation-x={Math.PI} material={steelMat}>
          <coneGeometry args={[0.15, 0.14, 24, 1, true]} />
        </mesh>
        <mesh position={[0, 2.08, 0]}>
          <sphereGeometry args={[0.036, 16, 16]} />
          <meshStandardMaterial color="#ffe6bf" emissive="#ffcf94" emissiveIntensity={2.4} toneMapped={false} />
        </mesh>
      </group>
    </group>
  )
}
