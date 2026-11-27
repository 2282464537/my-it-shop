import { useMemo } from 'react'
import * as THREE from 'three'
import { concreteTexture } from '../materials'

/** 空工作室：水泥地 + 暖灰墙 + 窗光 + 空货架（无玩法元素，只提供空间与光影） */
export function StudioRoom() {
  const floorMap = useMemo(() => {
    const tex = concreteTexture()
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(3, 2)
    return tex
  }, [])

  const floorMat = useMemo(
    () => new THREE.MeshStandardMaterial({ map: floorMap, color: '#9a948c', roughness: 0.92, metalness: 0.02 }),
    [floorMap],
  )
  const wallMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#cfc6b8', roughness: 0.95, metalness: 0 }),
    [],
  )
  const steelMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#5b6066', roughness: 0.5, metalness: 0.9 }),
    [],
  )
  const woodMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#8a6242', roughness: 0.62, metalness: 0.05 }),
    [],
  )

  const windowFrame = useMemo(() => {
    const f: JSX.Element[] = []
    const w = 1.46
    const h = 0.94
    const cx = 0.42
    const cy = 1.42
    const z = -0.985
    const bars = [
      { size: [w, 0.03, 0.045], pos: [cx, cy + h / 2, z] },
      { size: [w, 0.03, 0.045], pos: [cx, cy - h / 2, z] },
      { size: [0.03, h, 0.045], pos: [cx - w / 2, cy, z] },
      { size: [0.03, h, 0.045], pos: [cx + w / 2, cy, z] },
      { size: [0.018, h, 0.03], pos: [cx, cy, z - 0.005] },
    ]
    bars.forEach((b, i) => {
      f.push(
        <mesh key={i} material={steelMat} position={b.pos as [number, number, number]}>
          <boxGeometry args={b.size as [number, number, number]} />
        </mesh>,
      )
    })
    return f
  }, [steelMat])

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, -1.2]} material={floorMat} receiveShadow>
        <planeGeometry args={[14, 10]} />
      </mesh>

      <mesh position={[0, 2.1, -1.0]} material={wallMat} receiveShadow>
        <planeGeometry args={[12, 4.4]} />
      </mesh>

      {/* 窗洞：发光面 + 窗框 + 竖向百叶 */}
      <mesh position={[0.42, 1.42, -0.996]}>
        <planeGeometry args={[1.4, 0.9]} />
        <meshStandardMaterial color="#f7e6cd" emissive="#f6d9b0" emissiveIntensity={0.45} />
      </mesh>
      {windowFrame}
      <group position={[0.42, 1.42, -0.968]}>
        {Array.from({ length: 9 }, (_, i) => -0.38 + i * 0.095).map((y, i) => (
          <mesh key={i} material={woodMat} position={[0, y, 0]} rotation-x={0.16}>
            <boxGeometry args={[1.38, 0.014, 0.014]} />
          </mesh>
        ))}
        <mesh material={woodMat} position={[0, 0, 0.01]}>
          <boxGeometry args={[0.016, 0.9, 0.014]} />
        </mesh>
      </group>

      {/* 桌面吊灯：暖光源的视觉依据 */}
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
