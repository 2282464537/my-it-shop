import { useMemo } from 'react'
import * as THREE from 'three'
import { mergedBoxes, mergedCylinders } from '../geometry'
import { createMaterials, meshPanelTexture, type PartMaterials } from '../materials'
import { Fan } from './Fan'

/** ATX 中塔：450(高) × 210(宽) × 450(深) mm */
const W = 0.21
const Hc = 0.45
const D = 0.45

interface Props {
  position?: [number, number, number]
  rotationY?: number
  /** 拆掉侧板（用于内部结构特写） */
  openSide?: boolean
}

export function BenchmarkCase({ position = [0, 0, 0], rotationY = 0, openSide = false }: Props) {
  const materials: PartMaterials = useMemo(() => createMaterials(), [])
  const panelMap = useMemo(() => meshPanelTexture(), [])

  const glassMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#e8f3f4',
        metalness: 0,
        roughness: 0.03,
        transmission: 1,
        thickness: 0.004,
        ior: 1.5,
        transparent: true,
        side: THREE.DoubleSide,
      }),
    [],
  )

  const meshMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: panelMap,
        transparent: true,
        alphaTest: 0.35,
        color: '#798087',
        metalness: 0.35,
        roughness: 0.68,
        side: THREE.DoubleSide,
      }),
    [panelMap],
  )

  const shell = useMemo(
    () =>
      mergedBoxes([
        // 左侧钢板
        { size: [0.003, Hc - 0.012, D - 0.004], pos: [-W / 2 + 0.0015, Hc / 2, 0] },
        // 顶板 / 底板
        { size: [W, 0.006, D], pos: [0, Hc - 0.003, 0] },
        { size: [W, 0.006, D], pos: [0, 0.003, 0] },
        // 背板
        { size: [W, Hc - 0.008, 0.003], pos: [0, Hc / 2, -D / 2 + 0.0015] },
        // 前面板框体（带 12mm 进深）
        { size: [W, 0.018, 0.026], pos: [0, Hc - 0.012, D / 2 - 0.013] },
        { size: [W, 0.018, 0.026], pos: [0, 0.012, D / 2 - 0.013] },
        { size: [0.018, Hc - 0.024, 0.026], pos: [-W / 2 + 0.009, Hc / 2, D / 2 - 0.013] },
        { size: [0.018, Hc - 0.024, 0.026], pos: [W / 2 - 0.009, Hc / 2, D / 2 - 0.013] },
        // 顶部内框
        { size: [W - 0.02, 0.006, 0.018], pos: [0, Hc - 0.008, D / 2 - 0.03] },
        { size: [W - 0.02, 0.006, 0.018], pos: [0, Hc - 0.008, -D / 2 + 0.03] },
      ]),
    [],
  )

  const feet = useMemo(
    () =>
      mergedCylinders([
        { radius: 0.019, length: 0.014, pos: [-W / 2 + 0.03, 0.007, -D / 2 + 0.034], axis: 'y' },
        { radius: 0.019, length: 0.014, pos: [W / 2 - 0.03, 0.007, -D / 2 + 0.034], axis: 'y' },
        { radius: 0.019, length: 0.014, pos: [-W / 2 + 0.03, 0.007, D / 2 - 0.034], axis: 'y' },
        { radius: 0.019, length: 0.014, pos: [W / 2 - 0.03, 0.007, D / 2 - 0.034], axis: 'y' },
      ]),
    [],
  )

  const standoffs = useMemo(
    () =>
      mergedCylinders([
        { radius: 0.0032, length: 0.008, pos: [-0.056, 0.34, -0.1], axis: 'x' },
        { radius: 0.0032, length: 0.008, pos: [-0.056, 0.34, 0.06], axis: 'x' },
        { radius: 0.0032, length: 0.008, pos: [-0.056, 0.24, 0.06], axis: 'x' },
        { radius: 0.0032, length: 0.008, pos: [-0.056, 0.24, -0.1], axis: 'x' },
        { radius: 0.0032, length: 0.008, pos: [-0.056, 0.29, -0.02], axis: 'x' },
        { radius: 0.0032, length: 0.008, pos: [-0.056, 0.29, -0.14], axis: 'x' },
      ]),
    [],
  )

  const grommets = useMemo(
    () =>
      mergedBoxes([
        { size: [0.003, 0.06, 0.018], pos: [-0.053, 0.31, 0.115] },
        { size: [0.003, 0.06, 0.018], pos: [-0.053, 0.28, -0.15] },
        { size: [0.003, 0.03, 0.018], pos: [-0.053, 0.37, 0.115] },
        { size: [0.003, 0.03, 0.018], pos: [-0.053, 0.36, -0.15] },
      ]),
    [],
  )

  const cage = useMemo(
    () =>
      mergedBoxes([
        { size: [0.13, 0.002, 0.12], pos: [-0.02, 0.145, 0.1] },
        { size: [0.13, 0.002, 0.12], pos: [-0.02, 0.2, 0.1] },
        { size: [0.002, 0.06, 0.12], pos: [-0.086, 0.172, 0.1] },
        { size: [0.002, 0.06, 0.12], pos: [0.046, 0.172, 0.1] },
        { size: [0.002, 0.06, 0.002], pos: [-0.086, 0.172, 0.04] },
        { size: [0.002, 0.06, 0.002], pos: [-0.086, 0.172, 0.16] },
      ]),
    [],
  )

  const screws = useMemo(
    () =>
      mergedCylinders([
        { radius: 0.0032, length: 0.0022, pos: [-0.104, 0.42, 0.2], axis: 'x' },
        { radius: 0.0032, length: 0.0022, pos: [-0.104, 0.42, -0.2], axis: 'x' },
        { radius: 0.0032, length: 0.0022, pos: [-0.104, 0.06, 0.2], axis: 'x' },
        { radius: 0.0032, length: 0.0022, pos: [-0.104, 0.06, -0.2], axis: 'x' },
      ]),
    [],
  )

  const cableRuns = useMemo(() => {
    const tubes: THREE.BufferGeometry[] = []
    const a = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.02, 0.11, 0.06),
      new THREE.Vector3(-0.045, 0.18, 0.045),
      new THREE.Vector3(-0.05, 0.28, 0.06),
      new THREE.Vector3(-0.05, 0.34, 0.02),
    ])
    tubes.push(new THREE.TubeGeometry(a, 24, 0.0035, 6, false))
    const b = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.02, 0.11, -0.08),
      new THREE.Vector3(-0.045, 0.16, -0.12),
      new THREE.Vector3(-0.05, 0.2, -0.15),
    ])
    tubes.push(new THREE.TubeGeometry(b, 20, 0.0032, 6, false))
    return tubes
  }, [])

  return (
    <group position={position} rotation-y={rotationY} name="part:case-mid">
      <mesh geometry={shell} material={materials.casePaint} />

      {/* 顶部网孔（有进深的内嵌网板） */}
      <group name="feature:top-vents">
        <mesh rotation-x={-Math.PI / 2} position={[0, Hc - 0.001, 0]} material={meshMaterial}>
          <planeGeometry args={[W - 0.024, D - 0.06]} />
        </mesh>
      </group>

      {/* 前面板网孔（内凹 12mm，带边框厚度） */}
      <group name="feature:mesh-front">
        <mesh position={[0, Hc / 2, D / 2 - 0.002]} material={meshMaterial}>
          <planeGeometry args={[W - 0.026, Hc - 0.036]} />
        </mesh>
        <mesh material={materials.casePaint} position={[0, Hc / 2, D / 2 - 0.007]}>
          <boxGeometry args={[W - 0.03, 0.006, 0.008]} />
        </mesh>
      </group>

      {/* 玻璃侧透（transmission） */}
      {!openSide && (
        <group name="feature:glass-side">
          <mesh material={glassMaterial} position={[W / 2 - 0.001, Hc / 2 - 0.006, 0]}>
            <boxGeometry args={[0.003, Hc - 0.05, D - 0.05]} />
          </mesh>
          <mesh
            geometry={mergedBoxes([
              { size: [0.005, 0.016, D - 0.04], pos: [W / 2 - 0.001, Hc - 0.022, 0] },
              { size: [0.005, 0.016, D - 0.04], pos: [W / 2 - 0.001, 0.018, 0] },
              { size: [0.005, Hc - 0.05, 0.016], pos: [W / 2 - 0.001, Hc / 2, -D / 2 + 0.036] },
              { size: [0.005, Hc - 0.05, 0.016], pos: [W / 2 - 0.001, Hc / 2, D / 2 - 0.036] },
            ])}
            material={materials.darkSteel}
          />
        </group>
      )}

      {/* 面板缝隙与铭牌 */}
      <mesh
        geometry={mergedBoxes([
          { size: [W - 0.03, 0.0016, 0.003], pos: [0, Hc - 0.024, D / 2 - 0.024] },
          { size: [W - 0.03, 0.0016, 0.003], pos: [0, 0.024, D / 2 - 0.024] },
          { size: [0.0016, Hc - 0.05, 0.003], pos: [-W / 2 + 0.018, Hc / 2, D / 2 - 0.024] },
          { size: [0.0016, Hc - 0.05, 0.003], pos: [W / 2 - 0.018, Hc / 2, D / 2 - 0.024] },
        ])}
        material={materials.rubber}
      />
      <mesh position={[0.0, 0.03, D / 2 + 0.001]}>
        <planeGeometry args={[0.07, 0.02]} />
        <meshStandardMaterial color="#c9d3d8" metalness={0.9} roughness={0.3} />
      </mesh>

      {/* 脚垫 */}
      <mesh geometry={feet} material={materials.rubber} name="feature:feet" />

      {/* 内部：主板托架 + 铜柱 + 胶圈 */}
      <mesh material={materials.casePaint} position={[-0.056, 0.28, -0.02]} name="feature:standoffs">
        <boxGeometry args={[0.004, 0.34, 0.4]} />
      </mesh>
      <mesh geometry={standoffs} material={materials.gold} />
      <mesh geometry={grommets} material={materials.rubber} name="feature:cable-grommets" />

      {/* 电源仓 */}
      <mesh material={materials.casePaint} position={[0, 0.055, -0.01]} name="feature:psu-shroud">
        <boxGeometry args={[W - 0.012, 0.1, 0.4]} />
      </mesh>
      <mesh material={materials.darkPlastic} position={[0, 0.106, -0.01]}>
        <boxGeometry args={[W - 0.02, 0.004, 0.39]} />
      </mesh>

      {/* 硬盘架 */}
      <mesh geometry={cage} material={materials.darkSteel} />

      {/* 走线 */}
      {cableRuns.map((g, i) => (
        <mesh key={i} geometry={g} material={materials.rubber} />
      ))}

      {/* 内部灯带 */}
      <mesh position={[-0.048, 0.41, 0.02]}>
        <boxGeometry args={[0.003, 0.012, 0.22]} />
        <meshStandardMaterial color="#cfe6ff" emissive="#bfe0ff" emissiveIntensity={0.9} toneMapped={false} />
      </mesh>

      {/* 电源（含风扇与线材） */}
      <group position={[0.02, 0.075, -0.15]}>
        <mesh material={materials.casePaint}>
          <boxGeometry args={[0.14, 0.085, 0.17]} />
        </mesh>
        <mesh rotation-x={Math.PI / 2} material={materials.rubber} position={[0, -0.044, 0]}>
          <circleGeometry args={[0.05, 24]} />
        </mesh>
        <mesh rotation-x={Math.PI / 2} position={[0, -0.046, 0]} material={materials.darkSteel}>
          <torusGeometry args={[0.05, 0.004, 6, 24]} />
        </mesh>
      </group>

      {/* 已装机主板（简化，用于内部特写） */}
      <group position={[-0.05, 0.29, -0.02]}>
        <mesh material={materials.pcbGreen} rotation-z={Math.PI / 2}>
          <boxGeometry args={[0.244, 0.0018, 0.244]} />
        </mesh>
        <mesh material={materials.slotPlastic} position={[0.006, 0, 0.02]}>
          <boxGeometry args={[0.01, 0.09, 0.01]} />
        </mesh>
        {/* 塔式散热器 */}
        <mesh material={materials.alu} position={[0.02, 0.04, -0.02]}>
          <boxGeometry args={[0.07, 0.11, 0.075]} />
        </mesh>
        <mesh material={materials.darkPlastic} position={[0.055, 0.04, -0.02]}>
          <boxGeometry args={[0.012, 0.09, 0.07]} />
        </mesh>
        {/* 已装显卡：背板 + 导流罩 + 风扇环 + 挡板 + 供电线 */}
        <group position={[0.1, -0.06, 0.0]} name="case-gpu">
          <mesh material={materials.shroudPaint} position={[0, -0.018, 0]}>
            <boxGeometry args={[0.125, 0.032, 0.28]} />
          </mesh>
          <mesh material={materials.steel} position={[0, 0.014, 0]}>
            <boxGeometry args={[0.13, 0.003, 0.272]} />
          </mesh>
          {[-0.085, 0.085].map((z) => (
            <mesh key={z} rotation-x={Math.PI / 2} material={materials.darkPlastic} position={[0, -0.035, z]}>
              <torusGeometry args={[0.046, 0.004, 6, 28]} />
            </mesh>
          ))}
          <mesh material={materials.steel} position={[0, -0.006, -0.143]}>
            <boxGeometry args={[0.13, 0.05, 0.004]} />
          </mesh>
          <mesh material={materials.blackPlastic} position={[0.0, 0.0, 0.143]}>
            <boxGeometry args={[0.03, 0.012, 0.01]} />
          </mesh>
        </group>
      </group>

      {/* 后置风扇 */}
      <group name="feature:rear-fan" position={[0, 0.34, -D / 2 + 0.035]} rotation-x={Math.PI / 2}>
        <Fan radius={0.058} blades={11} spin={0.4} materials={materials} frame />
      </group>

      {/* 前置风扇（透过网孔可见） */}
      <group position={[0, 0.3, D / 2 - 0.045]} rotation-x={Math.PI / 2}>
        <Fan radius={0.055} blades={11} spin={0.35} materials={materials} frame />
      </group>
      <group position={[0, 0.16, D / 2 - 0.045]} rotation-x={Math.PI / 2}>
        <Fan radius={0.055} blades={11} spin={0.35} materials={materials} frame />
      </group>

      {/* 侧板螺丝 */}
      <mesh geometry={screws} material={materials.darkSteel} />

      {/* 前置 I/O 与电源键 */}
      <group name="feature:front-io">
        <mesh material={materials.darkSteel} position={[0.068, Hc + 0.003, 0.14]}>
          <cylinderGeometry args={[0.0088, 0.0088, 0.006, 20]} />
        </mesh>
        <mesh material={materials.blackPlastic} position={[0.03, Hc + 0.001, 0.176]}>
          <boxGeometry args={[0.013, 0.005, 0.03]} />
        </mesh>
        <mesh material={materials.darkSteel} position={[0.0, Hc + 0.001, 0.176]}>
          <boxGeometry args={[0.01, 0.005, 0.02]} />
        </mesh>
      </group>
    </group>
  )
}
