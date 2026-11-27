import { RoundedBox } from '@react-three/drei'
import { useMemo } from 'react'
import * as THREE from 'three'
import { mergedBoxes, mergedCylinders } from '../geometry'
import { createMaterials, labelTexture, type PartMaterials } from '../materials'
import { Fan } from './Fan'

/** RTX 5090 级显卡：304 × 137 × 61 mm（1 单位 = 1 米） */
const L = 0.304
const H = 0.137
const T = 0.061

interface Props {
  position?: [number, number, number]
  rotationY?: number
}

export function BenchmarkGpu({ position = [0, 0, 0], rotationY = 0 }: Props) {
  const materials: PartMaterials = useMemo(() => createMaterials(), [])
  const labelMap = useMemo(() => labelTexture('RTX 5090', ''), [])


  const coverMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#5b646c', metalness: 0.5, roughness: 0.4, side: THREE.DoubleSide }),
    [],
  )

  /** 顶盖：带三个风扇圆孔的挤出板（有厚度，边缘可见） */
  const coverGeo = useMemo(() => {
    const shape = new THREE.Shape()
    shape.moveTo(-L / 2, -H / 2)
    shape.lineTo(L / 2, -H / 2)
    shape.lineTo(L / 2, H / 2)
    shape.lineTo(-L / 2, H / 2)
    shape.closePath()
    for (const cx of [-L * 0.33, 0, L * 0.33]) {
      const hole = new THREE.Path()
      hole.absarc(cx, 0, 0.052, 0, Math.PI * 2, true)
      shape.holes.push(hole)
    }
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.005, bevelEnabled: false, curveSegments: 28 })
    geo.rotateX(-Math.PI / 2)
    geo.translate(0, T / 2 - 0.005, 0)
    return geo
  }, [])

  const TRIM_X = [-L * 0.33, 0, L * 0.33]

  const fins = useMemo(() => {
    const spec = []
    for (let i = 0; i < 22; i++) {
      const z = -H * 0.44 + (i / 21) * H * 0.88
      spec.push({
        size: [L * 0.9, T * 0.42, 0.0009] as [number, number, number],
        pos: [0, -T * 0.02, z] as [number, number, number],
      })
    }
    return mergedBoxes(spec)
  }, [])

  const heatpipes = useMemo(
    () =>
      mergedCylinders(
        [-0.036, -0.014, 0.014, 0.036].map((z) => ({
          radius: 0.0026,
          length: L * 0.88,
          pos: [0, T * 0.13, z] as [number, number, number],
          axis: 'x' as const,
        })),
      ),
    [],
  )

  const sideRails = useMemo(
    () =>
      mergedBoxes([
        { size: [L * 0.995, T * 0.3, 0.007], pos: [0, -T * 0.34, H * 0.494] },
        { size: [L * 0.995, T * 0.3, 0.007], pos: [0, -T * 0.34, -H * 0.494] },
        { size: [L * 0.995, T * 0.08, 0.007], pos: [0, T * 0.46, H * 0.494] },
        { size: [L * 0.995, T * 0.08, 0.007], pos: [0, T * 0.46, -H * 0.494] },
        { size: [0.007, T * 0.99, H * 0.995], pos: [-L * 0.494, -T * 0.005, 0] },
        { size: [0.007, T * 0.99, H * 0.995], pos: [L * 0.494, -T * 0.005, 0] },
      ]),
    [],
  )



  const ioPorts = useMemo(
    () =>
      mergedBoxes([
        { size: [0.0025, 0.0075, 0.0135], pos: [-L / 2 - 0.0025, -T * 0.06, 0.048] },
        { size: [0.0025, 0.0075, 0.0135], pos: [-L / 2 - 0.0025, -T * 0.06, 0.03] },
        { size: [0.0025, 0.0075, 0.0135], pos: [-L / 2 - 0.0025, -T * 0.06, 0.012] },
        { size: [0.0025, 0.0075, 0.0135], pos: [-L / 2 - 0.0025, -T * 0.06, -0.006] },
      ]),
    [],
  )

  const screws = useMemo(
    () =>
      mergedCylinders(
        [
          [-L * 0.45, H * 0.44],
          [L * 0.45, H * 0.44],
          [-L * 0.45, -H * 0.44],
          [L * 0.45, -H * 0.44],
        ].map(([x, z]) => ({
          radius: 0.0032,
          length: 0.002,
          pos: [x, -T / 2 - 0.0012, z] as [number, number, number],
          axis: 'y' as const,
        })),
      ),
    [],
  )

  const cable = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.058, T * 0.2, H / 2 + 0.008),
      new THREE.Vector3(0.062, T * 0.36, H / 2 + 0.014),
      new THREE.Vector3(0.058, T * 0.5, H / 2 + 0.03),
      new THREE.Vector3(0.044, T * 0.34, H / 2 + 0.05),
      new THREE.Vector3(0.04, -T / 2 + 0.001, H / 2 + 0.072),
      new THREE.Vector3(0.012, -T / 2 + 0.001, H / 2 + 0.1),
    ])
    return new THREE.TubeGeometry(curve, 48, 0.0034, 8, false)
  }, [])

  return (
    <group position={position} rotation-y={rotationY} name="part:gpu-5090">
      {/* 底部壳体 */}
      <RoundedBox args={[L * 0.995, T * 0.58, H * 0.995]} radius={0.004} smoothness={2} position={[0, -T * 0.21, 0]}>
        <primitive object={materials.casePaint} attach="material" />
      </RoundedBox>

      {/* 散热鳍片阵列 */}
      <mesh geometry={fins} material={materials.alu} name="feature:fin-stack" />

      {/* 热管 */}
      <mesh geometry={heatpipes} material={materials.copper} name="feature:heatpipes" />

      {/* 三风扇 */}
      <group name="feature:fan-blades">
        <group position={[-L * 0.33, T * 0.34, 0]}>
          <Fan radius={0.048} materials={materials} spin={0.3} ring={false} />
        </group>
        <group position={[0, T * 0.34, 0]}>
          <Fan radius={0.048} materials={materials} spin={0.26} ring={false} />
        </group>
        <group position={[L * 0.33, T * 0.34, 0]}>
          <Fan radius={0.048} materials={materials} spin={0.3} ring={false} />
        </group>
      </group>

      {/* 导流罩顶盖（三个圆形透风孔） */}
      <mesh geometry={coverGeo} material={coverMaterial} name="feature:top-rails" />
      {TRIM_X.map((x) => (
        <mesh key={x} rotation-x={Math.PI / 2} position={[x, T / 2 + 0.0012, 0]} material={materials.darkSteel}>
          <torusGeometry args={[0.0555, 0.0011, 8, 44]} />
        </mesh>
      ))}

      {/* 侧边导轨 */}
      <mesh geometry={sideRails} material={materials.casePaint} />



      {/* 金属背板 */}
      <group name="feature:backplate">
        <mesh material={materials.steel} position={[0, -T / 2 - 0.001, 0]}>
          <boxGeometry args={[L * 0.97, 0.0018, H * 0.965]} />
        </mesh>
        <mesh geometry={screws} material={materials.darkSteel} />
      </group>

      {/* I/O 挡板 + 视频接口 */}
      <group name="feature:io-bracket" position={[-L / 2 - 0.0015, 0, 0]}>
        <mesh material={materials.steel}>
          <boxGeometry args={[0.003, T * 0.96, H * 0.96]} />
        </mesh>
        <mesh geometry={ioPorts} material={materials.blackPlastic} />
      </group>

      {/* PCIe 金手指 */}
      <group name="feature:pcie-goldfinger">
        <mesh material={materials.darkPlastic} position={[0.02, -T * 0.36, -H / 2 - 0.0008]}>
          <boxGeometry args={[0.089, 0.0034, 0.005]} />
        </mesh>
        <mesh material={materials.gold} position={[0.02, -T * 0.358, -H / 2 - 0.0028]}>
          <boxGeometry args={[0.089, 0.0012, 0.0012]} />
        </mesh>
      </group>

      {/* 12VHPWR 供电口 + 编织线 */}
      <group name="feature:12vhpwr">
        <mesh material={materials.blackPlastic} position={[0.058, T * 0.2, H / 2 + 0.004]}>
          <boxGeometry args={[0.026, 0.013, 0.009]} />
        </mesh>
        <mesh material={materials.darkSteel} position={[0.058, T * 0.25, H / 2 + 0.001]}>
          <boxGeometry args={[0.03, 0.003, 0.007]} />
        </mesh>
        <mesh geometry={cable} material={materials.rubber} />
      </group>

      {/* 侧面型号贴 */}
      <mesh position={[0, T * 0.19, H * 0.494 + 0.0038]} name="feature:brand-bar">
        <planeGeometry args={[0.15, 0.037]} />
        <meshStandardMaterial map={labelMap} transparent alphaTest={0.3} metalness={0.25} roughness={0.5} />
      </mesh>
    </group>
  )
}
