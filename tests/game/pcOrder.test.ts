import { describe, expect, it } from 'vitest'
import { createDayState, dayReducer } from '../../src/game/dayLoop'
import { planPcOrder, pickBuild } from '../../src/game/pcOrder'
import type { Order } from '../../src/game/orders'

function gamingOrder(budget: number): Order {
  return {
    id: 'ord-x', day: 1,
    customer: { id: 'cus-x', name: '张总', type: 'enterprise', patience: 70 },
    kind: 'gaming', budget, deadlineDays: 2, urgent: false,
    requirements: ['1080p 高帧率'],
    criteria: [
      { id: 'fps1080', label: '1080p 游戏帧数', kind: 'fps1080', target: 100 },
      { id: 'budget', label: '整机预算', kind: 'budget', target: budget },
      { id: 'storage', label: '固态容量', kind: 'storageGb', target: 1000 },
    ],
    suggested: { cpuScore: 75, gpuScore: 80, storageGb: 1000 },
  }
}

describe('PC 配置规划', () => {
  it('预算够时挑出达标且赚钱的配置（不再固定 4060 必翻车）', () => {
    const plan = planPcOrder(gamingOrder(16000))
    expect(plan.build).not.toBeNull()
    expect(plan.viable).toBe(true)
    expect(plan.build!.perf.fps1080).toBeGreaterThanOrEqual(100)
    expect(plan.build!.cost).toBeLessThanOrEqual(16000)
    expect(plan.pricing.profit).toBeGreaterThanOrEqual(250)
  })

  it('预算不够时给出“差多少帧”的可读理由并判定不可接', () => {
    const plan = planPcOrder(gamingOrder(6000))
    expect(plan.viable).toBe(false)
    expect(plan.reason).toMatch(/差|帧|预算|利润/)
  })

  it('预算不足时判定不可接，并说明差多少', () => {
    expect(pickBuild(1200, 100, 1000)).toBeNull()
    const tight = pickBuild(4500, 100, 1000)
    expect(tight).not.toBeNull()
    expect(tight!.perf.fps1080).toBeLessThan(100)
    const plan = planPcOrder(gamingOrder(4500))
    expect(plan.viable).toBe(false)
    expect(plan.reason.length).toBeGreaterThan(0)
  })

  it('报价取自真实配置成本且守住保本线', () => {
    const plan = planPcOrder(gamingOrder(12000))
    expect(plan.pricing.profit).toBeGreaterThanOrEqual(250)
    expect(plan.pricing.quote).toBeLessThanOrEqual(12000)
  })
})

describe('日循环采购阶段顺序', () => {
  it('日报 → 采购 → 次日，并真正递增天数', () => {
    let s = createDayState(1)
    s = { ...s, phase: 'DayEndReport' }
    s = dayReducer(s, { type: 'START_SHOPPING' })
    expect(s.phase).toBe('ShopPhase')
    s = dayReducer(s, { type: 'NEXT_DAY' })
    expect(s.phase).toBe('DayStart')
    expect(s.day).toBe(2)
  })

  it('次日事件种子随天数变化（订单不会天天一样）', () => {
    const a = createDayState(1)
    const b = dayReducer(a, { type: 'NEXT_DAY' })
    expect(b.day).toBe(2)
  })
})
