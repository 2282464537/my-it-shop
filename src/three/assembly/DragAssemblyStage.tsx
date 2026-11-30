import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { SLOT_SNAP } from '../../game/placement'
import { beginDrag, dropAt } from '../../game/dragAssembly'
import { useSettings } from '../../game/settings'
import { useDragAssembly } from './dragStore'

const STAGE_POS: [number, number, number] = [0.04, 0.752, -0.46]
const GPU_SIZE: [number, number, number] = [0.21, 0.055, 0.035]
const GPU_ANCHOR: [number, number, number] = [
  STAGE_POS[0] + SLOT_SNAP.gpu.x,
  STAGE_POS[1] + SLOT_SNAP.gpu.y,
  STAGE_POS[2] + SLOT_SNAP.gpu.z,
]
const TRAY_POS: [number, number, number] = [1.47, 1.005, -0.16]
const TOOL_SCREWDRIVER: [number, number, number] = [1.56, 1.28, -0.62]
const TOOL_TWEEZERS: [number, number, number] = [1.56, 1.18, -0.2]
const SLOT_ANCHORS: Record<'gpu' | 'cpu' | 'm2', [number, number, number]> = {
  gpu: GPU_ANCHOR,
  cpu: [STAGE_POS[0] + SLOT_SNAP.cpu.x, STAGE_POS[1] + SLOT_SNAP.cpu.y, STAGE_POS[2] + SLOT_SNAP.cpu.z],
  m2: [STAGE_POS[0] + SLOT_SNAP.m2.x, STAGE_POS[1] + SLOT_SNAP.m2.y, STAGE_POS[2] + SLOT_SNAP.m2.z],
}
const SLOT_LOCAL: Record<'gpu' | 'cpu' | 'm2', [number, number, number]> = {
  gpu: [SLOT_SNAP.gpu.x, SLOT_SNAP.gpu.y - 0.028, SLOT_SNAP.gpu.z],
  cpu: [SLOT_SNAP.cpu.x, SLOT_SNAP.cpu.y - 0.004, SLOT_SNAP.cpu.z],
  m2: [SLOT_SNAP.m2.x, SLOT_SNAP.m2.y - 0.004, SLOT_SNAP.m2.z],
}

