import { describe, expect, it } from 'vitest'
import { createDayState, dayReducer } from '../../src/game/dayLoop'
import {
  BLIND_BOX_PRICE_MAX,
  BLIND_BOX_PRICE_MIN,
  blindBoxCashCap,
  blindBoxNet,
  blindBoxesForDay,
  canBuyBlindBox,
  openBlindBox,
  rollHiddenFault,
} from '../../src/game/tradeIn'

describe('赌坏机（盲盒）', () => {
  it('每天 1–3 台，价格落在同型号正常二手的 25%–45%', () => {
    for (let day = 1; day <= 30; day++) {
      const boxes = blindBoxesForDay(day)
      expect(boxes.length).toBeGreaterThanOrEqual(1)
      expect(boxes.length).toBeLessThanOrEqual(3)
      for (const box of boxes) {
        const ratio = box.price / box.normalResale
        expect(ratio).toBeGreaterThanOrEqual(BLIND_BOX_PRICE_MIN - 0.005)
        expect(ratio).toBeLessThanOrEqual(BLIND_BOX_PRICE_MAX + 0.005)
        expect(box.condition).toBeGreaterThanOrEqual(20)
        expect(box.condition).toBeLessThanOrEqual(90)
      }
    }
  })

  it('同种子生成同一批盲盒；开盒故障由台子种子决定且一开始隐藏', () => {
    const a = blindBoxesForDay(8, 12345)
    const b = blindBoxesForDay(8, 12345)
    expect(a).toEqual(b)
    for (const box of a) {
      const unit1 = openBlindBox(box, 8)
      const unit2 = openBlindBox(box, 8)
      expect(unit1.hiddenFault).toBe(unit2.hiddenFault)
      expect(unit1.hiddenFault).toBe(rollHiddenFault(box.seed))
      expect(unit1.hiddenFaultRevealed).toBe(false)
      expect(unit1.boughtDay).toBe(8)
    }
  })

  it('单台价不得超过当日现金 30%：超上限不能买，压线可以买', () => {
    const box = blindBoxesForDay(2)[0]
    const justEnough = Math.ceil(box.price / 0.3)
    expect(canBuyBlindBox(box, justEnough)).toBe(true)
    expect(blindBoxCashCap(justEnough)).toBeGreaterThanOrEqual(box.price)
    expect(canBuyBlindBox(box, justEnough - 1)).toBe(false)
    expect(canBuyBlindBox(box, box.price - 1)).toBe(false)

    const poor = createDayState(2, justEnough - 1, 50, 1)
    const blocked = dayReducer(poor, { type: 'BUY_BLIND_BOX', boxId: box.id })
    expect(blocked.recycleStock.length).toBe(0)
    expect(blocked.cash).toBe(poor.cash)

    const rich = createDayState(2, justEnough, 50, 1)
    const bought = dayReducer(rich, { type: 'BUY_BLIND_BOX', boxId: box.id })
    expect(bought.recycleStock.length).toBe(1)
    expect(bought.cash).toBe(rich.cash - box.price)
    expect(bought.blindBoxes.some((b) => b.id === box.id)).toBe(false)
    expect(bought.recycleStock[0].hiddenFaultRevealed).toBe(false)
  })

  it('20 次模拟：总期望为正，但至少出现一次亏损（不是稳赚）', () => {
    const boxes = Array.from({ length: 20 }, (_, i) => blindBoxesForDay(i + 1)[0])
    const nets = boxes.map((box) => blindBoxNet(box))
    const total = nets.reduce((a, b) => a + b, 0)
    expect(total).toBeGreaterThan(0)
    expect(nets.some((n) => n < 0)).toBe(true)
  })
})
