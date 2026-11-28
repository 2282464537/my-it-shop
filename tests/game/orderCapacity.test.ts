import { describe, expect, it } from 'vitest'
import { baseOrderCount, extraOrdersWasted, generateOrders, MAX_ORDERS_PER_DAY } from '../../src/game/orders'

describe('员工客流上限死区（T12）', () => {
  it('高口碑日基数已 5 时，额外客源被上限吃掉；提示纯函数为真', () => {
    expect(baseOrderCount(7, 100)).toBe(MAX_ORDERS_PER_DAY)
    expect(extraOrdersWasted(baseOrderCount(7, 100), 1)).toBe(true)
    expect(generateOrders({ day: 7, reputation: 100, seed: 3, extraOrders: 1 })).toHaveLength(MAX_ORDERS_PER_DAY)
    expect(extraOrdersWasted(baseOrderCount(4, 50), 1)).toBe(false)
  })
})
