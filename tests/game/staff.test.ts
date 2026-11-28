import { describe, expect, it } from 'vitest'
import { STAFF_POOL } from '../../src/data/staff'
import { createDayState, dayReducer, settleFixedCosts } from '../../src/game/dayLoop'
import { fixedCostsFor } from '../../src/game/fixedCosts'
import {
  SEVERANCE_DAYS,
  assemblyMinutes,
  bestSkill,
  candidateById,
  dailyPayroll,
  frontdeskAcceptanceBonus,
  hireStaff,
  repairMinutes,
  severanceFor,
  signingFeeFor,
} from '../../src/game/staff'
import type { Order } from '../../src/game/orders'

const TECH = STAFF_POOL.find((c) => c.role === 'technician' && c.skill >= 85)!
const DESK = STAFF_POOL.find((c) => c.role === 'frontdesk')!

function order(day = 3): Order {
  return {
    id: 'staff-1', day, customer: { id: 'c1', name: '测试', type: 'regular', patience: 80 },
    kind: 'gaming', budget: 9000, deadlineDays: 2, urgent: false,
    requirements: ['1080p'], criteria: [{ id: 'budget', label: '整机预算', kind: 'budget', target: 9000 }],
    suggested: { cpuScore: 60, gpuScore: 50, storageGb: 1000 },
  }
}

