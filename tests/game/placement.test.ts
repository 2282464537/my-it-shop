import { describe, expect, it } from 'vitest'
import {
  DEFAULT_TIMING,
  SLOT_SNAP,
  TRAY_ANCHOR,
  advancePlacement,
  createPlacement,
  easeInOutCubic,
  placementProgress,
  placementSoundCue,
  placementTotal,
  skipPlacement,
} from '../../src/game/placement'

describe('T4 放置动画状态机', () => {
  it('总时长 = 飞行 + 吸附 + 螺丝，且飞行段 ≤ 1s', () => {
    expect(placementTotal()).toBe(DEFAULT_TIMING.flyMs + DEFAULT_TIMING.snapMs + DEFAULT_TIMING.screwMs)
    expect(DEFAULT_TIMING.flyMs).toBeLessThanOrEqual(1000)
  })

  it('初始在托盘锚点、flying 状态', () => {
    const s = createPlacement('gpu-rtx4060', 'gpu')
    expect(s.phase).toBe('flying')
    expect(s.position).toEqual(TRAY_ANCHOR)
    expect(s.elapsed).toBe(0)
    expect(s.partId).toBe('gpu-rtx4060')
  })

  it('飞行中位置在托盘与插槽之间且单调靠近', () => {
    const s = createPlacement('gpu-rtx4060', 'gpu')
    const mid = advancePlacement(s, DEFAULT_TIMING.flyMs / 2)
    const target = SLOT_SNAP.gpu
    const d0 = Math.hypot(s.position.x - target.x, s.position.y - target.y, s.position.z - target.z)
    const d1 = Math.hypot(mid.position.x - target.x, mid.position.y - target.y, mid.position.z - target.z)
    expect(mid.phase).toBe('flying')
    expect(d1).toBeLessThan(d0)
    expect(mid.position.x).toBeGreaterThan(target.x)
  })

  it('飞行结束进入吸附，位置贴到吸附点并轻微下压', () => {
    const s = createPlacement('gpu-rtx4060', 'gpu')
    const snapping = advancePlacement(s, DEFAULT_TIMING.flyMs + 1)
    expect(snapping.phase).toBe('snapping')
    expect(Math.abs(snapping.position.x - SLOT_SNAP.gpu.x)).toBeLessThan(1e-6)
    expect(snapping.position.y).toBeLessThan(SLOT_SNAP.gpu.y)
    expect(snapping.scale).toBeGreaterThan(1)
  })

  it('吸附结束进入螺丝旋转，角度单调增加并到满圈', () => {
    const s = createPlacement('mb-b650m', 'mb')
    const screwStart = advancePlacement(s, DEFAULT_TIMING.flyMs + DEFAULT_TIMING.snapMs + 1)
    expect(screwStart.phase).toBe('screwing')
    expect(screwStart.screwAngle).toBeGreaterThan(0)
    const mid = advancePlacement(screwStart, DEFAULT_TIMING.screwMs / 2)
    expect(mid.screwAngle).toBeGreaterThan(screwStart.screwAngle)
    const done = advancePlacement(s, placementTotal() + 50)
    expect(done.phase).toBe('done')
    expect(done.screwAngle).toBeCloseTo(DEFAULT_TIMING.screwTurns * Math.PI * 2, 5)
  })

  it('到达 done 后位置精确等于吸附点、缩放回到 1', () => {
    const s = advancePlacement(createPlacement('cpu-r5-7600', 'cpu'), 99999)
    expect(s.phase).toBe('done')
    expect(s.position).toEqual(SLOT_SNAP.cpu)
    expect(s.scale).toBe(1)
    expect(s.rotationY).toBe(0)
  })

  it('推进是纯函数，不修改原状态', () => {
    const s = createPlacement('mem-16g-6000', 'mem')
    const snapshot = JSON.stringify(s)
    advancePlacement(s, 300)
    expect(JSON.stringify(s)).toBe(snapshot)
  })

  it('可跳过：skipPlacement 直接完成', () => {
    const s = skipPlacement(createPlacement('psu-650', 'psu'))
    expect(s.phase).toBe('done')
    expect(placementProgress(s)).toBe(1)
    expect(s.position).toEqual(SLOT_SNAP.psu)
  })

  it('减少动效直接落位', () => {
    const s = createPlacement('cooler-pa120', 'cooler', { reducedMotion: true })
    expect(s.phase).toBe('done')
    expect(s.position).toEqual(SLOT_SNAP.cooler)
  })

  it('大 delta 不越界，进度夹在 0–1', () => {
    const s = advancePlacement(createPlacement('ssd-1t-pcie4', 'm2'), 1e9)
    expect(s.elapsed).toBe(s.total)
    expect(placementProgress(s)).toBe(1)
  })

  it('八个槽位都有吸附点且不重叠', () => {
    const keys = Object.keys(SLOT_SNAP)
    expect(keys).toHaveLength(8)
    const seen = new Set(keys.map((k) => JSON.stringify(SLOT_SNAP[k as keyof typeof SLOT_SNAP])))
    expect(seen.size).toBe(8)
  })

  it('阶段切换音效映射', () => {
    expect(placementSoundCue('flying', 'snapping')).toBe('snap')
    expect(placementSoundCue('snapping', 'screwing')).toBe('screw')
    expect(placementSoundCue('screwing', 'done')).toBe('done')
    expect(placementSoundCue('done', 'done')).toBeNull()
  })

  it('缓动函数边界正确', () => {
    expect(easeInOutCubic(0)).toBe(0)
    expect(easeInOutCubic(1)).toBe(1)
    expect(easeInOutCubic(-1)).toBe(0)
    expect(easeInOutCubic(2)).toBe(1)
  })
})
