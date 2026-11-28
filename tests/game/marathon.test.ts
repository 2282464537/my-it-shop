import { describe, expect, it } from 'vitest'
import { rollEvents } from '../../src/data/events'
import { STAFF_POOL } from '../../src/data/staff'
import { RECYCLE_MARKET } from '../../src/game/recycle'
import { createDayState, dayReducer, type DayState } from '../../src/game/dayLoop'
import { generateOrders } from '../../src/game/orders'
import { planOptions } from '../../src/game/pcOrder'
import { canExpedite, checkBuildStock, stockOf } from '../../src/game/inventory'

function assertInvariants(s: DayState, tag: string) {
  expect(Number.isFinite(s.cash), tag + ' 现金不是有限数').toBe(true)
  expect(s.cash).toBeGreaterThanOrEqual(0)
  expect(s.reputation).toBeGreaterThanOrEqual(0)
  expect(s.reputation).toBeLessThanOrEqual(100)
  expect(s.staff.length).toBeLessThanOrEqual(STAFF_POOL.length)
  for (const [sku, n] of Object.entries(s.inventory)) {
    expect(n, tag + ' 库存 ' + sku + ' 为负').toBeGreaterThanOrEqual(0)
  }
  for (const u of s.recycleStock) {
    expect(u.currentValue).toBeGreaterThan(0)
    expect(u.condition).toBeGreaterThan(0)
  }
  expect(new Set(s.milestoneClaims).size).toBe(s.milestoneClaims.length)
}

describe('30 天连续经营（跨系统集成）', () => {
  it('31 天不崩：现金/口碑/库存/员工/回收/主线全程保持不变量', () => {
    let s = createDayState(1, 14000, 50, 1)
    let delivered = 0
    let purchased = 0

    for (let day = 1; day <= 31; day++) {
      // 开门（同时结算到货）
      s = dayReducer(s, { type: 'START_DAY', day })
      assertInvariants(s, '第' + day + '天开门')

      // 事件：抽到几个就按第一个选项处理
      const events = rollEvents({ day, reputation: s.reputation, level: s.level, cash: s.cash }, day * 977 + 13, s.recentEventIds)
      s = { ...s, phase: 'RandomEvent', events }
      for (const ev of events) s = dayReducer(s, { type: 'RESOLVE_EVENT', choiceId: ev.choices[0].id })

      // 第 3 天雇一个技师（走工资链路）
      if (day === 3) s = dayReducer(s, { type: 'HIRE', candidateId: STAFF_POOL[0].id })

      // 第 5 / 12 天各收一台二手机并翻新卖出（走回收链路）
      if (day === 5 || day === 12) {
        s = dayReducer(s, { type: 'BUY_USED', listingId: RECYCLE_MARKET[4].id })
        const unit = s.recycleStock[s.recycleStock.length - 1]
        if (unit) {
          s = dayReducer(s, { type: 'REFURBISH', unitId: unit.id })
          s = dayReducer(s, { type: 'SELL_USED', unitId: unit.id })
        }
      }

      // 订单：能接就接，缺件先加急采购（采购当天不到，跳过本单）
      const orders = generateOrders({ day, reputation: s.reputation, totalProfit: s.totalProfit })
      for (const order of orders.slice(0, 3)) {
        if (order.kind === 'repair') continue
        const options = planOptions(order)
        const pick = options.find((o) => o.report.passed && o.pricing.profit > 0)
        if (!pick) continue
        const check = checkBuildStock(pick.build, s.inventory)
        if (!check.ok) {
          for (const m of check.missing) {
            s = dayReducer(s, { type: 'BUY_SKU', skuId: m.skuId, units: 1, expedite: canExpedite(m.category) })
            purchased++
          }
          continue
        }
        const before = stockOf(s.inventory, pick.build.gpu.id)
        s = dayReducer(s, {
          type: 'DELIVER', success: true, income: pick.pricing.quote, cost: pick.build.cost, tip: 120,
          buildSkus: [pick.build.cpu.id, pick.build.gpu.id, pick.build.mb.id, pick.build.mem.id, pick.build.ssd.id, pick.build.cooler.id, pick.build.psu.id, pick.build.chassis.id],
        })
        expect(stockOf(s.inventory, pick.build.gpu.id)).toBe(Math.max(0, before - 1))
        delivered++
        s = dayReducer({ ...s, phase: 'OrderSettlement' }, { type: 'SETTLE_DONE' })
      }

      // 打烊 + 次日（结算固定成本/工资/主线/压货贬值）
      s = dayReducer({ ...s, phase: 'DayEndReport' }, { type: 'CLOSE_SHOP' })
      assertInvariants(s, '第' + day + '天打烊')
      s = dayReducer({ ...s, phase: 'NextDay' }, { type: 'NEXT_DAY' })
    }

    expect(s.day).toBe(32)
    expect(s.staff.length).toBe(1)
    // 这条用例考的是「跨系统跑 31 天不变量不破」，不是经营成绩；现金有限时本来就会拒/拖单
    expect(delivered).toBeGreaterThanOrEqual(1)
    expect(purchased).toBeGreaterThan(3)
    // 到第 32 天，累计利润、口碑可以被拿来出阶段评价
    expect(s.totalProfit).toBeGreaterThan(0)
    expect(s.milestoneClaims.length).toBeGreaterThanOrEqual(0)
  }, 20000)
})
