import { useMemo } from 'react'
import * as THREE from 'three'
import { mergedBoxes } from '../geometry'
import { concreteTexture, pegboardTexture } from '../materials'

/** 空工作室：水泥地 + 暖灰墙 + 百叶窗 + 洞洞板工具墙 + 货架与纸箱 */
export function StudioRoom() {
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

  const pegboard = useMemo(
    () =>
      mergedBoxes([
        { size: [0.9, 0.6, 0.02], pos: [0.5, 1.25, -0.975] },
        { size: [0.9, 0.03, 0.06], pos: [0.5, 1.56, -0.965] },
        { size: [0.9, 0.03, 0.06], pos: [0.5, 0.94, -0.965] },
      ]),
    [],
  )

  const hooks = useMemo(
    () =>
      mergedBoxes([
        { size: [0.012, 0.06, 0.012], pos: [0.3, 1.3, -0.955] },
        { size: [0.012, 0.06, 0.012], pos: [0.4, 1.18, -0.955] },
        { size: [0.012, 0.06, 0.012], pos: [0.62, 1.32, -0.955] },
        { size: [0.35, 0.02, 0.02], pos: [0.42, 1.34, -0.955] },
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

      {/* 窗洞：发光面 + 窗框 + 百叶 */}
      <mesh position={[0.42, 1.42, -0.996]}>
        <planeGeometry args={[1.4, 0.9]} />
        <meshStandardMaterial color="#f7e6cd" emissive="#f6d9b0" emissiveIntensity={0.5} />
      </mesh>
      <mesh geometry={windowFrame} material={steelMat} />
      <mesh geometry={blinds} material={woodMat} />

      {/* 洞洞板工具墙：放在窗右侧空墙 */}
      <group position={[1.45, 0, 0]} rotation-y={-Math.PI / 2}>
        <mesh geometry={pegboard} material={boardMat} />
        <mesh geometry={hooks} material={steelMat} />
      </group>

      {/* 货架与纸箱 */}
      <mesh geometry={shelf} material={woodMat} castShadow />
      <mesh geometry={boxes} material={cardboardMat} castShadow />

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
