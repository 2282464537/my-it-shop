import { useMemo } from 'react'
import * as THREE from 'three'
import { mergedBoxes, mergedCylinders } from '../geometry'
import { createMaterials, labelTexture, pcbTexture, socketPinsTexture, type PartMaterials } from '../materials'

/** B650M 主板：244 × 244 × 1.8 mm，平放在工作台上 */
const S = 0.244
const B = 0.0018

export function BenchmarkMotherboard({ position = [0, 0, 0] as [number, number, number], rotationY = 0 }) {
  const materials: PartMaterials = useMemo(() => createMaterials(), [])
  const pcbMap = useMemo(() => pcbTexture(), [])
  const pinsMap = useMemo(() => socketPinsTexture(), [])
  const labelMap = useMemo(() => labelTexture('B650M', ''), [])

  const pcbMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({ map: pcbMap, color: '#c9c9c9', roughness: 0.7, metalness: 0.05 }),
    [pcbMap],
  )

  const socketFrame = useMemo(
    () =>
      mergedBoxes([
        { size: [0.046, 0.0045, 0.005], pos: [-0.055, 0.0023, -0.099] },
        { size: [0.046, 0.0045, 0.005], pos: [-0.055, 0.0023, -0.055] },
        { size: [0.005, 0.0045, 0.048], pos: [-0.0775, 0.0023, -0.077] },
        { size: [0.005, 0.0045, 0.048], pos: [-0.0325, 0.0023, -0.077] },
      ]),
    [],
  )

  const socketLever = useMemo(
    () =>
      mergedCylinders([
        { radius: 0.0016, length: 0.04, pos: [-0.055, 0.0062, -0.052], axis: 'x' },
        { radius: 0.0012, length: 0.03, pos: [-0.031, 0.0058, -0.066], axis: 'z' },
      ]),
    [],
  )

  const vrmHeatsinks = useMemo(
    () =>
      mergedBoxes([
        { size: [0.05, 0.012, 0.009], pos: [-0.088, 0.0068, -0.112] },
        { size: [0.009, 0.012, 0.06], pos: [-0.114, 0.0068, -0.055] },
        ...Array.from({ length: 7 }, (_, i) => ({
          size: [0.0012, 0.0135, 0.008] as [number, number, number],
          pos: [-0.108 + i * 0.006, 0.0072, -0.112] as [number, number, number],
        })),
      ]),
    [],
  )

  const chokes = useMemo(
    () =>
      mergedBoxes(
        Array.from({ length: 6 }, (_, i) => ({
          size: [0.0092, 0.0092, 0.0092] as [number, number, number],
          pos: [-0.094 + i * 0.0125, 0.0062, -0.096] as [number, number, number],
        })),
      ),
    [],
  )

  const capacitors = useMemo(
    () =>
      mergedCylinders(
        Array.from({ length: 9 }, (_, i) => ({
          radius: 0.0031,
          length: 0.011,
          pos: [-0.09 + i * 0.0084, 0.0068, -0.075] as [number, number, number],
          axis: 'y' as const,
        })),
      ),
    [],
  )

  const dimmSlots = useMemo(
    () =>
      mergedBoxes(
        Array.from({ length: 4 }, (_, i) => ({
          size: [0.0086, 0.0105, 0.128] as [number, number, number],
          pos: [0.002 + i * 0.0124, 0.0064, -0.03] as [number, number, number],
        })),
      ),
    [],
  )

  const dimmClips = useMemo(
    () =>
      mergedBoxes(
        Array.from({ length: 4 }, (_, i) =>
          [-0.098, 0.038].map((z) => ({
            size: [0.0096, 0.0132, 0.009] as [number, number, number],
            pos: [0.002 + i * 0.0124, 0.0076, z] as [number, number, number],
          })),
        ).flat(),
      ),
    [],
  )

  const pcieSlots = useMemo(
    () =>
      mergedBoxes([
        { size: [0.089, 0.0092, 0.007], pos: [-0.012, 0.0062, 0.082] },
        { size: [0.028, 0.0092, 0.007], pos: [-0.06, 0.0062, 0.082] },
        { size: [0.026, 0.0092, 0.007], pos: [0.055, 0.0062, 0.082] },
        { size: [0.026, 0.0092, 0.007], pos: [-0.06, 0.0062, 0.108] },
      ]),
    [],
  )

  const pcieLatches = useMemo(
    () =>
      mergedBoxes([
        { size: [0.014, 0.0078, 0.009], pos: [0.036, 0.0068, 0.082] },
        { size: [0.014, 0.0078, 0.008], pos: [0.072, 0.0068, 0.082] },
      ]),
    [],
  )

  const m2 = useMemo(
    () =>
      mergedBoxes([
        { size: [0.092, 0.0045, 0.024], pos: [-0.018, 0.0039, 0.02] },
        { size: [0.092, 0.0045, 0.024], pos: [-0.018, 0.0039, 0.048] },
        { size: [0.006, 0.0022, 0.004], pos: [0.029, 0.0064, 0.02] },
        { size: [0.006, 0.0022, 0.004], pos: [0.029, 0.0064, 0.048] },
      ]),
    [],
  )

  const chipset = useMemo(
    () =>
      mergedBoxes([
        { size: [0.054, 0.012, 0.052], pos: [0.074, 0.0076, 0.112] },
        { size: [0.05, 0.002, 0.0018], pos: [0.074, 0.0135, 0.112] },
        { size: [0.05, 0.002, 0.0018], pos: [0.074, 0.0135, 0.106] },
        { size: [0.05, 0.002, 0.0018], pos: [0.074, 0.0135, 0.118] },
      ]),
    [],
  )

  const ioShield = useMemo(
    () =>
      mergedBoxes([
        { size: [0.007, 0.032, 0.09], pos: [-S / 2 + 0.004, 0.0162, -0.042] },
        { size: [0.0022, 0.0085, 0.0142], pos: [-S / 2 - 0.0015, 0.0135, -0.062] },
        { size: [0.0022, 0.0085, 0.0142], pos: [-S / 2 - 0.0015, 0.0135, -0.044] },
        { size: [0.0022, 0.011, 0.0142], pos: [-S / 2 - 0.0015, 0.014, -0.024] },
        { size: [0.0022, 0.013, 0.032], pos: [-S / 2 - 0.0015, 0.0162, 0.006] },
        { size: [0.0022, 0.009, 0.012], pos: [-S / 2 - 0.0015, 0.0162, 0.03] },
      ]),
    [],
  )

  const ioJacks = useMemo(
    () =>
      mergedCylinders(
        [-0.036, -0.026, -0.016].map((z) => ({
          radius: 0.0026,
          length: 0.0018,
          pos: [-S / 2 - 0.0013, 0.0072, z] as [number, number, number],
          axis: 'x' as const,
        })),
      ),
    [],
  )

  const connectors = useMemo(
    () =>
      mergedBoxes([
        { size: [0.014, 0.013, 0.05], pos: [0.107, 0.0082, -0.046] },
        { size: [0.034, 0.012, 0.012], pos: [0.052, 0.008, -0.112] },
        { size: [0.008, 0.002, 0.046], pos: [0.107, 0.0152, -0.046] },
      ]),
    [],
  )

  const battery = useMemo(
    () =>
      mergedCylinders([
        { radius: 0.0095, length: 0.0034, pos: [0.088, 0.0032, -0.104], axis: 'y' },
        { radius: 0.0035, length: 0.0012, pos: [0.088, 0.0052, -0.104], axis: 'y' },
      ]),
    [],
  )

  const chips = useMemo(
    () =>
      mergedBoxes([
        { size: [0.008, 0.002, 0.008], pos: [-0.02, 0.0028, 0.112] },
        { size: [0.006, 0.0018, 0.006], pos: [0.02, 0.0026, 0.122] },
        { size: [0.005, 0.0016, 0.005], pos: [0.05, 0.0025, -0.02] },
        { size: [0.0032, 0.0016, 0.0032], pos: [-0.02, 0.0025, -0.02] },
      ]),
    [],
  )

  return (
    <group position={position} rotation-y={rotationY} name="part:mb-b650m">
      {/* PCB 基板 + 丝印走线 */}
      <mesh material={materials.pcbGreen}>
        <boxGeometry args={[S, B, S]} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, B / 2 + 0.0002, 0]} material={pcbMaterial} name="feature:silkscreen">
        <planeGeometry args={[S, S]} />
      </mesh>

      {/* CPU 插座 + 针脚 + 拉杆 */}
      <group name="feature:cpu-socket">
        <mesh rotation-x={-Math.PI / 2} position={[-0.055, B / 2 + 0.0005, -0.077]}>
          <planeGeometry args={[0.042, 0.042]} />
          <meshStandardMaterial map={pinsMap} roughness={0.42} metalness={0.65} />
        </mesh>
        <mesh geometry={socketFrame} material={materials.darkSteel} />
        <mesh geometry={socketLever} material={materials.steel} />
        <mesh material={materials.steel} position={[-0.055, 0.0052, -0.102]}>
          <boxGeometry args={[0.048, 0.0022, 0.005]} />
        </mesh>
      </group>

      {/* VRM 散热片 + 电感 + 电容 */}
      <mesh geometry={vrmHeatsinks} material={materials.darkSteel} name="feature:vrm-power" />
      <mesh geometry={chokes} material={materials.darkPlastic} />
      <mesh geometry={capacitors} material={materials.darkSteel} />

      {/* DDR5 插槽 + 卡扣 */}
      <mesh geometry={dimmSlots} material={materials.slotPlastic} name="feature:ddr5-slots" />
      <mesh geometry={dimmClips} material={materials.blackPlastic} />

      {/* PCIe 插槽 + 卡扣 */}
      <mesh geometry={pcieSlots} material={materials.slotPlastic} name="feature:pcie-x16" />
      <mesh geometry={pcieLatches} material={materials.blackPlastic} />

      {/* M.2 与散热片 */}
      <mesh geometry={m2} material={materials.alu} name="feature:m2-slots" />

      {/* 芯片组散热片 */}
      <mesh geometry={chipset} material={materials.darkSteel} name="feature:chipset-heatsink" />

      {/* 后置 I/O 挡板与接口 */}
      <group name="feature:io-shield">
        <mesh geometry={ioShield} material={materials.darkSteel} />
        <mesh geometry={ioJacks} material={materials.blackPlastic} />
      </group>

      {/* 24pin / EPS 8pin */}
      <mesh geometry={connectors} material={materials.blackPlastic} name="feature:atx-24pin" />

      {/* CMOS 电池 */}
      <mesh geometry={battery} material={materials.steel} name="feature:cmos-battery" />

      {/* 贴片元件与丝印型号 */}
      <mesh geometry={chips} material={materials.blackPlastic} />
      <mesh rotation-x={-Math.PI / 2} position={[0.088, B / 2 + 0.0004, 0.06]}>
        <planeGeometry args={[0.06, 0.014]} />
        <meshStandardMaterial map={labelMap} transparent alphaTest={0.3} roughness={0.6} />
      </mesh>
    </group>
  )
}