/** T33：单件 GPU 拖拽舞台。只处理 gpu；其余槽位/零件走旧流程。 */
export function DragAssemblyStage() {
  const visible = useDragAssembly((s) => s.visible)
  const drag = useDragAssembly((s) => s.state)
  const setState = useDragAssembly((s) => s.setState)
  const pickTool = useDragAssembly((s) => s.pickTool)
  const doScrew = useDragAssembly((s) => s.doScrew)
  const reducedMotion = useSettings((s) => s.reducedMotion)
  const { camera, gl, raycaster } = useThree()
  const controls = useThree((s) => s.controls) as { enabled: boolean } | null
  const groupRef = useRef<THREE.Group>(null)
  const screwRef = useRef<THREE.Group>(null)
  const ghost = useRef(new THREE.Vector3(...TRAY_POS))
  const target = useRef(new THREE.Vector3(...TRAY_POS))
  const tmp = useMemo(() => new THREE.Vector3(), [])
  const dragPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.88), [])
  const [dragging, setDragging] = useState(false)
  const [flashSlot, setFlashSlot] = useState<'gpu' | 'cpu' | 'm2' | null>(null)

  useEffect(() => {
    if (drag.phase === 'snapped' || drag.phase === 'screwed') target.current.set(...GPU_ANCHOR)
    else target.current.set(...TRAY_POS)
  }, [drag.phase])

  useEffect(() => {
    if (!dragging) return
    const move = (ev: PointerEvent) => {
      const rect = gl.domElement.getBoundingClientRect()
      const ndc = new THREE.Vector2(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1)
      raycaster.setFromCamera(ndc, camera)
      if (raycaster.ray.intersectPlane(dragPlane, tmp)) {
        tmp.y = 0.88
        ghost.current.copy(tmp)
        if (groupRef.current) groupRef.current.position.copy(ghost.current)
      }
    }
    const end = () => {
      setDragging(false)
      if (controls) controls.enabled = true
      const current = useDragAssembly.getState().state
      // 用屏幕距离判断落点：拖拽平面高度略低于插槽，世界坐标距离会偏；屏幕对齐才是玩家看到的「插进去了」
      const rect = gl.domElement.getBoundingClientRect()
      const screenOf = (p: [number, number, number]) => {
        const v = new THREE.Vector3(p[0], p[1], p[2]).project(camera)
        return { x: (v.x + 1) / 2 * rect.width, y: (-v.y + 1) / 2 * rect.height }
      }
      const gp = screenOf(ghost.current.toArray() as [number, number, number])
      const candidates = (Object.keys(SLOT_ANCHORS) as Array<'gpu' | 'cpu' | 'm2'>).map((slot) => {
        const sp = screenOf(SLOT_ANCHORS[slot])
        return { slot, px: Math.hypot(sp.x - gp.x, sp.y - gp.y) }
      }).sort((a, b) => a.px - b.px)
      const nearest = candidates[0]
      const near = nearest && nearest.px <= 60 ? { slot: nearest.slot, distance: 0.03 } : null
      const slot = near?.slot ?? null
      const next = dropAt(current, slot, near?.distance ?? 999)
      setState(next)
      if (next.error === 'wrong-slot' && near && near.slot !== 'gpu') {
        setFlashSlot(near.slot)
        window.setTimeout(() => setFlashSlot(null), 150)
      }
    }
    gl.domElement.addEventListener('pointermove', move)
    gl.domElement.addEventListener('pointerup', end)
    return () => {
      gl.domElement.removeEventListener('pointermove', move)
      gl.domElement.removeEventListener('pointerup', end)
    }
  }, [dragging, controls, gl, camera, raycaster, dragPlane, tmp, setState])

  useFrame((_, delta) => {
    if (!visible || !groupRef.current) return
    if (dragging) {
      groupRef.current.position.copy(ghost.current)
      return
    }
    const k = reducedMotion ? 1 : 1 - Math.pow(0.001, delta)
    groupRef.current.position.lerp(target.current, k)
    if (groupRef.current.position.distanceTo(target.current) < 0.0005) groupRef.current.position.copy(target.current)
    if (screwRef.current) screwRef.current.rotation.y += delta * 8
  })

  const startDrag = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    if (drag.phase === 'screwed' || drag.phase === 'dragging') return
    if (groupRef.current) ghost.current.copy(groupRef.current.position)
    setState(beginDrag('gpu'))
    setDragging(true)
    if (controls) controls.enabled = false
  }

  if (!visible) return null

  const slotColor = (slot: 'gpu' | 'cpu' | 'm2') => (flashSlot === slot ? '#d2553f' : slot === 'gpu' ? '#d8b46a' : slot === 'cpu' ? '#d8dde3' : '#b58fd8')

  return (
    <group>
      {/* 简化机箱：只做灰盒，不替换工作台 */}
      <group position={STAGE_POS}>
        <mesh position={[0, 0.19, -0.06]} castShadow>
          <boxGeometry args={[0.44, 0.38, 0.02]} />
          <meshStandardMaterial color="#3a4046" roughness={0.45} metalness={0.6} />
        </mesh>
        <mesh position={[-0.22, 0.19, -0.02]} castShadow>
          <boxGeometry args={[0.02, 0.38, 0.34]} />
          <meshStandardMaterial color="#343a40" roughness={0.5} metalness={0.55} />
        </mesh>
        <mesh position={[0.22, 0.19, -0.02]} castShadow>
          <boxGeometry args={[0.02, 0.38, 0.34]} />
          <meshStandardMaterial color="#343a40" roughness={0.5} metalness={0.55} />
        </mesh>
        <mesh position={[0, 0.01, -0.02]} receiveShadow>
          <boxGeometry args={[0.46, 0.02, 0.36]} />
          <meshStandardMaterial color="#2c3136" roughness={0.6} metalness={0.5} />
        </mesh>
        {(['gpu', 'cpu', 'm2'] as const).map((slot) => (
          <mesh key={slot} position={SLOT_LOCAL[slot]}>
            <boxGeometry args={slot === 'gpu' ? [0.22, 0.012, 0.045] : [0.055, 0.012, 0.03]} />
            <meshStandardMaterial color={slotColor(slot)} emissive={flashSlot === slot ? '#a02016' : '#000000'} emissiveIntensity={flashSlot === slot ? 0.8 : 0} />
          </mesh>
        ))}
      </group>

      {/* 大号透明抓取区：托盘周围都能按到显卡（灰盒手感优先） */}
      <mesh position={[1.47, 1.03, -0.14]} onPointerDown={startDrag}>
        <boxGeometry args={[0.42, 0.26, 0.3]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* GPU：从右墙托盘拖到 PCIe x16 */}
      <group ref={groupRef} position={TRAY_POS} onPointerDown={startDrag}>
        <mesh castShadow onPointerDown={startDrag}>
          <boxGeometry args={GPU_SIZE} />
          <meshStandardMaterial color="#c8a35b" metalness={0.55} roughness={0.35} />
        </mesh>
        <mesh position={[-0.055, 0, 0.019]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.026, 0.026, 0.008, 16]} />
          <meshStandardMaterial color="#20262b" metalness={0.3} roughness={0.55} />
        </mesh>
        <mesh position={[0.055, 0, 0.019]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.026, 0.026, 0.008, 16]} />
          <meshStandardMaterial color="#20262b" metalness={0.3} roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.028, 0]}>
          <boxGeometry args={[0.16, 0.008, 0.012]} />
          <meshStandardMaterial color="#4b5560" metalness={0.25} roughness={0.6} />
        </mesh>
      </group>

      {/* 右墙工具：螺丝刀 / 镊子，点击选中 */}
      <mesh position={TOOL_SCREWDRIVER} onClick={(e) => { e.stopPropagation(); pickTool('screwdriver') }}>
        <boxGeometry args={[0.045, 0.13, 0.045]} />
        <meshStandardMaterial color={drag.tool === 'screwdriver' ? '#e7b46a' : '#8a3b2f'} emissive={drag.tool === 'screwdriver' ? '#6b4a1f' : '#000000'} emissiveIntensity={0.4} />
      </mesh>
      <mesh position={TOOL_TWEEZERS} onClick={(e) => { e.stopPropagation(); pickTool('tweezers') }}>
        <boxGeometry args={[0.035, 0.12, 0.025]} />
        <meshStandardMaterial color={drag.tool === 'tweezers' ? '#e7b46a' : '#5b6066'} metalness={0.5} roughness={0.45} />
      </mesh>

      {/* 螺丝点：snapped 后出现，点击按 T32 规则判定 */}
      {(drag.phase === 'snapped' || drag.phase === 'screwed') && (
        <mesh position={[GPU_ANCHOR[0] + 0.075, GPU_ANCHOR[1] + 0.035, GPU_ANCHOR[2] + 0.03]} onClick={(e) => { e.stopPropagation(); doScrew() }}>
          <cylinderGeometry args={[0.012, 0.012, 0.01, 12]} />
          <meshStandardMaterial color="#e7b46a" emissive="#b8862f" emissiveIntensity={0.7} />
        </mesh>
      )}

      {/* 拧螺丝动画：螺丝刀在螺丝点上旋转 */}
      {drag.phase === 'screwed' && (
        <group ref={screwRef} position={[GPU_ANCHOR[0] + 0.075, GPU_ANCHOR[1] + 0.07, GPU_ANCHOR[2] + 0.03]}>
          <mesh>
            <cylinderGeometry args={[0.004, 0.004, 0.1, 8]} />
            <meshStandardMaterial color="#c3ccd4" metalness={0.9} roughness={0.15} />
          </mesh>
          <mesh position={[0, 0.055, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.04, 10]} />
            <meshStandardMaterial color="#2f3438" metalness={0.3} roughness={0.6} />
          </mesh>
        </group>
      )}
    </group>
  )
}
