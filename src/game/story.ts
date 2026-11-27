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


export interface StageReview {
  tier: 'survive' | 'known' | 'peak'
  title: string
  brief: string
}

/** 第 30 天之后给一次阶段评价（不是通关，也不是结局；后面继续开） */
export const STAGE_REVIEW_DAY = 30

export function stageReviewFor(state: { day: number; totalProfit: number; reputation: number }): StageReview | undefined {
  if (state.day <= STAGE_REVIEW_DAY) return undefined
  const profit = Math.round(state.totalProfit)
  if (profit >= 120000 && state.reputation >= 85) {
    return { tier: 'peak', title: '三十天：人生巅峰的样子', brief: '本地装机圈提起这条街，先说的是你的店名。攒下的不只是钱，是别人愿意排队等你。' }
  }
  if (profit >= 60000 && state.reputation >= 65) {
    return { tier: 'known', title: '三十天：小有名气', brief: '学生和写字楼都认得你了，房租不再是压力，只是每天要处理的事更多。' }
  }
  return { tier: 'survive', title: '三十天：稳住了', brief: '没暴富，也没关张。三十天里没欠租没砸招牌，对小店来说这已经是本事。' }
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
