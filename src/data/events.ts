import { NEGATIVE_EVENTS, RIVAL_EVENTS } from './story'

export interface EventEffects {
  stock?: number
  /** 事件直接收进来的二手机器（写回收货架，不走现金采购） */
  usedListing?: string
  cash?: number
  reputation?: number
  priceModifier?: number
  customers?: number
  hours?: number
  tipBonus?: number
  /** 接单即生成一张「当天取」的急单委托（订单由日循环按当天生成） */
  urgentCommission?: boolean
}

export interface EventChoice {
  id: string
  label: string
  effects: EventEffects
}

export interface EventContext {
  day: number
  reputation: number
  level: number
  cash: number
}

export interface ShopEvent {
  id: string
  title: string
  description: string
  /** 抽取权重，越大越常见 */
  weight: number
  condition?: (ctx: EventContext) => boolean
  choices: EventChoice[]
}

/** 27 个随机事件（22 基础 + 2 负面 + 3 对手主动；每天抽 1–2 个，每个都有取舍） */
const CORE_EVENTS: ShopEvent[] = [
  {
    id: 'rush-hour', title: '早高峰', description: '开门前就有人在门口等，今天上午客流明显更旺。',
    weight: 14,
    choices: [
      { id: 'open-early', label: '提前开门（顾客+1、口碑+1，但自己少休息 1 小时）', effects: { customers: 1, reputation: 1, hours: -1 } },
      { id: 'normal', label: '按正常时间开门', effects: {} },
    ],
  },
  {
    id: 'student-group', title: '学生团', description: '四个学生一起来装机，预算都不高，但能一次成交四单。',
    weight: 10,
    choices: [
      { id: 'bundle', label: '打包报价，薄利多销（价格 -6%，多 2 位顾客）', effects: { priceModifier: -0.06, customers: 2 } },
      { id: 'normal', label: '按标准价报（多 1 位顾客）', effects: { customers: 1 } },
    ],
  },
  {
    id: 'influencer', title: '网红探店', description: '本地小网红进店拍视频，服务好就是免费广告。',
    weight: 6,
    condition: (c) => c.reputation >= 60,
    choices: [
      { id: 'free-thermal', label: '送一次清灰保养（口碑 +4）', effects: { reputation: 4, cash: -80 } },
      { id: 'discount', label: '给个八折（口碑 +2，价格 -3%）', effects: { reputation: 2, priceModifier: -0.03 } },
    ],
  },
  {
    id: 'blackout', title: '暴雨停电', description: '下午雷雨导致片区跳闸，工作台停摆两小时。',
    weight: 4,
    choices: [
      { id: 'buy-ups', label: '临时租 UPS（花 200，少损失 1 小时）', effects: { cash: -200, hours: -1 } },
      { id: 'wait', label: '等来电（损失 2 小时，省下 200）', effects: { hours: -2 } },
    ],
  },
  {
    id: 'parts-price-up', title: '配件涨价', description: '上游渠道涨价，今天拿货都要贵一点。',
    weight: 10,
    choices: [
      { id: 'stock-up', label: '按涨价进货（花 200 囤货，价格+8%、多接 1 单）', effects: { priceModifier: 0.08, customers: 1, stock: 1, cash: -200 } },
      { id: 'delay', label: '少进一点，先卖库存（无影响）', effects: {} },
    ],
  },
  {
    id: 'rival-promo', title: '同行促销', description: '隔壁店挂出“装机立减 300”，顾客开始拿价格压你。',
    weight: 12,
    choices: [
      { id: 'match', label: '跟价（价格 -8%，口碑 +1）', effects: { priceModifier: -0.08, reputation: 1 } },
      { id: 'hold', label: '不跟价，靠服务留客（口碑 +2，可能少 1 位顾客）', effects: { reputation: 2, customers: -1 } },
    ],
  },
  {
    id: 'urgent-repair', title: '急修单', description: '外卖小哥的笔记本进水了，下午就要用，愿意加钱。',
    weight: 12,
    choices: [
      { id: 'take', label: '接急修（小费+80、顾客+1，但占掉 1 小时工作台）', effects: { tipBonus: 80, customers: 1, hours: -1 } },
      { id: 'skip', label: '不接，先保正常订单', effects: {} },
    ],
  },
  {
    id: 'urgent-phone', title: '手机急单', description: '一位顾客的手机突然黑屏，今天必须修好取走，愿意多付 40%。',
    weight: 9,
    condition: (c) => c.day >= 2,
    choices: [
      { id: 'take', label: '接下急单（今天取，报酬 +40%，但要占掉 1 小时）', effects: { hours: -1, urgentCommission: true } },
      { id: 'decline', label: '婉拒（口碑 -1，不占今天的工位）', effects: { reputation: -1 } },
    ],
  },
  {
    id: 'bad-review', title: '差评退货', description: '昨天的客人说机器有异响，要求退货或返修。',
    weight: 6,
    condition: (c) => c.reputation < 40,
    choices: [
      { id: 'refund', label: '全额退货（亏 300，口碑 +3）', effects: { cash: -300, reputation: 3 } },
      { id: 'repair', label: '免费返修（亏 80，口碑 +1）', effects: { cash: -80, reputation: 1 } },
    ],
  },
  {
    id: 'used-deal', title: '二手捡漏', description: '二手市场有人出一张成色不错的显卡，价格明显低于行情。',
    weight: 8,
    choices: [
      { id: 'buy', label: '收下这台 3060（现金−450，进回收货架，可翻新转卖）', effects: { cash: -450, usedListing: 'used-gpu-3060' } },
      { id: 'pass', label: '不碰，怕有暗病', effects: {} },
    ],
  },
  {
    id: 'platform-event', title: '平台活动', description: '本地生活平台做“电脑维修周”，会给店家导流。',
    weight: 8,
    condition: (c) => c.reputation >= 50,
    choices: [
      { id: 'join', label: '报名参加（多 1 位顾客，价格 -2%）', effects: { customers: 1, priceModifier: -0.02 } },
      { id: 'skip', label: '不参加，保持价格', effects: {} },
    ],
  },
  {
    id: 'staff-leave', title: '员工请假', description: '店员临时请假，今天少一个人手。',
    weight: 7,
    condition: (c) => c.level >= 2,
    choices: [
      { id: 'overtime', label: '自己顶上（省 150，损失 1 小时）', effects: { hours: -1 } },
      { id: 'hire-temp', label: '临时找人（花 150）', effects: { cash: -150 } },
    ],
  },
  {
    id: 'equipment-fail', title: '设备故障', description: '热风枪突然罢工，维修单要延期。',
    weight: 5,
    choices: [
      { id: 'fix-now', label: '立刻修（花 180，不损失时间）', effects: { cash: -180 } },
      { id: 'borrow', label: '先借隔壁的（省 180，口碑−1，损失 1 小时）', effects: { reputation: -1, hours: -1 } },
    ],
  },
  {
    id: 'slow-season', title: '淡季', description: '这周学生都放假回家了，街上人明显少了。',
    weight: 9,
    choices: [
      { id: 'ads', label: '花钱做社区广告（花 260，顾客不减）', effects: { cash: -260 } },
      { id: 'rest', label: '接受淡季，少接单（顾客 -1，省下广告费）', effects: { customers: -1 } },
    ],
  },
  {
    id: 'big-client-haggle', title: '大客户压价', description: '一家小公司想一次配 3 台办公机，但把价格压得很死。',
    weight: 8,
    condition: (c) => c.reputation >= 45,
    choices: [
      { id: 'accept', label: '接下大单（价格 -10%，多 2 位顾客）', effects: { priceModifier: -0.1, customers: 2 } },
      { id: 'counter', label: '只让 3%（多 1 位顾客，口碑 +1）', effects: { priceModifier: -0.03, customers: 1, reputation: 1 } },
    ],
  },
  {
    id: 'staff-raise', title: '员工涨薪', description: '店里的小工说别家给得多，想涨点工资。',
    weight: 7,
    condition: (c) => c.level >= 2,
    choices: [
      { id: 'raise', label: '给他涨（花 220，口碑 +2，干活更稳）', effects: { cash: -220, reputation: 2 } },
      { id: 'refuse', label: '先不涨（省钱，口碑 -1）', effects: { reputation: -1 } },
    ],
  },
  {
    id: 'rival-opens', title: '隔壁开店抢客', description: '街口新开了一家装机店，挂出开业八折。',
    weight: 9,
    choices: [
      { id: 'fight', label: '跟进打折（价格 -7%，顾客不减）', effects: { priceModifier: -0.07 } },
      { id: 'focus', label: '不打价格战，做服务（顾客 -1，口碑 +2）', effects: { customers: -1, reputation: 2 } },
    ],
  },
  {
    id: 'platform-audit', title: '平台抽检', description: '平台抽检售后返修率，这次抽查到你这儿了。',
    weight: 7,
    choices: [
      { id: 'prep', label: '提前自检所有机器（花 180，不扣分）', effects: { cash: -180 } },
      { id: 'gamble', label: '赌一把不处理（省 180，口碑 -2）', effects: { reputation: -2 } },
    ],
  },
  {
    id: 'parts-shortage', title: '配件断货', description: '上游渠道说这批显卡要等一周，今天拿货紧张。',
    weight: 8,
    choices: [
      { id: 'pay-premium', label: '加价从别处调货（花 240，库存 +2）', effects: { cash: -240, stock: 2 } },
      { id: 'wait', label: '等一周（少接 1 单，省下加价）', effects: { customers: -1 } },
    ],
  },
  {
    id: 'returning-client', title: '老客户回头', description: '上个月装机的老客户又来了，还介绍了个高预算的朋友。',
    weight: 7,
    condition: (c) => c.reputation >= 50,
    choices: [
      { id: 'gift', label: '送一次上门维护（花 120，口碑 +2、多 1 位顾客）', effects: { cash: -120, reputation: 2, customers: 1 } },
      { id: 'normal-price', label: '按标准价接（多 1 位顾客）', effects: { customers: 1 } },
    ],
  },
  {
    id: 'city-contest', title: '同城装机比赛', description: '本地商圈办装机比赛，赢了有奖金和曝光。',
    weight: 6,
    choices: [
      { id: 'enter', label: '报名参赛（花 150，口碑 +3）', effects: { cash: -150, reputation: 3 } },
      { id: 'skip', label: '不参加，专心做生意（顾客 +1）', effects: { customers: 1 } },
    ],
  },
  {
    id: 'bad-review-wave', title: '差评潮', description: '连续几天口碑走低，平台上出现了一串差评。',
    weight: 3,
    condition: (c) => c.reputation < 42,
    choices: [
      { id: 'apologize', label: '逐条回复并补偿（花 300，口碑 +3）', effects: { cash: -300, reputation: 3 } },
      { id: 'ignore', label: '先不管，靠新单冲淡（顾客 -1）', effects: { customers: -1 } },
    ],
  },
  {
    id: 'power-bill', title: '电费超支', description: '这个月空调和烤机测试开太猛，电费单超出预算。',
    weight: 8,
    condition: (c) => c.day >= 6,
    choices: [
      { id: 'pay-bill', label: '老实交电费（花 200）', effects: { cash: -200 } },
      { id: 'cut-hours', label: '缩短营业时段省电（损失 1 小时）', effects: { hours: -1 } },
    ],
  },
]


