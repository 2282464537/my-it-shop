import { describe, expect, it } from 'vitest'
import { createDayState } from '../../src/game/dayLoop'
import { DAY_STATE_VERSION, migrateDayState, packDaySave } from '../../src/game/dayMigrations'
import { deserializeDayState, serializeDayState } from '../../src/game/daySaves'

/** 模拟 phase 2 时代的老存档：没有 inventory/staff/recycleStock/milestoneClaims */
function v1Blob(over: Record<string, unknown> = {}) {
  return {
    version: 1,
    savedAt: 1732800000000,
    state: {
      day: 7,
      phase: 'CustomerQueue',
      hour: 11,
      clock: 660,
      cash: 4321,
      reputation: 58,
      level: 2,
      queue: [{ id: 'c1', name: '王姐', type: 'regular', patience: 80 }],
      queueOrders: [],
      events: [],
      resolvedEvents: [],
      recentEventIds: ['rush-hour'],
      priceModifier: 0,
      tipBonus: 0,
      stock: 0,
      purchases: ['bench'],
      history: [{ id: 'h0', customer: '王姐', amount: 800, status: 'paid' }],
      flops: [],
      totalProfit: 5120,
      arrears: 0,
      lowRepStreak: 0,
      stockUnits: 2,
      stats: { income: 800, cost: 500, tips: 20, profit: 320, served: 1, failed: 0 },
      ...over,
    },
  }
}

describe('日循环存档迁移', () => {
  it('v1 老存档补齐 phase 3 字段：库存/员工/回收/主线声明都是可用值', () => {
    const s = migrateDayState(v1Blob())
    expect(s).not.toBeNull()
    expect(s!.day).toBe(7)
    expect(s!.phase).toBe('CustomerQueue')
    expect(s!.cash).toBe(4321)
    expect(s!.purchases).toContain('bench')
    expect(s!.stats.served).toBe(1)
    // phase 3 新增字段全部有值，UI 不会读到 undefined
    expect(Object.values(s!.inventory).reduce((a, b) => a + b, 0)).toBeGreaterThan(0)
    expect(Array.isArray(s!.inbound)).toBe(true)
    expect(Array.isArray(s!.staff)).toBe(true)
    expect(Array.isArray(s!.recycleStock)).toBe(true)
    expect(s!.tradeInSellers.length).toBeGreaterThanOrEqual(1)
    expect(s!.blindBoxes.length).toBeGreaterThanOrEqual(1)
    expect(Array.isArray(s!.recycleParts)).toBe(true)
    expect(Array.isArray(s!.milestoneClaims)).toBe(true)
    expect(s!.queue.length).toBe(1)
  })

  it('已有的新字段不被覆盖（玩家自己买的库存/雇的人留着）', () => {
    const s = migrateDayState(v1Blob({
      inventory: { 'gpu-rtx4060': 2 },
      staff: [{ id: 'tech-xiaozhou', name: '小周', role: 'technician', skill: 45, dailyWage: 160, note: '', hiredDay: 3 }],
      recycleStock: [],
      milestoneClaims: ['m-day5'],
      inbound: [{ skuId: 'gpu-rtx5090', units: 1, arriveDay: 9 }],
    }))
    expect(s!.inventory['gpu-rtx4060']).toBe(2)
    expect(s!.staff.length).toBe(1)
    expect(s!.milestoneClaims).toEqual(['m-day5'])
    expect(s!.inbound[0].skuId).toBe('gpu-rtx5090')
  })

  it('v2 老存档升 v7：readCards/采购欠款/闲鱼/来卖二手/委托字段补默认值', () => {
    const blob = { ...v1Blob(), version: 2 }
    const s = migrateDayState(blob)
    expect(s).not.toBeNull()
    expect(s!.readCards).toEqual([])
    expect(s!.purchaseArrears).toBe(0)
    expect(s!.lastArrivalDue).toBe(0)
    expect(s!.lastArrivalShortfall).toBe(0)
    expect(s!.flea.listings).toEqual([])
    expect(s!.flea.courtExp).toBe(0)
    expect(s!.tradeInSellers.length).toBeGreaterThanOrEqual(1)
    expect(s!.blindBoxes.length).toBeGreaterThanOrEqual(1)
    expect(s!.recycleParts).toEqual([])
    expect(s!.commissions).toEqual([])
    expect(DAY_STATE_VERSION).toBe(7)
  })

  it('已读知识卡随存档持久化：序列化往返不丢', () => {
    const state = createDayState(4, 8000, 55, 1)
    state.readCards = ['k-screen', 'k-acceptance']
    const back = deserializeDayState(serializeDayState(state))
    expect(back!.readCards).toEqual(['k-screen', 'k-acceptance'])
  })

  it('坏存档一律返回 null（宁可开新档，也不带半坏状态进游戏）', () => {
    expect(migrateDayState(null)).toBeNull()
    expect(migrateDayState('garbage')).toBeNull()
    expect(migrateDayState({ version: 1 })).toBeNull()
    expect(migrateDayState({ version: 1, state: { day: 'x' } })).toBeNull()
    // 未来版本不猜 schema
    expect(migrateDayState({ version: DAY_STATE_VERSION + 1, state: { day: 3 } })).toBeNull()
  })

  it('旧存档里的 null 数组会被兜底成空数组', () => {
    const s = migrateDayState(v1Blob({ queue: null, history: null, flops: undefined, staff: null, inbound: null }))
    expect(s!.queue).toEqual([])
    expect(s!.history).toEqual([])
    expect(s!.flops).toEqual([])
    expect(s!.staff).toEqual([])
    expect(s!.inbound).toEqual([])
  })

  it('序列化往返：新字段不丢，版本号是当前版本', () => {
    const state = createDayState(9, 9000, 61, 2)
    state.inventory['gpu-rtx4060'] = 3
    state.staff = [{ id: 'desk-amei', name: '阿梅', role: 'frontdesk', skill: 60, dailyWage: 140, note: '', hiredDay: 8 }]
    const text = serializeDayState(state)
    const blob = JSON.parse(text)
    expect(blob.version).toBe(DAY_STATE_VERSION)
    const back = deserializeDayState(text)
    expect(back!.day).toBe(9)
    expect(back!.inventory['gpu-rtx4060']).toBe(3)
    expect(back!.staff[0].id).toBe('desk-amei')
    expect(back!.staff[0].hiredDay).toBe(8)
  })

  it('迁移幂等：迁移过的存档再迁移一遍，关键字段不变', () => {
    const once = migrateDayState(v1Blob())!
    const twice = migrateDayState(packDaySave(once))!
    expect(twice.day).toBe(once.day)
    expect(twice.cash).toBe(once.cash)
    expect(twice.inventory).toEqual(once.inventory)
    expect(twice.milestoneClaims).toEqual(once.milestoneClaims)
    expect(twice.staff).toEqual(once.staff)
  })
})
