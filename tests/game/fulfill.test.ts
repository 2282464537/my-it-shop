import { describe, expect, it } from 'vitest'
import { fulfillPcOption } from '../../src/game/fulfill'
import { planOptions } from '../../src/game/pcOrder'
import type { Order } from '../../src/game/orders'

function order(budget: number): Order {
  return {
    id: 'o', day: 3, customer: { id: 'c', name: '张总', type: 'enterprise', patience: 70 },
    kind: 'gaming', budget, deadlineDays: 2, urgent: false, requirements: ['1080p'],
    criteria: [
      { id: 'fps1080', label: '帧数', kind: 'fps1080', target: 100 },
      { id: 'budget', label: '预算', kind: 'budget', target: budget },
      { id: 'storage', label: '容量', kind: 'storageGb', target: 1000 },
    ],
    suggested: { cpuScore: 75, gpuScore: 80, storageGb: 1000 },
  }
}

describe('交付结算（含返修风险）', () => {
  const options = planOptions(order(12000))
  const value = options[0]

  it('验收通过且不返修：收全款 + 小费，口碑 +1~+2', () => {
    const r = fulfillPcOption({ option: value, quote: value.pricing.quote, roll: 0.99 })
    expect(r.success).toBe(true)
    expect(r.repaired).toBe(false)
    expect(r.income).toBe(value.pricing.quote)
    expect(r.tip).toBeGreaterThan(0)
    expect(r.repDelta).toBeGreaterThanOrEqual(1)
  })

  it('低 roll 触发返修：收入 0、赔配件、口碑下降', () => {
    const r = fulfillPcOption({ option: value, quote: value.pricing.quote, roll: 0.001 })
    expect(r.success).toBe(false)
    expect(r.repaired).toBe(true)
    expect(r.income).toBe(0)
    expect(r.cost).toBeGreaterThan(value.build.cost)
    expect(r.repDelta).toBeLessThan(0)
  })

  it('静音方案返修率更低：同一 roll 下更容易成功', () => {
    const quiet = options.find((o) => o.style === 'quiet')
    if (!quiet) return
    const roll = (value.repairRisk + quiet.repairRisk) / 2
    expect(fulfillPcOption({ option: value, quote: value.pricing.quote, roll }).success).toBe(false)
    expect(fulfillPcOption({ option: quiet, quote: quiet.pricing.quote, roll }).success).toBe(true)
  })

  it('升级方案成功时口碑更高', () => {
    const upgrade = options.find((o) => o.style === 'upgrade')
    if (!upgrade) return
    const a = fulfillPcOption({ option: value, quote: value.pricing.quote, roll: 0.99 })
    const b = fulfillPcOption({ option: upgrade, quote: upgrade.pricing.quote, roll: 0.99 })
    expect(b.repDelta).toBeGreaterThan(a.repDelta)
  })
})
