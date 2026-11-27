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
    if (s.rot) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(s.rot[0], s.rot[1], s.rot[2])))
    g.translate(s.pos[0], s.pos[1], s.pos[2])
    return g
  })
  const merged = mergeGeometries(list)
  list.forEach((g) => g.dispose())
  if (!merged) throw new Error('mergeGeometries failed (boxes)')
  return merged
}

/** 合并圆柱（热管、铜柱、脚垫、螺丝） */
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

/** 单把风扇的叶片几何（9 片，带桨距），供旋转组使用 */
export function fanBladesGeometry(radius: number, blades = 9): THREE.BufferGeometry {
  const list: THREE.BufferGeometry[] = []
  const len = radius * 0.8
  for (let i = 0; i < blades; i++) {
    const g = new THREE.BoxGeometry(len, 0.0016, radius * 0.3)
    g.rotateX(0.42)
    g.translate(len * 0.52 + radius * 0.16, 0, 0)
    g.rotateY((i / blades) * Math.PI * 2)
    list.push(g)
  }
  const merged = mergeGeometries(list)
  list.forEach((g) => g.dispose())
  if (!merged) throw new Error('mergeGeometries failed (fan)')
  return merged
}
