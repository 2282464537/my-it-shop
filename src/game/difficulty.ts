/** 难度曲线与订单解锁（纯函数） */
import type { OrderKind } from './orders'

export interface DayProfile {
  /** 订单预算缩放（越晚客户越会压价） */
  budgetScale: number
  /** 验收目标缩放（越晚客户要求越高） */
  targetScale: number
  /** 当天订单数量加成 */
  extraOrders: number
  /** 急单概率 */
  urgentChance: number
  /** 说明文案（给日报/调试用） */
  label: string
}

/**
 * 第 1–10 天曲线：
 * - 1–2 天：教学期，预算正常但验收目标低（60–70 帧），单量少、几乎不急单
 * - 3–5 天：验收目标抬到 85%，出现急单与涨价，开始需要取舍
 * - 6–10 天：验收目标 100%，客户压价、固定成本上浮，必须做高毛利单
 */
export function dayProfile(day: number): DayProfile {
  if (day <= 2) return { budgetScale: 1, targetScale: 0.7, extraOrders: -1, urgentChance: 0.02, label: '教学期：单少、要求低、几乎不翻车' }
  if (day <= 5) return { budgetScale: 0.98, targetScale: 0.85, extraOrders: 0, urgentChance: 0.16, label: '成长期：要求提高，出现急单与涨价' }
  if (day <= 7) return { budgetScale: 0.94, targetScale: 1, extraOrders: 0, urgentChance: 0.22, label: '压力期：固定成本上涨、客户压价' }
  return { budgetScale: 0.9, targetScale: 1, extraOrders: 0, urgentChance: 0.26, label: '高压期：只接高毛利单才稳' }
}

export interface UnlockContext {
  reputation: number
  totalProfit: number
}

/** 高预算订单的解锁门槛：直播看口碑，工作站还要累计利润 */
export function unlockedKinds({ reputation, totalProfit }: UnlockContext): OrderKind[] {
  const kinds: OrderKind[] = ['office', 'gaming', 'repair']
  if (reputation >= 55) kinds.push('stream')
  if (reputation >= 65 && totalProfit >= 8000) kinds.push('workstation')
  return kinds
}

export function isKindUnlocked(kind: OrderKind, ctx: UnlockContext): boolean {
  return unlockedKinds(ctx).includes(kind)
}

/** 解锁提示：告诉玩家还差什么 */
export function unlockHint(kind: OrderKind, ctx: UnlockContext): string | null {
  if (isKindUnlocked(kind, ctx)) return null
  if (kind === 'stream') return '直播单需要口碑 ≥ 55（当前 ' + ctx.reputation + '）'
  if (kind === 'workstation') {
    return '工作站单需要口碑 ≥ 65 且累计利润 ≥ ¥8000（当前 口碑 ' + ctx.reputation + '、累计利润 ¥' + Math.round(ctx.totalProfit) + '）'
  }
  return null
}

export const LOW_REP_THRESHOLD = 40
export const LOW_REP_STREAK_FOR_CRISIS = 3
export const CRISIS_EVENT_ID = 'bad-review-wave'

/** 连续低口碑是否触发差评潮 */
export function shouldTriggerCrisis(lowRepStreak: number): boolean {
  return lowRepStreak >= LOW_REP_STREAK_FOR_CRISIS
}

export function nextLowRepStreak(reputation: number, current: number): number {
  return reputation < LOW_REP_THRESHOLD ? current + 1 : 0
}
