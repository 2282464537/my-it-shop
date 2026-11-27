import { useMemo } from 'react'
import * as THREE from 'three'
import { mergedBoxes, mergedCylinders } from '../geometry'
import { createMaterials, meshPanelTexture, type PartMaterials } from '../materials'
import { Fan } from './Fan'

/** ATX 中塔：450(高) × 210(宽) × 450(深) mm */
const W = 0.21
const Hc = 0.45
const D = 0.45

export function BenchmarkCase({ position = [0, 0, 0] as [number, number, number], rotationY = 0 }) {
  const materials: PartMaterials = useMemo(() => createMaterials(), [])
  const panelMap = useMemo(() => meshPanelTexture(), [])

  const frontMeshMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: panelMap,
        transparent: true,
        alphaTest: 0.35,
        metalness: 0.9,
        roughness: 0.55,
        side: THREE.DoubleSide,
      }),
    [panelMap],
  )

  const steelShell = useMemo(
    () =>
      mergedBoxes([
        // 左右侧板
        { size: [0.003, Hc - 0.01, D - 0.004], pos: [-W / 2 + 0.0015, Hc / 2, 0] },
        // 顶板 / 底板
        { size: [W, 0.006, D], pos: [0, Hc - 0.003, 0] },
        { size: [W, 0.006, D], pos: [0, 0.003, 0] },
        // 后板
        { size: [W, Hc - 0.008, 0.003], pos: [0, Hc / 2, -D / 2 + 0.0015] },
        // 前面板框
        { size: [W, 0.02, 0.008], pos: [0, Hc - 0.012, D / 2 - 0.004] },
        { size: [W, 0.02, 0.008], pos: [0, 0.012, D / 2 - 0.004] },
        { size: [0.012, Hc - 0.024, 0.008], pos: [-W / 2 + 0.006, Hc / 2, D / 2 - 0.004] },
        { size: [0.012, Hc - 0.024, 0.008], pos: [W / 2 - 0.006, Hc / 2, D / 2 - 0.004] },
      ]),
    [],
  )

  const ventSlots = useMemo(
    () =>
      mergedBoxes(
        Array.from({ length: 9 }, (_, i) => ({
          size: [0.15, 0.002, 0.016] as [number, number, number],
          pos: [0, Hc + 0.0006, -0.1 + i * 0.028] as [number, number, number],
        })),
      ),
    [],
  )

  const feet = useMemo(
    () =>
      mergedCylinders([
        { radius: 0.018, length: 0.012, pos: [-W / 2 + 0.028, 0.006, -D / 2 + 0.032], axis: 'y' },
        { radius: 0.018, length: 0.012, pos: [W / 2 - 0.028, 0.006, -D / 2 + 0.032], axis: 'y' },
        { radius: 0.018, length: 0.012, pos: [-W / 2 + 0.028, 0.006, D / 2 - 0.032], axis: 'y' },
        { radius: 0.018, length: 0.012, pos: [W / 2 - 0.028, 0.006, D / 2 - 0.032], axis: 'y' },
      ]),
    [],
  )

  const standoffs = useMemo(
    () =>
      mergedCylinders([
        { radius: 0.0032, length: 0.007, pos: [-0.056, 0.28, -0.09], axis: 'x' },
        { radius: 0.0032, length: 0.007, pos: [-0.056, 0.34, -0.09], axis: 'x' },
        { radius: 0.0032, length: 0.007, pos: [-0.056, 0.34, 0.06], axis: 'x' },
        { radius: 0.0032, length: 0.007, pos: [-0.056, 0.22, 0.06], axis: 'x' },
        { radius: 0.0032, length: 0.007, pos: [-0.056, 0.22, -0.09], axis: 'x' },
        { radius: 0.0032, length: 0.007, pos: [-0.056, 0.28, -0.13], axis: 'x' },
      ]),
    [],
  )

  const grommets = useMemo(
    () =>
      mergedBoxes([
        { size: [0.002, 0.05, 0.016], pos: [-0.054, 0.30, 0.115] },
        { size: [0.002, 0.05, 0.016], pos: [-0.054, 0.28, -0.14] },
        { size: [0.002, 0.026, 0.016], pos: [-0.054, 0.36, 0.115] },
      ]),
    [],
  )

  return (
    <group position={position} rotation-y={rotationY} name="part:case-mid">
      <mesh geometry={steelShell} material={materials.casePaint} />

      {/* 前面板网孔 */}
      <mesh position={[0, Hc / 2, D / 2 - 0.001]} material={frontMeshMaterial} name="feature:mesh-front">
        <planeGeometry args={[W - 0.024, Hc - 0.044]} />
      </mesh>

      {/* 玻璃侧透（+X 面） */}
      <group name="feature:glass-side">
        <mesh material={materials.glass} position={[W / 2 + 0.001, Hc / 2 - 0.005, 0]}>
          <boxGeometry args={[0.0024, Hc - 0.06, D - 0.05]} />
        </mesh>
        <mesh geometry={mergedBoxes([
          { size: [0.004, 0.02, D - 0.04], pos: [W / 2 + 0.001, Hc - 0.024, 0] },
          { size: [0.004, 0.02, D - 0.04], pos: [W / 2 + 0.001, 0.02, 0] },
          { size: [0.004, Hc - 0.05, 0.016], pos: [W / 2 + 0.001, Hc / 2, -D / 2 + 0.036] },
          { size: [0.004, Hc - 0.05, 0.016], pos: [W / 2 + 0.001, Hc / 2, D / 2 - 0.036] },
        ])} material={materials.darkSteel} />
      </group>

      {/* 顶部风道 */}
      <mesh geometry={ventSlots} material={materials.rubber} name="feature:top-vents" />

      {/* 脚垫 */}
      <mesh geometry={feet} material={materials.rubber} name="feature:feet" />

      {/* 内部：主板托架 + 铜柱 + 走线孔 */}
      <mesh material={materials.casePaint} position={[-0.055, 0.25, 0]}>
        <boxGeometry args={[0.004, 0.37, 0.4]} />
      </mesh>
      <mesh geometry={standoffs} material={materials.gold} name="feature:standoffs" />
      <mesh geometry={grommets} material={materials.rubber} name="feature:cable-grommets" />

      {/* 电源仓 */}
      {/* 内部灯带（照亮内部结构） */}
      <mesh position={[-0.045, 0.415, -0.1]}>
        <boxGeometry args={[0.003, 0.014, 0.26]} />
        <meshStandardMaterial color="#cfe6ff" emissive="#bfe0ff" emissiveIntensity={1.1} toneMapped={false} />
      </mesh>

      <mesh material={materials.casePaint} position={[0, 0.055, -0.005]} name="feature:psu-shroud">
        <boxGeometry args={[W - 0.012, 0.1, 0.4]} />
      </mesh>

      {/* 后置风扇 */}
      <group name="feature:rear-fan" position={[0, 0.335, -D / 2 + 0.03]} rotation-x={Math.PI / 2}>
        <Fan radius={0.058} materials={materials} spin={0.4} blades={11} />
      </group>

      {/* 前置风扇（透过网孔可见） */}
      <group position={[0, 0.3, D / 2 - 0.035]} rotation-x={Math.PI / 2}>
        <Fan radius={0.055} materials={materials} spin={0.35} blades={11} />
      </group>
      <group position={[0, 0.17, D / 2 - 0.035]} rotation-x={Math.PI / 2}>
        <Fan radius={0.055} materials={materials} spin={0.35} blades={11} />
      </group>

      {/* 前置 I/O 与电源键 */}
      <group name="feature:front-io">
        <mesh material={materials.steel} position={[0.07, Hc + 0.004, 0.14]}>
          <cylinderGeometry args={[0.0085, 0.0085, 0.006, 20]} />
        </mesh>
        <mesh material={materials.blackPlastic} position={[0.03, Hc + 0.002, 0.175]}>
          <boxGeometry args={[0.012, 0.005, 0.03]} />
        </mesh>
        <mesh material={materials.darkSteel} position={[0.0, Hc + 0.002, 0.175]}>
          <boxGeometry args={[0.01, 0.005, 0.02]} />
        </mesh>
      </group>
    </group>
  )
}
