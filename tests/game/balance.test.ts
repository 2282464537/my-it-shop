import { describe, expect, it } from 'vitest'
import { SHOP_EVENTS } from '../../src/data/events'
import { createDayState, dayReducer, type DayState } from '../../src/game/dayLoop'
import type { Order } from '../../src/game/orders'
import { createRepairSession, performRepairLayer, repairOutcome, repairQuote, RISKS } from '../../src/game/phoneRepair'
import { pcQuoteFor } from '../../src/game/pricing'

const PARTS_COST = 5200

interface Row { day: number; kind: string; quote: number; cost: number; tip: number; profit: number; repDelta: number }

function customer(name: string, id: string) {
  return { id, name, type: 'regular' as const, patience: 80 }
}

function pcOrder(day: number, budget: number, id: string, name: string): Order {
  return {
    id, day, customer: customer(name, id),
    kind: 'gaming', budget, deadlineDays: 2, urgent: false,
    requirements: ['1080p 高帧率'], criteria: [{ id: 'budget', label: '整机预算', kind: 'budget', target: budget }],
    suggested: { cpuScore: 75, gpuScore: 80, storageGb: 1000 },
  }
}

function repairOrder(day: number, grade: 'genuine' | 'pulled' | 'third', budget: number, id: string, name: string): Order {
  return {
    id, day, customer: customer(name, id),
    kind: 'repair', budget, deadlineDays: 1, urgent: false,
    requirements: ['外屏碎了'], criteria: [{ id: 'budget', label: '维修报价', kind: 'budget', target: budget }],
    suggested: { cpuScore: 0, gpuScore: 0, storageGb: 0 },
    repair: { phoneId: 'phone-x1', grade, fault: '外屏碎裂' },
  }
}

function pick(s: DayState, order: Order): DayState {
  let next = { ...s, phase: 'CustomerQueue' as const, queue: [order.customer] }
  return dayReducer(next, { type: 'PICK_CUSTOMER', customerId: order.customer.id, order })
}

