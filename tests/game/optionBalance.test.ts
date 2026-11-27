import { describe, expect, it } from 'vitest'
import { STYLE_TUNING, compareOptions, planOptions } from '../../src/game/pcOrder'
import { REP_TO_CASH, expectedNetProfit, repBudgetFactor, repairCashLoss } from '../../src/game/reputation'
import type { Order } from '../../src/game/orders'

function order(budget: number): Order {
  return {
    id: 'o', day: 6, customer: { id: 'c', name: '张总', type: 'enterprise', patience: 70 },
    kind: 'gaming', budget, deadlineDays: 2, urgent: false, requirements: ['1080p'],
    criteria: [
      { id: 'fps1080', label: '帧数', kind: 'fps1080', target: 100 },
      { id: 'budget', label: '预算', kind: 'budget', target: budget },
      { id: 'storage', label: '容量', kind: 'storageGb', target: 1000 },
    ],
    suggested: { cpuScore: 75, gpuScore: 80, storageGb: 1000 },
  }
}

const BUDGETS = [8000, 10000, 12000, 16000]

describe('口碑折算', () => {
  it('口碑每 +1 点带来 0.5% 预算，钳制在 0.7–1.35', () => {
    expect(repBudgetFactor(50)).toBeCloseTo(1, 5)
    expect(repBudgetFactor(60)).toBeCloseTo(1.05, 5)
    expect(repBudgetFactor(100)).toBeCloseTo(1.25, 5)
    expect(repBudgetFactor(0)).toBeCloseTo(0.75, 5)
    expect(repBudgetFactor(200)).toBe(1.35)
    expect(repBudgetFactor(-200)).toBe(0.7)
  })

  it('1 点口碑折算 ¥120，写进常量与文档', () => {
    expect(REP_TO_CASH).toBe(120)
  })

  it('返修损失 = 赔件 + 返修工时 + 口碑下降折算', () => {
    const loss = repairCashLoss(6000)
    expect(loss).toBeGreaterThanOrEqual(6000 * 0.12 + 120)
    expect(loss).toBeGreaterThan(900)
  })

  it('期望净利润公式可手算核对', () => {
    const ev = expectedNetProfit({ profit: 1000, quote: 7000, buildCost: 6000, acceptance: 0.8, repairRisk: 0.1, reputationBonus: 1 })
    const tip = Math.round(7000 * 0.02) + 120
    const loss = repairCashLoss(6000)
    const manual = 0.8 * ((1 - 0.1) * (1000 + tip) - 0.1 * loss + (1 - 0.1) * 1 * REP_TO_CASH)
    expect(Math.abs(ev - manual)).toBeLessThan(2)
  })
})

describe('三套方案期望净利润', () => {
  it('极差 ≤15%（每个预算档都成立）', () => {
    for (const budget of BUDGETS) {
      const options = planOptions(order(budget))
      if (options.length < 2) continue
      const evs = options.map((o) => o.expectedProfit)
      const spread = (Math.max(...evs) - Math.min(...evs)) / Math.max(...evs)
      expect(spread, 'budget ' + budget + ' spread ' + (spread * 100).toFixed(1) + '%').toBeLessThanOrEqual(0.15)
    }
  })

  it('任意两套仍不严格占优（利润/返修/口碑/接受度四轴）', () => {
    for (const budget of BUDGETS) {
      const options = planOptions(order(budget))
      for (let i = 0; i < options.length; i++) {
        for (let j = i + 1; j < options.length; j++) {
          expect(compareOptions(options[i], options[j]), budget + ' ' + options[i].style + ' vs ' + options[j].style).toBe('tradeoff')
        }
      }
    }
  })

  it('取向参数可追溯：风险与口碑加成来自 STYLE_TUNING', () => {
    const options = planOptions(order(12000))
    for (const o of options) {
      expect(o.reputationBonus).toBe(STYLE_TUNING[o.style].repBonus)
      expect(o.repairRisk).toBeGreaterThanOrEqual(0.01)
    }
  })
})
