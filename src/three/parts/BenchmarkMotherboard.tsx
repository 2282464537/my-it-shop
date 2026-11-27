import { useMemo } from 'react'
import * as THREE from 'three'
import { mergedBoxes, mergedCylinders } from '../geometry'
import { createMaterials, pcbTexture, socketPinsTexture, type PartMaterials } from '../materials'

/** B650M 主板：244 × 244 mm，平放在工作台上 */
const S = 0.244
const B = 0.0016

export function BenchmarkMotherboard({ position = [0, 0, 0] as [number, number, number], rotationY = 0 }) {
  const materials: PartMaterials = useMemo(() => createMaterials(), [])
  const pcbMap = useMemo(() => pcbTexture(), [])
  const pinsMap = useMemo(() => socketPinsTexture(), [])

  const pcbMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({ map: pcbMap, color: '#9fb3bb', roughness: 0.68, metalness: 0.08 }),
    [pcbMap],
  )

  const dimmSlots = useMemo(() => {
    const spec = []
    for (let i = 0; i < 4; i++) {
      spec.push({ size: [0.0085, 0.0105, 0.132] as [number, number, number], pos: [0.002 + i * 0.0122, 0.0062, -0.028] as [number, number, number] })
      spec.push({ size: [0.0092, 0.0135, 0.008] as [number, number, number], pos: [0.002 + i * 0.0122, 0.0078, -0.098] as [number, number, number] })
      spec.push({ size: [0.0092, 0.0135, 0.008] as [number, number, number], pos: [0.002 + i * 0.0122, 0.0078, 0.042] as [number, number, number] })
    }
    return mergedBoxes(spec)
  }, [])

  const vrm = useMemo(
    () =>
      mergedBoxes([
        ...[-0.096, -0.082, -0.068, -0.054, -0.04].map((x) => ({
          size: [0.0105, 0.0105, 0.0105] as [number, number, number],
          pos: [x, 0.0072, -0.105] as [number, number, number],
        })),
        { size: [0.040, 0.002, 0.002], pos: [-0.05, 0.003, -0.094] },
      ]),
    [],
  )

  const capacitors = useMemo(
    () =>
      mergedCylinders(
        Array.from({ length: 8 }, (_, i) => ({
          radius: 0.0033,
          length: 0.0105,
          pos: [-0.086 + i * 0.0082, 0.0068, -0.089] as [number, number, number],
          axis: 'y' as const,
        })),
      ),
    [],
  )

  const ioPorts = useMemo(
    () =>
      mergedBoxes([
        { size: [0.0016, 0.008, 0.014], pos: [-S / 2 - 0.0012, 0.0125, -0.082] },
        { size: [0.0016, 0.008, 0.014], pos: [-S / 2 - 0.0012, 0.0125, -0.063] },
        { size: [0.0016, 0.013, 0.032], pos: [-S / 2 - 0.0012, 0.0165, -0.024] },
        { size: [0.0016, 0.011, 0.014], pos: [-S / 2 - 0.0012, 0.0155, 0.002] },
        { size: [0.0016, 0.008, 0.010], pos: [-S / 2 - 0.0012, 0.013, 0.02] },
      ]),
    [],
  )

  const ioJacks = useMemo(
    () =>
      mergedCylinders(
        [-0.006, 0.004, 0.014].map((z) => ({
          radius: 0.0028,
          length: 0.0016,
          pos: [-S / 2 - 0.0012, 0.0065, z] as [number, number, number],
          axis: 'x' as const,
        })),
      ),
    [],
  )

  const m2 = useMemo(
    () =>
      mergedBoxes([
        { size: [0.092, 0.0042, 0.024], pos: [-0.018, 0.0038, 0.036] },
        { size: [0.092, 0.0042, 0.024], pos: [-0.018, 0.0038, 0.066] },
        { size: [0.006, 0.0022, 0.004], pos: [0.028, 0.0062, 0.036] },
        { size: [0.006, 0.0022, 0.004], pos: [0.028, 0.0062, 0.066] },
      ]),
    [],
  )

  const chipset = useMemo(
    () =>
      mergedBoxes([
        { size: [0.052, 0.011, 0.05], pos: [0.076, 0.0075, 0.062] },
        { size: [0.048, 0.002, 0.002], pos: [0.076, 0.0125, 0.062] },
        { size: [0.048, 0.002, 0.002], pos: [0.076, 0.0125, 0.056] },
        { size: [0.048, 0.002, 0.002], pos: [0.076, 0.0125, 0.068] },
      ]),
    [],
  )

  const eps24 = useMemo(
    () =>
      mergedBoxes([
        { size: [0.014, 0.013, 0.048], pos: [0.108, 0.0082, -0.05] },
        { size: [0.032, 0.012, 0.012], pos: [0.055, 0.0078, -0.113] },
        { size: [0.008, 0.002, 0.044], pos: [0.108, 0.0152, -0.05] },
      ]),
    [],
  )

  const pcie = useMemo(
    () =>
      mergedBoxes([
        { size: [0.089, 0.0092, 0.0068], pos: [-0.014, 0.0062, 0.101] },
        { size: [0.013, 0.0078, 0.0085], pos: [0.033, 0.0068, 0.101] },
        { size: [0.028, 0.009, 0.0068], pos: [-0.06, 0.0062, 0.101] },
      ]),
    [],
  )

  const standoffs = useMemo(
    () =>
      mergedCylinders(
        [
          [-0.1, -0.1], [-0.1, 0.1], [0.1, 0.1], [0.1, -0.1], [0, 0],
        ].map(([x, z]) => ({
          radius: 0.0035,
          length: 0.004,
          pos: [x, 0.004, z] as [number, number, number],
          axis: 'y' as const,
        })),
      ),
    [],
  )

  return (
    <group position={position} rotation-y={rotationY} name="part:mb-b650m">
      {/* PCB 基板 + 丝印走线贴图 */}
      <mesh material={materials.pcbGreen}>
        <boxGeometry args={[S, B, S]} />
      </mesh>
      <group name="feature:silkscreen">
        <mesh rotation-x={-Math.PI / 2} position={[0, B / 2 + 0.0002, 0]} material={pcbMaterial}>
          <planeGeometry args={[S, S]} />
        </mesh>
      </group>

      {/* CPU 插槽：针脚贴图 + 金属框 + 压杆 */}
      <group name="feature:cpu-socket">
        <mesh rotation-x={-Math.PI / 2} position={[-0.052, B / 2 + 0.0004, -0.075]}>
          <planeGeometry args={[0.04, 0.04]} />
          <meshStandardMaterial map={pinsMap} roughness={0.42} metalness={0.7} />
        </mesh>
        <mesh
          geometry={mergedBoxes([
            { size: [0.046, 0.0044, 0.005], pos: [-0.052, 0.0022, -0.096] },
            { size: [0.046, 0.0044, 0.005], pos: [-0.052, 0.0022, -0.054] },
            { size: [0.005, 0.0044, 0.046], pos: [-0.0735, 0.0022, -0.075] },
            { size: [0.005, 0.0044, 0.046], pos: [-0.0305, 0.0022, -0.075] },
          ])}
          material={materials.darkSteel}
        />
        <mesh material={materials.steel} position={[-0.052, 0.0048, -0.096]}>
          <boxGeometry args={[0.046, 0.0024, 0.004]} />
        </mesh>
        <mesh material={materials.steel} position={[-0.028, 0.0048, -0.075]}>
          <boxGeometry args={[0.004, 0.0024, 0.046]} />
        </mesh>
        <mesh rotation-z={Math.PI / 2} material={materials.steel} position={[-0.076, 0.0068, -0.062]}>
          <cylinderGeometry args={[0.0016, 0.0016, 0.036, 10]} />
        </mesh>
        <mesh material={materials.steel} position={[-0.076, 0.0068, -0.098]}>
          <boxGeometry args={[0.004, 0.0018, 0.014]} />
        </mesh>
      </group>

      {/* DDR5 插槽 */}
      <mesh geometry={dimmSlots} material={materials.slotPlastic} name="feature:ddr5-slots" />

      {/* VRM 电感 + 电容 */}
      <mesh geometry={vrm} material={materials.steel} name="feature:vrm-power" />
      <mesh geometry={capacitors} material={materials.darkSteel} />

      {/* 后置 I/O 挡板与接口 */}
      <group name="feature:io-shield">
        <mesh material={materials.darkSteel} position={[-S / 2 + 0.003, 0.0155, -0.032]}>
          <boxGeometry args={[0.006, 0.031, 0.086]} />
        </mesh>
        <mesh geometry={ioPorts} material={materials.blackPlastic} />
        <mesh geometry={ioJacks} material={materials.darkSteel} />
      </group>

      {/* M.2 与散热片 */}
      <mesh geometry={m2} material={materials.alu} name="feature:m2-slots" />

      {/* PCIe x16 */}
      <mesh geometry={pcie} material={materials.slotPlastic} name="feature:pcie-x16" />

      {/* 24pin + EPS 8pin */}
      <mesh geometry={eps24} material={materials.darkPlastic} name="feature:atx-24pin" />

      {/* 芯片组散热片 */}
      <mesh geometry={chipset} material={materials.darkSteel} name="feature:chipset-heatsink" />

      {/* CMOS 电池 */}
      <mesh material={materials.steel} position={[0.09, 0.0032, -0.1]} name="feature:cmos-battery">
        <cylinderGeometry args={[0.0095, 0.0095, 0.0034, 24]} />
      </mesh>

      {/* 附加：供电接口与贴片元件 */}
      <mesh geometry={standoffs} material={materials.gold} />
    </group>
  )
}
