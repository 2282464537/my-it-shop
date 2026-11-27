import { describe, expect, it } from 'vitest'
import { rollEvents, SHOP_EVENTS } from '../../src/data/events'

describe('事件不重复（跨天窗口）', () => {
  it('最近事件进入排除池后不会再被抽到', () => {
    const ctx = { day: 3, reputation: 60, level: 1, cash: 12000 }
    const recent = SHOP_EVENTS.slice(0, 6).map((e) => e.id)
    for (let seed = 1; seed < 40; seed++) {
      const picked = rollEvents(ctx, seed, recent).map((e) => e.id)
      for (const id of picked) expect(recent).not.toContain(id)
    }
  })

  it('排除过多时退回完整池，不会抽空', () => {
    const ctx = { day: 2, reputation: 50, level: 1, cash: 10000 }
    const all = SHOP_EVENTS.map((e) => e.id)
    const picked = rollEvents(ctx, 7, all)
    expect(picked.length).toBeGreaterThan(0)
  })

  it('连续 3 天窗口累积：第 3 天不会与第 1、2 天重复', () => {
    const ctx = { day: 1, reputation: 55, level: 1, cash: 12000 }
    let used: string[] = []
    const perDay: string[][] = []
    for (let day = 1; day <= 3; day++) {
      const events = rollEvents({ ...ctx, day }, day * 977 + 13, used)
      perDay.push(events.map((e) => e.id))
      used = Array.from(new Set([...used, ...events.map((e) => e.id)])).slice(-14)
    }
    const flat = perDay.flat()
    const unique = new Set(flat)
    expect(unique.size).toBe(flat.length)
  })
})