/** 事件池 = 基础事件 + 负面事件（数据在 data/story.ts） */
export const SHOP_EVENTS: ShopEvent[] = [...CORE_EVENTS, ...NEGATIVE_EVENTS, ...RIVAL_EVENTS]


/** 事件池统计：给平衡测试用的体检表（权重占比、可选事件数） */
export interface EventPoolStats {
  eligible: number
  totalWeight: number
  rivalShare: number
  negativeShare: number
}

export function eventPoolStats(ctx: EventContext): EventPoolStats {
  const eligible = SHOP_EVENTS.filter((e) => !e.condition || e.condition(ctx))
  const totalWeight = eligible.reduce((sum, e) => sum + e.weight, 0)
  const rivalIds = new Set(RIVAL_EVENTS.map((e) => e.id))
  const negativeIds = new Set(NEGATIVE_EVENTS.map((e) => e.id))
  const weightOf = (ids: Set<string>) => eligible.filter((e) => ids.has(e.id)).reduce((sum, e) => sum + e.weight, 0)
  return {
    eligible: eligible.length,
    totalWeight,
    rivalShare: totalWeight > 0 ? weightOf(rivalIds) / totalWeight : 0,
    negativeShare: totalWeight > 0 ? weightOf(negativeIds) / totalWeight : 0,
  }
}
/** 线性同余，保证同一 seed 抽到相同事件（可测） */
function rng(seed: number) {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

/** 每天抽 1–2 个事件，按权重与条件过滤 */
export function rollEvents(ctx: EventContext, seed: number, recentIds: string[] = []): ShopEvent[] {
  const rnd = rng(seed)
  const eligible = SHOP_EVENTS.filter((e) => !e.condition || e.condition(ctx))
  // 避免连续两天重复：优先排除昨天出现过的事件，池子不够再放开
  const filtered = eligible.filter((e) => !recentIds.includes(e.id))
  const pool = filtered.length >= 2 ? filtered : eligible
  const pickOne = () => {
    const total = pool.reduce((s, e) => s + e.weight, 0)
    let roll = rnd() * total
    for (const e of pool) {
      roll -= e.weight
      if (roll <= 0) return e
    }
    return pool[pool.length - 1]
  }
  const first = pickOne()
  const second = rnd() < 0.45 ? pickOne() : null
  return second && second.id !== first.id ? [first, second] : [first]
}