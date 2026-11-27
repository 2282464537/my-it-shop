import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export interface BoxSpec {
  size: [number, number, number]
  pos: [number, number, number]
  rot?: [number, number, number]
}

export interface CylSpec {
  radius: number
  length: number
  pos: [number, number, number]
  axis?: 'x' | 'y' | 'z'
  segments?: number
}

/** 合并大量小方块为单个几何体：显著降低 draw call */
export function mergedBoxes(specs: BoxSpec[]): THREE.BufferGeometry {
  const list = specs.map((s) => {
    const g = new THREE.BoxGeometry(s.size[0], s.size[1], s.size[2])
    if (s.rot) {
      g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(s.rot[0], s.rot[1], s.rot[2])))
    }
    g.translate(s.pos[0], s.pos[1], s.pos[2])
    return g
  })
  const merged = mergeGeometries(list)
  list.forEach((g) => g.dispose())
  if (!merged) throw new Error('mergeGeometries failed (boxes)')
  return merged
}

/** 合并圆柱（热管、铜柱、脚垫、螺丝、风扇轮毂） */
export function mergedCylinders(specs: CylSpec[]): THREE.BufferGeometry {
  const list = specs.map((s) => {
    const g = new THREE.CylinderGeometry(s.radius, s.radius, s.length, s.segments ?? 14)
    if (s.axis === 'x') g.rotateZ(Math.PI / 2)
    else if (s.axis === 'z') g.rotateX(Math.PI / 2)
    g.translate(s.pos[0], s.pos[1], s.pos[2])
    return g
  })
  const merged = mergeGeometries(list)
  list.forEach((g) => g.dispose())
  if (!merged) throw new Error('mergeGeometries failed (cylinders)')
  return merged
}

/**
 * 单把风扇的曲面叶片：沿半径方向分段 + 弦向扭转，形成真实桨叶曲面。
 * 返回单叶片几何，可与 rotateY 复制合并。
 */
export function fanBladeGeometry(radius: number, bladeCount: number, chordRatio = 0.46): THREE.BufferGeometry {
  const rows = 7
  const cols = 5
  const positions: number[] = []
  const indices: number[] = []
  const span = (Math.PI * 2 / bladeCount) * 1.12
  for (let i = 0; i <= rows; i++) {
    const t = i / rows
    const r = radius * (0.2 + 0.8 * t)
    const chord = radius * chordRatio * (1.08 - 0.42 * t * t)
    const pitch = (0.42 + 0.3 * t) * Math.PI / 2
    const sweep = 0.55 * t * t
    for (let j = 0; j <= cols; j++) {
      const u = j / cols
      const a = (u - 0.5) * span + sweep
      const x = Math.cos(a) * r
      const z = Math.sin(a) * r
      const camber = Math.sin(Math.PI * u) * chord * 0.1
      const y = Math.sin(pitch) * (u - 0.5) * chord * 0.6 + camber + 0.0014 + t * radius * 0.03
      positions.push(x, y, z)
    }
  }
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const a = i * (cols + 1) + j
      const b = a + cols + 1
      indices.push(a, b, a + 1, a + 1, b, b + 1)
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

/** 合并一整把风扇的叶片（9-11 片） */
export function fanBladesGeometry(radius: number, bladeCount = 11): THREE.BufferGeometry {
  const list: THREE.BufferGeometry[] = []
  for (let i = 0; i < bladeCount; i++) {
    const g = fanBladeGeometry(radius, bladeCount)
    g.rotateY((i / bladeCount) * Math.PI * 2)
    list.push(g)
  }
  const merged = mergeGeometries(list)
  list.forEach((g) => g.dispose())
  if (!merged) throw new Error('mergeGeometries failed (fan blades)')
  return merged
}

/** 风扇方形边框（中间圆形开孔），用于机箱风扇 */
export function fanFrameGeometry(radius: number, depth = 0.006): THREE.BufferGeometry {
  const s = radius * 2.16
  const shape = new THREE.Shape()
  shape.moveTo(-s / 2, -s / 2)
  shape.lineTo(s / 2, -s / 2)
  shape.lineTo(s / 2, s / 2)
  shape.lineTo(-s / 2, s / 2)
  shape.closePath()
  const hole = new THREE.Path()
  hole.absarc(0, 0, radius * 1.03, 0, Math.PI * 2, true)
  shape.holes.push(hole)
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 32 })
  geo.rotateX(-Math.PI / 2)
  geo.translate(0, -depth / 2, 0)
  return geo
}

/** 带 3 个圆孔的风扇顶盖（显卡导流罩），挤出成有厚度的板 */
export function gpuCoverGeometry(length: number, height: number, fanCenters: number[], holeRadius: number): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  shape.moveTo(-length / 2, -height / 2)
  shape.lineTo(length / 2, -height / 2)
  shape.lineTo(length / 2, height / 2)
  shape.lineTo(-length / 2, height / 2)
  shape.closePath()
  for (const cx of fanCenters) {
    const hole = new THREE.Path()
    hole.absarc(cx, 0, holeRadius, 0, Math.PI * 2, true)
    shape.holes.push(hole)
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.004, bevelEnabled: false, curveSegments: 40 })
  geo.rotateX(-Math.PI / 2)
  return geo
}

/** 圆角矩形板（PCB 用倒角外观） */
export function roundedPlateGeometry(width: number, depth: number, height: number, radius = 0.002): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  const w = width / 2 - radius
  const d = depth / 2 - radius
  shape.moveTo(-w, -depth / 2)
  shape.lineTo(w, -depth / 2)
  shape.quadraticCurveTo(width / 2, -depth / 2, width / 2, -d)
  shape.lineTo(width / 2, d)
  shape.quadraticCurveTo(width / 2, depth / 2, w, depth / 2)
  shape.lineTo(-w, depth / 2)
  shape.quadraticCurveTo(-width / 2, depth / 2, -width / 2, d)
  shape.lineTo(-width / 2, -d)
  shape.quadraticCurveTo(-width / 2, -depth / 2, -w, -depth / 2)
  const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 8 })
  geo.rotateX(-Math.PI / 2)
  return geo
}