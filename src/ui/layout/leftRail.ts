/**
 * 左栏职责（T25）：只放「当天要做的事」——顾客队列 / 报价 / 工作台 / 打烊日报。
 * 采购、闲鱼、员工、回收 一律收进手机或电脑，不再占用左栏。
 */
import type { DayPhase } from '../../game/dayLoop'

export const LEFT_RAIL_ITEMS = ['queue', 'quote', 'workbench', 'report'] as const
export type LeftRailItem = (typeof LEFT_RAIL_ITEMS)[number]
export type LeftRailKind = LeftRailItem | 'afterHours' | null

export function leftRailFor(phase: DayPhase): LeftRailKind {
  switch (phase) {
    case 'CustomerQueue':
      return 'queue'
    case 'OrderQuote':
      return 'quote'
    case 'Workbench':
    case 'Delivery':
      return 'workbench'
    case 'DayEndReport':
      return 'report'
    case 'ShopPhase':
      return 'afterHours'
    default:
      return null
  }
}

/** 是否属于左栏允许保留的「当天要做的事」 */
export function isLeftRailItem(value: string): value is LeftRailItem {
  return (LEFT_RAIL_ITEMS as readonly string[]).includes(value)
}
