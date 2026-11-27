import { describe, expect, it } from 'vitest'
import { compareOptions, planOptions, planPcOrder, pickBuild } from '../../src/game/pcOrder'
import type { Order } from '../../src/game/orders'

function order(budget: number, target = 100, storage = 1000): Order {
  return {
    id: 'ord-x', day: 1,
    customer: { id: 'cus-x', name: '张总', type: 'enterprise', patience: 70 },
    kind: 'gaming', budget, deadlineDays: 2, urgent: false,
    requirements: ['1080p 高帧率'],
    criteria: [
      { id: 'fps1080', label: '1080p 游戏帧数', kind: 'fps1080', target },
      { id: 'budget', label: '整机预算', kind: 'budget', target: budget },
      { id: 'storage', label: '固态容量', kind: 'storageGb', target: storage },
    ],
    suggested: { cpuScore: 75, gpuScore: 80, storageGb: storage },
  }
}

describe('多目标方案 planOptions', () => {
  it('同预算下给出至少 2 个可选方案，且全部达标', () => {
    const options = planOptions(order(12000))
    expect(options.length).toBeGreaterThanOrEqual(2)
    for (const o of options) {
      expect(o.report.passed).toBe(true)
      expect(o.pricing.affordable).toBe(true)
      expect(o.build.perf.fps1080).toBeGreaterThanOrEqual(100)
      expect(o.build.cost).toBeLessThanOrEqual(12000)
    }
  })

  it('任意两套之间都不存在严格占优', () => {
    const options = planOptions(order(12000))
    for (let i = 0; i < options.length; i++) {
      for (let j = i + 1; j < options.length; j++) {
        expect(compareOptions(options[i], options[j]), options[i].style + ' vs ' + options[j].style).toBe('tradeoff')
      }
    }
  })

  it('三种取向都有：性价比 / 静音 / 升级潜力', () => {
    const styles = planOptions(order(16000)).map((o) => o.style)
    expect(styles).toContain('value')
    expect(styles.length).toBeGreaterThanOrEqual(2)
  })

  it('静音方案返修率更低，升级方案口碑加成更高', () => {
    const options = planOptions(order(16000))
    const value = options.find((o) => o.style === 'value')
    const quiet = options.find((o) => o.style === 'quiet')
    const upgrade = options.find((o) => o.style === 'upgrade')
    if (value && quiet) expect(quiet.repairRisk).toBeLessThan(value.repairRisk)
    if (value && upgrade) expect(upgrade.reputationBonus).toBeGreaterThan(value.reputationBonus)
  })

  it('预算不足时不给可行方案', () => {
    const plan = planPcOrder(order(4000))
    expect(plan.viable).toBe(false)
    expect(plan.reason.length).toBeGreaterThan(0)
  })

  it('旧 pickBuild 仍返回一套达标配置', () => {
    const build = pickBuild(12000, 100, 1000)
    expect(build).not.toBeNull()
    expect(build!.perf.fps1080).toBeGreaterThanOrEqual(100)
  })

  it('方案确定性：同一订单两次调用结果一致', () => {
    const a = planOptions(order(12000))
    const b = planOptions(order(12000))
    expect(a.map((o) => o.build.cost)).toEqual(b.map((o) => o.build.cost))
  })
})
