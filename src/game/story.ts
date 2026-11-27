/**
 * 主线 / 对手（纯函数）
 *
 * 主线只发奖励、不做惩罚；对手只压订单预算，不额外扣钱——保持"连续经营有压力但不卡关"。
 */
import { RIVAL, STORY_MILESTONES, type StoryMilestone } from '../data/story'

export interface StoryStateLike {
  day: number
  reputation: number
  totalProfit: number
  stats: { served: number; failed: number }
}

export interface MilestoneProgress {
  milestone: StoryMilestone
  current: number
  target: number
  ratio: number
  done: boolean
  label: string
}

/** 今天是不是主线节点日（第 5 / 15 / 30 天） */
export function milestoneForDay(day: number): StoryMilestone | undefined {
  return STORY_MILESTONES.find((m) => m.day === day)
}

export function isMilestoneDay(day: number): boolean {
  return milestoneForDay(day) !== undefined
}

function metricValue(metric: StoryMilestone['goal']['metric'], state: StoryStateLike): number {
  if (metric === 'reputation') return state.reputation
  if (metric === 'served') return state.stats.served
  return Math.round(state.totalProfit)
}

/** 进度：current / target / 是否达成（用于开门卡片与日报） */
export function milestoneProgress(milestone: StoryMilestone, state: StoryStateLike): MilestoneProgress {
  const current = metricValue(milestone.goal.metric, state)
  const target = milestone.goal.target
  return {
    milestone,
    current,
    target,
    ratio: target > 0 ? Math.min(1, current / target) : 1,
    done: current >= target,
    label: milestone.goal.label + ' ¥' + current.toLocaleString('zh-CN') + ' / ¥' + target.toLocaleString('zh-CN'),
  }
}

/** 结算奖励：只在打烊时给一次 */
export function rewardFor(milestone: StoryMilestone): { cash: number; reputation: number } {
  return { cash: milestone.reward.cash, reputation: milestone.reward.reputation }
}

export interface RivalPressure {
  /** 订单预算系数（1 = 无影响） */
  budgetScale: number
  note: string
}

/**
 * 对手压价：第 6 天起出现，压力缓升但**不会低于 0.9**
 * （比 dayProfile 的 0.9 底部更松，避免两套系数叠加把玩家压死）
 */
export function rivalPressure(day: number): RivalPressure {
  if (day < RIVAL.startDay) return { budgetScale: 1, note: '街对面还空着。' }
  if (day < 15) return { budgetScale: 0.98, note: RIVAL.name + '开张了，学生单开始比价。' }
  if (day < 30) return { budgetScale: 0.95, note: RIVAL.name + '挂出特价，预算往下压了一点。' }
  return { budgetScale: 0.92, note: RIVAL.name + '扩成两家店，老客户被拉走。' }
}
