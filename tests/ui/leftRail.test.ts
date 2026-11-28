import { describe, expect, it } from 'vitest'
import { LEFT_RAIL_ITEMS, isLeftRailItem, leftRailFor } from '../../src/ui/layout/leftRail'

describe('左栏职责（T25）', () => {
  it('左栏只保留当天要做的事：队列 / 报价 / 工作台 / 日报', () => {
    expect(LEFT_RAIL_ITEMS).toEqual(['queue', 'quote', 'workbench', 'report'])
    expect(leftRailFor('CustomerQueue')).toBe('queue')
    expect(leftRailFor('OrderQuote')).toBe('quote')
    expect(leftRailFor('Workbench')).toBe('workbench')
    expect(leftRailFor('Delivery')).toBe('workbench')
    expect(leftRailFor('DayEndReport')).toBe('report')
  })

  it('打烊采购阶段只显示收尾卡，不再堆采购/闲鱼/员工/回收面板', () => {
    expect(leftRailFor('ShopPhase')).toBe('afterHours')
    expect(leftRailFor('DayStart')).toBeNull()
    expect(leftRailFor('RandomEvent')).toBeNull()
  })

  it('采购 / 闲鱼 / 员工 / 回收 不属于左栏条目（必须从手机或电脑打开）', () => {
    for (const id of ['purchase', 'flea', 'staff', 'recycle', 'inventory', 'shop', 'tradein']) {
      expect(isLeftRailItem(id)).toBe(false)
    }
    for (const id of LEFT_RAIL_ITEMS) expect(isLeftRailItem(id)).toBe(true)
  })
})
