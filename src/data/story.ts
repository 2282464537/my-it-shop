import type { ShopEvent } from './events'

/**
 * 主线 / 对手 / 负面事件骨架（纯数据）
 *
 * 主线不是关卡：三个节点只是"日子到了，问你一句"——做到有奖励，做不到不惩罚、不 Game Over。
 * 对手「快修 3C」从第 6 天开始压价，压力随时间缓升（纯函数在 game/story.ts）。
 */

export type StoryMetric = 'totalProfit' | 'reputation' | 'served'

export interface StoryGoal {
  metric: StoryMetric
  target: number
  label: string
}

export interface StoryMilestone {
  id: string
  day: number
  title: string
  brief: string
  goal: StoryGoal
  reward: { cash: number; reputation: number }
  rivalNote: string
}

export const STORY_MILESTONES: StoryMilestone[] = [
  {
    id: 'm-day5',
    day: 5,
    title: '第 5 天 · 这笔账回本了吗',
    brief: '把开店以来的累计利润做到 ¥8,000，房租、工具和你那口锅才算回本。',
    goal: { metric: 'totalProfit', target: 8000, label: '累计利润' },
    reward: { cash: 600, reputation: 2 },
    rivalNote: '街对面新开了一家「快修 3C」，开始跟你抢学生单。',
  },
  {
    id: 'm-day15',
    day: 15,
    title: '第 15 天 · 让街上知道你',
    brief: '口碑做到 65，让周边写字楼的人先想到你。',
    goal: { metric: 'reputation', target: 65, label: '口碑' },
    reward: { cash: 1200, reputation: 3 },
    rivalNote: '对手挂出「换屏 ¥99」的牌子，价格战开始。',
  },
  {
    id: 'm-day30',
    day: 30,
    title: '第 30 天 · 三十天账本',
    brief: '累计利润 ¥60,000：从"能活下来"到"有点样子"。',
    goal: { metric: 'totalProfit', target: 60000, label: '累计利润' },
    reward: { cash: 3000, reputation: 5 },
    rivalNote: '对手扩成了两家店，你的老客户开始被拉走。',
  },
]

/** 竞争对手：只影响订单预算（在 game/story.ts 里给系数），不改验收规则 */
export const RIVAL = {
  name: '快修 3C',
  owner: '老段',
  /** 第几天开始出现 */
  startDay: 6,
  note: '同一街区、同一批学生客户；不抢你的单，但会把预算往下压。',
}

/** 两个负面事件（加进随机事件池；和既有 22 个事件不重名、同样有取舍） */
export const NEGATIVE_EVENTS: ShopEvent[] = [
  {
    id: 'poach-staff',
    title: '技工被挖角',
    description: '隔壁店开出更高的日薪，你店里最熟手的技师来问能不能跟一跟。',
    weight: 7,
    condition: (c) => c.day >= 6,
    choices: [
      { id: 'raise', label: '给他补一份奖金（花 300，人留下）', effects: { cash: -300 } },
      { id: 'let-go', label: '放他走，自己顶上（损失 2 小时、口碑 -1）', effects: { hours: -2, reputation: -1 } },
    ],
  },
  {
    id: 'safety-check',
    title: '消防检查',
    description: '街道来查消防，说电线要从明线改成套管，整改单当场开了。',
    weight: 6,
    condition: (c) => c.day >= 8,
    choices: [
      { id: 'fix-now', label: '当天找人整改（花 450，不影响做生意）', effects: { cash: -450 } },
      { id: 'delay', label: '拖着，先接单（口碑 -2、少 1 位顾客）', effects: { reputation: -2, customers: -1 } },
    ],
  },
]