describe('3 天平衡模拟（PC + 手机各 2 单）', () => {
  it('profit/口碑记录：四单都盈利，失败可恢复，无负现金', () => {
    const rows: Row[] = []
    let s = createDayState(1, 12600, 52, 1)

    for (let day = 1; day <= 2; day++) {
      const pc = pcOrder(day, day === 1 ? 8000 : 16000, 'pc-' + day, '玩家' + day)
      const repair = repairOrder(day, day === 1 ? 'third' : 'pulled', day === 1 ? 780 : 1360, 'rp-' + day, '周姐' + day)

      const pricing = pcQuoteFor({ budget: pc.budget, partsCost: PARTS_COST })
      expect(pricing.affordable).toBe(true)
      let before = pick(s, pc)
      before = dayReducer(before, { type: 'ACCEPT_ORDER', quote: pricing.quote })
      before = dayReducer(before, { type: 'FINISH_BUILD' })
      const repBefore = before.reputation
      before = dayReducer(before, {
        type: 'DELIVER', success: true, income: pricing.quote, cost: PARTS_COST, tip: 120,
        flopKind: 'pc', flopReason: '验收未通过',
      })
      rows.push({ day, kind: 'PC 整机', quote: pricing.quote, cost: PARTS_COST, tip: 120, profit: pricing.quote + 120 - PARTS_COST, repDelta: before.reputation - repBefore })
      s = before

      const quote = repairQuote({ grade: repair.repair!.grade }).suggested
      let r = pick(s, repair)
      r = dayReducer(r, { type: 'ACCEPT_ORDER', quote, grade: repair.repair!.grade })
      let session = createRepairSession({ orderId: repair.id, phoneId: 'phone-x1', grade: repair.repair!.grade })
      session = performRepairLayer(session, 'back', 0.99)
      session = performRepairLayer(session, 'cable', 0.99)
      session = performRepairLayer(session, 'screen', 0.99)
      const outcome = repairOutcome(session, quote)
      expect(outcome.success).toBe(true)
      const rep2 = r.reputation
      r = dayReducer(r, {
        type: 'DELIVER', success: outcome.success, income: outcome.income, cost: outcome.cost, tip: outcome.tip,
        flopKind: 'repair', flopReason: '换屏返工',
      })
      rows.push({ day, kind: '手机换屏', quote, cost: outcome.cost, tip: outcome.tip, profit: outcome.profit, repDelta: r.reputation - rep2 })
      s = dayReducer(r, { type: 'SETTLE_DONE' })
      if (s.phase !== 'DayEndReport') {
        s = dayReducer(s, { type: 'SETTLE_DONE' })
      }
      expect(s.phase).toBe('DayEndReport')
      s = dayReducer(s, { type: 'NEXT_DAY' })
    }

    const t = [
      ['天', '类型', '报价', '成本', '小费', '利润', '口碑'],
      ...rows.map((r) => [r.day, r.kind, r.quote, r.cost, r.tip, r.profit, r.repDelta]),
    ]
    console.table(t)

    expect(rows).toHaveLength(4)
    expect(rows.filter((r) => r.kind === 'PC 整机')).toHaveLength(2)
    expect(rows.filter((r) => r.kind === '手机换屏')).toHaveLength(2)
    expect(rows.every((r) => r.profit > 0)).toBe(true)
    expect(s.day).toBe(3)
    expect(s.cash).toBeGreaterThan(12600)
    expect(s.cash).toBeGreaterThanOrEqual(0)
    expect(s.reputation).toBeGreaterThanOrEqual(52)
    expect(s.flops).toHaveLength(0)
  })

  it('低预算整机明确拒单，不做亏本单', () => {
    const bad = pcQuoteFor({ budget: 4500, partsCost: PARTS_COST })
    expect(bad.affordable).toBe(false)
    expect(bad.quote).toBeLessThan(PARTS_COST)
    const good = pcQuoteFor({ budget: 6000, partsCost: PARTS_COST })
    expect(good.affordable).toBe(true)
    expect(good.quote).toBeGreaterThanOrEqual(PARTS_COST + 250)
  })

  it('每个随机事件都没有“全赢”选项（无单一必胜策略）', () => {
    // 价值轴：最后一条 recycle 把「收到一台二手机」也算成资产（否则「花钱收货」会被误判成严格劣势）
    const axes = ['cash', 'reputation', 'customers', 'hours', 'stock', 'tipBonus', 'priceModifier', 'recycle'] as const
    const valueOf = (effects: unknown, axis: string): number => {
      const e = effects as { usedListing?: string } & Record<string, number | undefined>
      return axis === 'recycle' ? (e.usedListing ? 1 : 0) : Number(e[axis] ?? 0)
    }
    for (const event of SHOP_EVENTS) {
      expect(event.choices.length).toBeGreaterThanOrEqual(2)
      for (let i = 0; i < event.choices.length; i++) {
        for (let j = 0; j < event.choices.length; j++) {
          if (i === j) continue
          const a = event.choices[i].effects
          const b = event.choices[j].effects
          const geAll = axes.every((axis) => valueOf(a, axis) >= valueOf(b, axis))
          const gtOne = axes.some((axis) => valueOf(a, axis) > valueOf(b, axis))
          expect(geAll && gtOne, event.id + ': ' + event.choices[i].id + ' 全面优于 ' + event.choices[j].id).toBe(false)
        }
      }
    }
  })

  it('维修风险期望值为正但不为零，让玩家有取舍', () => {
    const margin = { genuine: 461, pulled: 281, third: 141 }
    for (const grade of ['genuine', 'pulled', 'third'] as const) {
      const riskCost = 0.08 * RISKS.seal.cash + 0.12 * RISKS['cable-tear'].cash + 0.12 * RISKS['cable-tear'].cash
      expect(margin[grade] - riskCost).toBeGreaterThan(0)
      expect(riskCost).toBeGreaterThan(30)
    }
  })
})
