import { describe, expect, it } from 'vitest'
import { beginDrag, dropAt, isGpuReady, resetDrag, screw, selectTool, SNAP_DISTANCE } from '../../src/game/dragAssembly'

describe('T32 拖拽装配纯状态机', () => {
  it('拿起 GPU → dragging，且零件是 gpu', () => {
    const s = beginDrag('gpu')
    expect(s.phase).toBe('dragging')
    expect(s.part).toBe('gpu')
    expect(s.error).toBeNull()
  })

  it('drop 在 GPU 槽且距离 ≤ 0.06 → snapped', () => {
    const s = dropAt(beginDrag('gpu'), 'gpu', SNAP_DISTANCE)
    expect(s.phase).toBe('snapped')
    expect(s.slot).toBe('gpu')
    expect(s.part).toBe('gpu')
    expect(s.error).toBeNull()
  })

  it('drop 在 CPU 槽 → wrong-slot，零件回墙上', () => {
    const s = dropAt(beginDrag('gpu'), 'cpu', 0.01)
    expect(s.phase).toBe('error')
    expect(s.error).toBe('wrong-slot')
    expect(s.part).toBeNull()
    expect(s.attempts).toBe(1)
  })

  it('drop 在空处 → dropped-outside 且回 idle', () => {
    const s = dropAt(beginDrag('gpu'), null, 0.3)
    expect(s.phase).toBe('idle')
    expect(s.error).toBe('dropped-outside')
    expect(s.part).toBeNull()
    expect(s.attempts).toBe(1)
  })

  it('靠近 GPU 槽但距离超过阈值 → 也按空处处理，不吸附', () => {
    const s = dropAt(beginDrag('gpu'), 'gpu', 0.08)
    expect(s.phase).toBe('idle')
    expect(s.error).toBe('dropped-outside')
  })

  it('没拿工具就拧螺丝 → no-tool，可换工具重试', () => {
    const snapped = dropAt(beginDrag('gpu'), 'gpu', 0.02)
    const s = screw(snapped)
    expect(s.phase).toBe('snapped')
    expect(s.error).toBe('no-tool')
    expect(s.attempts).toBe(1)
    expect(screw(selectTool(s, 'screwdriver')).phase).toBe('screwed')
  })

  it('拿镊子拧螺丝 → wrong-tool', () => {
    const snapped = selectTool(dropAt(beginDrag('gpu'), 'gpu', 0.02), 'tweezers')
    const s = screw(snapped)
    expect(s.phase).toBe('snapped')
    expect(s.error).toBe('wrong-tool')
    expect(s.attempts).toBe(1)
  })

  it('拿十字螺丝刀拧螺丝 → screwed', () => {
    const snapped = selectTool(dropAt(beginDrag('gpu'), 'gpu', 0.02), 'screwdriver')
    const s = screw(snapped)
    expect(s.phase).toBe('screwed')
    expect(s.error).toBeNull()
    expect(isGpuReady(s)).toBe(true)
  })

  it('reset 回到 idle，attempts 清零', () => {
    const s = resetDrag()
    expect(s).toEqual({ phase: 'idle', part: null, tool: null, error: null, slot: null, attempts: 0 })
  })

  it('同输入结果确定：跑两遍完全相等', () => {
    const run = () => {
      let s = beginDrag('gpu')
      s = dropAt(s, 'gpu', 0.03)
      s = selectTool(s, 'screwdriver')
      return screw(s)
    }
    expect(run()).toEqual(run())
  })
})
