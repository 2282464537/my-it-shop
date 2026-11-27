import { describe, expect, it } from 'vitest'
import { dayProfile, unlockedKinds, isKindUnlocked, unlockHint, nextLowRepStreak, shouldTriggerCrisis } from '../../src/game/difficulty'

describe('难度曲线', () => {
  it('前 2 天验收要求低、几乎不急单', () => {
    const p = dayProfile(1)
    expect(p.targetScale).toBeLessThan(0.8)
    expect(p.urgentChance).toBeLessThan(0.05)
    expect(p.extraOrders).toBeLessThan(0)
  })

  it('3–5 天要求抬升、急单变多；6 天后进入压力期且客户压价', () => {
    expect(dayProfile(4).targetScale).toBeGreaterThan(dayProfile(2).targetScale)
    expect(dayProfile(4).urgentChance).toBeGreaterThan(dayProfile(2).urgentChance)
    expect(dayProfile(6).budgetScale).toBeLessThanOrEqual(dayProfile(4).budgetScale)
    expect(dayProfile(6).label).toContain('压力')
    expect(dayProfile(9).budgetScale).toBeLessThan(dayProfile(6).budgetScale)
  })
})

describe('订单解锁门槛', () => {
  it('新手只能接办公/游戏/维修', () => {
    const kinds = unlockedKinds({ reputation: 50, totalProfit: 0 })
    expect(kinds).toContain('office')
    expect(kinds).toContain('gaming')
    expect(kinds).not.toContain('stream')
    expect(kinds).not.toContain('workstation')
  })

  it('口碑 ≥55 解锁直播单，口碑 ≥65 且累计利润 ≥8000 解锁工作站', () => {
    expect(isKindUnlocked('stream', { reputation: 55, totalProfit: 0 })).toBe(true)
    expect(isKindUnlocked('workstation', { reputation: 66, totalProfit: 7999 })).toBe(false)
    expect(isKindUnlocked('workstation', { reputation: 66, totalProfit: 8000 })).toBe(true)
  })

  it('未解锁时给出可读提示', () => {
    expect(unlockHint('stream', { reputation: 40, totalProfit: 0 })).toContain('口碑')
    expect(unlockHint('workstation', { reputation: 50, totalProfit: 100 })).toContain('累计利润')
    expect(unlockHint('gaming', { reputation: 50, totalProfit: 100 })).toBeNull()
  })

  it('连续 3 天低口碑触发差评潮', () => {
    let streak = 0
    for (const rep of [39, 35, 38]) streak = nextLowRepStreak(rep, streak)
    expect(streak).toBe(3)
    expect(shouldTriggerCrisis(streak)).toBe(true)
    expect(nextLowRepStreak(45, 3)).toBe(0)
  })
})
