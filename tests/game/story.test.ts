import { describe, expect, it } from 'vitest'
import { NEGATIVE_EVENTS, RIVAL, STORY_MILESTONES } from '../../src/data/story'
import { SHOP_EVENTS } from '../../src/data/events'
import { createDayState, dayReducer } from '../../src/game/dayLoop'
import { fixedCostsFor } from '../../src/game/fixedCosts'
import { isMilestoneDay, milestoneForDay, milestoneProgress, rivalPressure } from '../../src/game/story'

describe('主线节点', () => {
  it('只在第 5 / 15 / 30 天出现，其余日子没有节点', () => {
    expect(STORY_MILESTONES.map((m) => m.day)).toEqual([5, 15, 30])
    expect(milestoneForDay(5)?.id).toBe('m-day5')
    expect(milestoneForDay(15)?.id).toBe('m-day15')
    expect(milestoneForDay(30)?.id).toBe('m-day30')
    expect(milestoneForDay(4)).toBeUndefined()
    expect(isMilestoneDay(6)).toBe(false)
  })

  it('进度按目标口径算：累计利润 / 口碑', () => {
    const m5 = milestoneForDay(5)!
    const base = createDayState(5, 5000, 50, 1)
    const near = milestoneProgress(m5, { ...base, totalProfit: 7000 })
    expect(near.done).toBe(false)
    expect(near.ratio).toBeCloseTo(0.875, 3)
    const done = milestoneProgress(m5, { ...base, totalProfit: 9000 })
    expect(done.done).toBe(true)

    const m15 = milestoneForDay(15)!
    expect(milestoneProgress(m15, { ...base, reputation: 60 }).done).toBe(false)
    expect(milestoneProgress(m15, { ...base, reputation: 66 }).done).toBe(true)
  })

  it('打烊达标才发奖，发过一次不再发', () => {
    const s0 = createDayState(5, 5000, 50, 1)
    const s1 = { ...s0, phase: 'DayEndReport' as const, totalProfit: 9000, cash: 8000 }
    const hit = dayReducer(s1, { type: 'CLOSE_SHOP' })
    const m5 = milestoneForDay(5)!
    expect(hit.milestoneClaims).toContain('m-day5')
    expect(hit.milestoneHit?.title).toBe(m5.title)
    expect(hit.milestoneHit?.cash).toBe(m5.reward.cash)
    // 现金 = 扣掉当日固定成本 + 节点奖励
    expect(hit.cash).toBe(8000 - fixedCostsFor(5, 1).total + m5.reward.cash)

    const again = dayReducer({ ...hit, phase: 'DayEndReport' }, { type: 'CLOSE_SHOP' })
    expect(again.milestoneClaims.filter((id) => id === 'm-day5').length).toBe(1)
    expect(again.cash).toBeLessThan(hit.cash + m5.reward.cash)
  })

  it('没达标不发奖，也不惩罚', () => {
    const s0 = createDayState(5, 5000, 50, 1)
    const s1 = { ...s0, phase: 'DayEndReport' as const, totalProfit: 1200 }
    const out = dayReducer(s1, { type: 'CLOSE_SHOP' })
    expect(out.milestoneClaims ?? []).toHaveLength(0)
    expect(out.milestoneHit).toBeUndefined()
  })

  it('第 15 天用口碑发奖', () => {
    const s0 = createDayState(15, 6000, 66, 1)
    const out = dayReducer({ ...s0, phase: 'DayEndReport' as const }, { type: 'CLOSE_SHOP' })
    expect(out.milestoneClaims).toContain('m-day15')
    expect(out.reputation).toBeGreaterThan(66)
  })
})

describe('对手压价', () => {
  it('第 6 天出现，压力缓升但有下限', () => {
    expect(RIVAL.startDay).toBe(6)
    expect(rivalPressure(1).budgetScale).toBe(1)
    expect(rivalPressure(5).budgetScale).toBe(1)
    expect(rivalPressure(6).budgetScale).toBe(0.98)
    expect(rivalPressure(15).budgetScale).toBe(0.95)
    expect(rivalPressure(30).budgetScale).toBe(0.92)
    let prev = 1
    for (let d = 1; d <= 40; d++) {
      const now = rivalPressure(d).budgetScale
      expect(now).toBeLessThanOrEqual(prev + 1e-9)
      expect(now).toBeGreaterThanOrEqual(0.9)
      prev = now
    }
  })
})

describe('负面事件', () => {
  const axes = ['cash', 'reputation', 'customers', 'hours', 'stock', 'tipBonus', 'priceModifier'] as const

  it('正好 2 个，且都进了随机事件池', () => {
    expect(NEGATIVE_EVENTS.length).toBe(2)
    const poolIds = new Set(SHOP_EVENTS.map((e) => e.id))
    for (const e of NEGATIVE_EVENTS) expect(poolIds.has(e.id)).toBe(true)
    // 加了负面事件之后池子变大，且没有重名
    expect(SHOP_EVENTS.length).toBeGreaterThanOrEqual(23)
    expect(new Set(SHOP_EVENTS.map((e) => e.id)).size).toBe(SHOP_EVENTS.length)
  })

  it('每个负面事件都没有"全赢"选项（和既有事件同一把尺子）', () => {
    for (const event of NEGATIVE_EVENTS) {
      expect(event.choices.length).toBeGreaterThanOrEqual(2)
      for (const a of event.choices) {
        for (const b of event.choices) {
          if (a.id === b.id) continue
          const all = axes.every((axis) => (a.effects[axis] ?? 0) >= (b.effects[axis] ?? 0))
          const better = axes.some((axis) => (a.effects[axis] ?? 0) > (b.effects[axis] ?? 0))
          expect(all && better, event.id + ': ' + a.id + ' 全面优于 ' + b.id).toBe(false)
        }
      }
    }
  })

  it('两个事件都有触发条件（不会第 1 天就来砸店）', () => {
    for (const e of NEGATIVE_EVENTS) {
      expect(e.condition).toBeDefined()
      expect(e.condition!({ day: 1, reputation: 50, level: 1, cash: 10000 })).toBe(false)
      expect(e.condition!({ day: 10, reputation: 50, level: 1, cash: 10000 })).toBe(true)
    }
  })
})
