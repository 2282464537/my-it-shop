import { RoundedBox } from '@react-three/drei'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergedBoxes, mergedCylinders, gpuCoverGeometry } from '../geometry'
import { createMaterials, labelTexture, type PartMaterials } from '../materials'
import { Fan } from './Fan'

/** RTX 5090 级显卡：304 × 137 × 61 mm（1 单位 = 1 米） */
const L = 0.304
const H = 0.137
const T = 0.061
const FAN_X = [-L / 3, 0, L / 3]
const FIN_COUNT = 30

interface Props {
  position?: [number, number, number]
  rotationY?: number
}

export function BenchmarkGpu({ position = [0, 0, 0], rotationY = 0 }: Props) {
  const materials: PartMaterials = useMemo(() => createMaterials(), [])
  const labelMap = useMemo(() => labelTexture('RTX 5090', ''), [])
  const finRef = useRef<THREE.InstancedMesh>(null)

  /** 鳍片堆：InstancedMesh，30 片薄鳍片 */
  const finGeo = useMemo(() => new THREE.BoxGeometry(L * 0.86, T * 0.42, 0.0008), [])
  useEffect(() => {
    const mesh = finRef.current
    if (!mesh) return
    const m = new THREE.Matrix4()
    for (let i = 0; i < FIN_COUNT; i++) {
      const z = -H * 0.43 + (i / (FIN_COUNT - 1)) * H * 0.86
      m.makeTranslation(0, -T * 0.02, z)
      mesh.setMatrixAt(i, m)
    }
    mesh.instanceMatrix.needsUpdate = true
  }, [])

  const coverGeo = useMemo(() => gpuCoverGeometry(L * 0.995, H * 0.99, FAN_X, 0.0472), [])

  /** 4 根热管：沿卡长走，两端上翘接 I/O 侧 */
  const heatpipes = useMemo(() => {
    const geos: THREE.BufferGeometry[] = []
    for (const z of [-0.038, -0.013, 0.013, 0.038]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-L * 0.47, T * 0.0, z),
        new THREE.Vector3(-L * 0.4, T * 0.04, z),
        new THREE.Vector3(-L * 0.1, T * 0.05, z),
        new THREE.Vector3(L * 0.3, T * 0.05, z),
        new THREE.Vector3(L * 0.45, T * 0.03, z),
      ])
      geos.push(new THREE.TubeGeometry(curve, 36, 0.0028, 8, false))
    }
    const merged = geos.reduce((acc, g) => acc, geos[0])
    return merged
  }, [])

  const skirts = useMemo(
    () =>
      mergedBoxes([
        { size: [L * 0.99, T * 0.34, 0.006], pos: [0, T * 0.1, H * 0.494] },
        { size: [L * 0.99, T * 0.34, 0.006], pos: [0, T * 0.1, -H * 0.494] },
        { size: [L * 0.99, 0.008, 0.014], pos: [0, T * 0.47, H * 0.494] },
        { size: [L * 0.99, 0.008, 0.014], pos: [0, T * 0.47, -H * 0.494] },
        { size: [0.008, T * 0.92, H * 0.99], pos: [-L * 0.495, -T * 0.02, 0] },
        { size: [0.008, T * 0.92, H * 0.99], pos: [L * 0.495, -T * 0.02, 0] },
      ]),
    [],
  )

  const coverTrim = useMemo(
    () =>
      mergedBoxes([
        { size: [L * 0.995, 0.0016, 0.003], pos: [0, T / 2 - 0.0002, H * 0.4955] },
        { size: [L * 0.995, 0.0016, 0.003], pos: [0, T / 2 - 0.0002, -H * 0.4955] },
        { size: [0.003, 0.0016, H * 0.99], pos: [-L * 0.4955, T / 2 - 0.0002, 0] },
        { size: [0.003, 0.0016, H * 0.99], pos: [L * 0.4955, T / 2 - 0.0002, 0] },
      ]),
    [],
  )

  const coverScrews = useMemo(
    () =>
      mergedCylinders(
        [
          [-L * 0.465, H * 0.45],
          [L * 0.465, H * 0.45],
          [-L * 0.465, -H * 0.45],
          [L * 0.465, -H * 0.45],
        ].map(([x, z]) => ({
          radius: 0.0028,
          length: 0.0022,
          pos: [x, T / 2 + 0.0002, z] as [number, number, number],
          axis: 'y' as const,
        })),
      ),
    [],
  )

  const backplateVents = useMemo(
    () =>
      mergedBoxes(
        Array.from({ length: 7 }, (_, i) => ({
          size: [0.0012, 0.0008, H * 0.36] as [number, number, number],
          pos: [-L * 0.24 + i * 0.016, -T / 2 - 0.0006, 0] as [number, number, number],
        })),
      ),
    [],
  )

  const backplateScrews = useMemo(
    () =>
      mergedCylinders(
        [
          [-L * 0.45, H * 0.42],
          [L * 0.45, H * 0.42],
          [-L * 0.45, -H * 0.42],
          [L * 0.45, -H * 0.42],
        ].map(([x, z]) => ({
          radius: 0.003,
          length: 0.0024,
          pos: [x, -T / 2 + 0.0005, z] as [number, number, number],
          axis: 'y' as const,
        })),
      ),
    [],
  )

  const ioPorts = useMemo(
    () =>
      mergedBoxes([
        { size: [0.003, 0.0072, 0.0145], pos: [-L / 2 - 0.002, -T * 0.07, 0.045] },
        { size: [0.003, 0.0072, 0.0145], pos: [-L / 2 - 0.002, -T * 0.07, 0.027] },
        { size: [0.003, 0.0072, 0.0145], pos: [-L / 2 - 0.002, -T * 0.07, 0.009] },
        { size: [0.003, 0.0078, 0.013], pos: [-L / 2 - 0.002, -T * 0.07, -0.011] },
      ]),
    [],
  )

  const ioBracket = useMemo(
    () =>
      mergedBoxes([
        { size: [0.003, T * 0.95, H * 0.95], pos: [-L / 2 - 0.001, 0, 0] },
        { size: [0.0015, 0.004, 0.016], pos: [-L / 2 - 0.0022, T * 0.34, 0.045] },
        { size: [0.0015, 0.004, 0.016], pos: [-L / 2 - 0.0022, T * 0.34, 0.009] },
      ]),
    [],
  )

  const connectorPins = useMemo(
    () =>
      mergedBoxes(
        Array.from({ length: 12 }, (_, i) => ({
          size: [0.0014, 0.0014, 0.0014] as [number, number, number],
          pos: [0.05 + (i % 6) * 0.0021, T * 0.255 + Math.floor(i / 6) * 0.0026, H / 2 + 0.0092] as [number, number, number],
        })),
      ),
    [],
  )

  const cable = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.055, T * 0.25, H / 2 + 0.012),
      new THREE.Vector3(0.06, T * 0.42, H / 2 + 0.02),
      new THREE.Vector3(0.05, T * 0.5, H / 2 + 0.04),
      new THREE.Vector3(0.03, T * 0.2, H / 2 + 0.06),
      new THREE.Vector3(0.03, -T / 2 + 0.002, H / 2 + 0.1),
    ])
    return new THREE.TubeGeometry(curve, 40, 0.0032, 8, false)
  }, [])

  const goldfinger = useMemo(
    () =>
      mergedBoxes([
        { size: [0.089, 0.004, 0.005], pos: [0.02, -T * 0.38, -H / 2 - 0.001] },
        { size: [0.089, 0.0012, 0.0012], pos: [0.02, -T * 0.38, -H / 2 - 0.0026] },
      ]),
    [],
  )

  return (
    <group position={position} rotation-y={rotationY} name="part:gpu-5090">
      {/* 金属背板 + 散热开槽 */}
      <mesh material={materials.steel} position={[0, -T / 2 + 0.001, 0]} name="feature:backplate">
        <boxGeometry args={[L * 0.965, 0.002, H * 0.96]} />
      </mesh>
      <mesh geometry={backplateVents} material={materials.rubber} />
      <mesh geometry={backplateScrews} material={materials.darkSteel} />

      {/* 下壳体（含倒角） */}
      <RoundedBox args={[L * 0.985, T * 0.3, H * 0.985]} radius={0.004} smoothness={2} position={[0, -T * 0.36, 0]}>
        <primitive object={materials.casePaint} attach="material" />
      </RoundedBox>

      {/* 鳍片堆（instanced） */}
      <instancedMesh ref={finRef} args={[finGeo, materials.alu, FIN_COUNT]} name="feature:fin-stack" />

      {/* 热管 */}
      <mesh geometry={heatpipes} material={materials.copper} name="feature:heatpipes" />

      {/* 三风扇（曲面叶片） */}
      <group name="feature:fan-blades">
        {FAN_X.map((x) => (
          <group key={x} position={[x, T * 0.18, 0]}>
            <Fan radius={0.0455} blades={11} spin={0.35} materials={materials} />
          </group>
        ))}
      </group>

      {/* 导流罩顶盖（三孔，带倒角） */}
      <mesh geometry={coverGeo} material={materials.shroudPaint} position={[0, T / 2 - 0.004, 0]} name="feature:top-rails" />

      {/* 顶盖倒角边条 + 四角螺丝 */}
      <mesh geometry={coverTrim} material={materials.casePaint} />
      <mesh geometry={coverScrews} material={materials.darkSteel} />

      {/* 侧裙与端盖（倒角结构） */}
      <mesh geometry={skirts} material={materials.shroudPaint} />

      {/* I/O 挡板 + 3×DP + 1×HDMI */}
      <mesh geometry={ioBracket} material={materials.steel} name="feature:io-bracket" />
      <mesh geometry={ioPorts} material={materials.blackPlastic} />

      {/* PCIe 金手指 */}
      <mesh geometry={goldfinger} material={materials.gold} name="feature:pcie-goldfinger" />

      {/* 12VHPWR + 编织线 */}
      <group name="feature:12vhpwr">
        <mesh material={materials.blackPlastic} position={[0.058, T * 0.24, H / 2 + 0.004]}>
          <boxGeometry args={[0.026, 0.013, 0.011]} />
        </mesh>
        <mesh geometry={connectorPins} material={materials.gold} />
        <mesh material={materials.darkSteel} position={[0.058, T * 0.3, H / 2 + 0.002]}>
          <boxGeometry args={[0.03, 0.003, 0.008]} />
        </mesh>
        <mesh geometry={cable} material={materials.rubber} />
      </group>

      {/* 侧面型号贴（贴在侧裙表面） */}
      <mesh position={[0, T * 0.1, H / 2 + 0.0048]} name="feature:brand-bar">
        <planeGeometry args={[0.058, 0.0145]} />
        <meshStandardMaterial map={labelMap} transparent alphaTest={0.25} metalness={0.1} roughness={0.6} />
      </mesh>
    </group>
  )
}
