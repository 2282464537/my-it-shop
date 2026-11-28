import { describe, expect, it } from 'vitest'
import { createDayState, dayReducer, type DayState } from '../../src/game/dayLoop'
import { generateOrders, type Order } from '../../src/game/orders'
import {
  createRepairSession,
  performRepairLayer,
  repairOutcome,
  repairQuote,
} from '../../src/game/phoneRepair'

const CUSTOMER = { id: 'cus-repair-0', name: '周姐', type: 'regular' as const, patience: 82 }
const REPAIR_ORDER: Order = {
  id: 'ord-2-repair',
  day: 2,
  customer: CUSTOMER,
  kind: 'repair',
  budget: 780,
  deadlineDays: 1,
  urgent: false,
  requirements: ['外屏碎了，能点亮就行'],
  criteria: [{ id: 'budget', label: '维修报价', kind: 'budget', target: 780 }],
  suggested: { cpuScore: 0, gpuScore: 0, storageGb: 0 },
  repair: { phoneId: 'phone-x1', grade: 'third', fault: '外屏碎裂' },
}

function readyState(): DayState {
  const base = createDayState(2, 12000, 52, 1)
  return { ...base, phase: 'CustomerQueue', queue: [CUSTOMER] }
}

function runRepairSession(rolls: number[]) {
  let s = createRepairSession({ orderId: REPAIR_ORDER.id, phoneId: 'phone-x1', grade: 'third' })
  s = performRepairLayer(s, 'back', rolls[0])
  s = performRepairLayer(s, 'cable', rolls[1])
  s = performRepairLayer(s, 'screen', rolls[2])
  return s
}

describe('1B 手机维修日循环接线', () => {
  it('完整成功流程：接单 → 换屏 → 结算入账 + 口碑 +2', () => {
    let s = readyState()
    s = dayReducer(s, { type: 'PICK_CUSTOMER', customerId: CUSTOMER.id, order: REPAIR_ORDER })
    expect(s.phase).toBe('OrderQuote')
    const quote = repairQuote({ grade: 'third' }).suggested
    s = dayReducer(s, { type: 'ACCEPT_ORDER', quote, grade: 'third' })
    expect(s.phase).toBe('CustomerQueue')
    expect(s.commissions[0].order.repair?.grade).toBe('third')
    s = dayReducer(s, { type: 'START_COMMISSION', id: s.commissions[0].id })
    expect(s.phase).toBe('Workbench')
    expect(s.current?.order.repair?.grade).toBe('third')
    expect(s.current?.order.quotedPrice).toBe(660)

    const session = runRepairSession([0.99, 0.99, 0.99])
    const outcome = repairOutcome(session, quote)
    expect(outcome.success).toBe(true)
    expect(outcome.profit).toBe(281)

    const cashBefore = s.cash
    s = dayReducer(s, {
      type: 'DELIVER', success: outcome.success, income: outcome.income, cost: outcome.cost, tip: outcome.tip,
      flopKind: 'repair', flopReason: '换屏返工',
    })
    expect(s.phase).toBe('OrderSettlement')
    expect(s.cash).toBe(cashBefore + 281)
    expect(s.reputation).toBe(54)
    expect(s.history[0].status).toBe('paid')
    expect(s.flops).toHaveLength(0)

    s = dayReducer(s, { type: 'SETTLE_DONE' })
    expect(s.phase).toBe('DayEndReport')
  })

  it('翻车流程：事故单进翻车收藏并扣钱', () => {
    let s = readyState()
    s = dayReducer(s, { type: 'PICK_CUSTOMER', customerId: CUSTOMER.id, order: REPAIR_ORDER })
    s = dayReducer(s, { type: 'ACCEPT_ORDER', quote: 660, grade: 'third' })
    const session = runRepairSession([0.99, 0.001, 0.99])
    const outcome = repairOutcome(session, 660)
    expect(outcome.success).toBe(false)
    expect(outcome.income).toBe(0)

    const cashBefore = s.cash
    s = dayReducer(s, {
      type: 'DELIVER', success: outcome.success, income: outcome.income, cost: outcome.cost, tip: outcome.tip,
      flopKind: 'repair', flopReason: '换屏事故：排线撕裂',
    })
    expect(s.flops).toHaveLength(1)
    expect(s.flops[0].kind).toBe('repair')
    expect(s.flops[0].loss).toBeGreaterThan(0)
    expect(s.cash).toBeLessThan(cashBefore)
    expect(s.history[0].status).toBe('failed')
  })

  it('订单生成器会产出带真实维修信息的 repair 单', () => {
    let found: Order | undefined
    for (let seed = 1; seed < 80 && !found; seed++) {
      found = generateOrders({ day: 3, reputation: 55, seed }).find((o) => o.kind === 'repair')
    }
    expect(found).toBeTruthy()
    expect(found?.repair?.phoneId).toBe('phone-x1')
    expect(['genuine', 'pulled', 'third']).toContain(found?.repair?.grade)
    expect(found?.repair?.fault.length).toBeGreaterThan(0)
  })
})