describe('员工系统', () => {
  it('技师缩短工时：高技能封顶 40 分钟装配 / 23 分钟换屏，没技师回到基准', () => {
    expect(assemblyMinutes([])).toBe(60)
    expect(repairMinutes([])).toBe(30)
    const rookie = { ...TECH, skill: 45, id: 'tech-xiaozhou', hiredDay: 3 }
    expect(assemblyMinutes([rookie])).toBe(49)
    expect(assemblyMinutes([{ ...TECH, hiredDay: 3 }])).toBe(40)
    expect(repairMinutes([{ ...TECH, hiredDay: 3 }])).toBe(23)
    expect(bestSkill([{ ...TECH, hiredDay: 3 }], 'technician')).toBe(85)
  })

  it('前台给接受度加成，上限 5%', () => {
    expect(frontdeskAcceptanceBonus([])).toBe(0)
    expect(frontdeskAcceptanceBonus([{ ...DESK, hiredDay: 2 }])).toBe(0.03)
    const star = { ...DESK, skill: 100, id: 'desk-star', hiredDay: 2 }
    expect(frontdeskAcceptanceBonus([star])).toBe(0.05)
  })

  it('录用：扣半天工资做签约费，同一人不能重复雇，现金不够雇不了', () => {
    const s0 = createDayState(3, 5000, 50, 1)
    const fee = signingFeeFor(TECH)
    expect(fee).toBe(Math.round(TECH.dailyWage * 0.5))
    const s1 = dayReducer(s0, { type: 'HIRE', candidateId: TECH.id })
    expect(s1.staff.length).toBe(1)
    expect(s1.staff[0].id).toBe(TECH.id)
    expect(s1.staff[0].hiredDay).toBe(3)
    expect(s1.cash).toBe(s0.cash - fee)

    const again = dayReducer(s1, { type: 'HIRE', candidateId: TECH.id })
    expect(again.staff.length).toBe(1)
    expect(again.cash).toBe(s1.cash)

    const broke = dayReducer({ ...s0, cash: 0 }, { type: 'HIRE', candidateId: TECH.id })
    expect(broke.staff.length).toBe(0)
  })

  it('解雇赔 3 天工资；现金赔不起就炒不掉', () => {
    const s0 = createDayState(4, 5000, 50, 1)
    const hired = dayReducer(s0, { type: 'HIRE', candidateId: DESK.id })
    const fee = severanceFor(hired.staff[0])
    expect(fee).toBe(DESK.dailyWage * SEVERANCE_DAYS)

    const fired = dayReducer(hired, { type: 'FIRE', staffId: DESK.id })
    expect(fired.staff.length).toBe(0)
    expect(fired.cash).toBe(hired.cash - fee)

    const poor = dayReducer({ ...hired, cash: 10 }, { type: 'FIRE', staffId: DESK.id })
    expect(poor.staff.length).toBe(1)
  })

  it('工资进每日固定成本：没接单也照发，现金不够记欠款', () => {
    const s0 = createDayState(3, 5000, 50, 1)
    const hired = dayReducer(s0, { type: 'HIRE', candidateId: TECH.id })
    const wage = dailyPayroll(hired.staff)
    expect(wage).toBe(TECH.dailyWage)

    const settled = settleFixedCosts({ ...hired, cash: 1200 })
    const fixed = fixedCostsFor(3, 1)
    expect(settled.lastCosts?.payroll).toBe(wage)
    expect(settled.lastCosts?.total).toBe(fixed.total + rescueInventory(hired) + wage)
    expect(settled.cash).toBe(0)
    expect(settled.arrears).toBe(settled.lastCosts!.total - 1200)
  })

  it('前台在没翻车的日子多 +1 口碑，有翻车就不加', () => {
    const s0 = createDayState(5, 8000, 50, 1)
    const hired = dayReducer(s0, { type: 'HIRE', candidateId: DESK.id })
    const clean = dayReducer({ ...hired, phase: 'DayEndReport' }, { type: 'CLOSE_SHOP' })
    expect(clean.reputation).toBe(hired.reputation + 1)

    const withFlop = dayReducer({ ...hired, phase: 'DayEndReport', stats: { ...hired.stats, failed: 1 } }, { type: 'CLOSE_SHOP' })
    expect(withFlop.reputation).toBe(hired.reputation)

    const noDesk = dayReducer({ ...s0, phase: 'DayEndReport' }, { type: 'CLOSE_SHOP' })
    expect(noDesk.reputation).toBe(s0.reputation)
  })

  it('接单后工时按技师算：49 分钟而不是 60', () => {
    const s0 = createDayState(3, 8000, 50, 1)
    const hired = dayReducer(s0, { type: 'HIRE', candidateId: 'tech-xiaozhou' })
    const o = order()
    const picked = dayReducer({ ...hired, phase: 'CustomerQueue', queue: [o.customer], queueOrders: [o] }, {
      type: 'PICK_CUSTOMER', customerId: o.customer.id, order: o,
    })
    const accepted = dayReducer(picked, { type: 'ACCEPT_ORDER', quote: 7000 })
    expect(accepted.clock).toBe(picked.clock + 15)
    const started = dayReducer(accepted, { type: 'START_COMMISSION', id: accepted.commissions[0].id })
    expect(started.clock).toBe(picked.clock + 15 + 49)

    const noStaffAccepted = dayReducer(dayReducer({ ...s0, phase: 'CustomerQueue', queue: [o.customer], queueOrders: [o] }, {
      type: 'PICK_CUSTOMER', customerId: o.customer.id, order: o,
    }), { type: 'ACCEPT_ORDER', quote: 7000, })
    const noStaffStarted = dayReducer(noStaffAccepted, { type: 'START_COMMISSION', id: noStaffAccepted.commissions[0].id })
    expect(noStaffStarted.clock).toBe(s0.clock + 15 + 60)
  })

  it('人才市场数据自洽：id 唯一、技能与日薪在合理区间', () => {
    const ids = new Set(STAFF_POOL.map((c) => c.id))
    expect(ids.size).toBe(STAFF_POOL.length)
    for (const c of STAFF_POOL) {
      expect(c.skill).toBeGreaterThan(20)
      expect(c.skill).toBeLessThanOrEqual(100)
      expect(c.dailyWage).toBeGreaterThan(100)
      expect(candidateById(c.id)?.name).toBe(c.name)
    }
  })
})

function rescueInventory(s: { stockUnits: number }): number {
  return s.stockUnits > 0 ? Math.round(s.stockUnits * 50 + s.stockUnits * 600 * 0.02) : 0
}
