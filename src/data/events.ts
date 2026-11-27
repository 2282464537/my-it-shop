export interface EventEffects {
  stock?: number
  cash?: number
  reputation?: number
  priceModifier?: number
  customers?: number
  hours?: number
  tipBonus?: number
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

/** 12 个随机事件（每天抽 1–2 个；玩家选择影响当天经营） */
export const SHOP_EVENTS: ShopEvent[] = [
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
      { id: 'buy', label: '收下（现金−450，库存+1，可翻新转卖）', effects: { cash: -450, stock: 1 } },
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
]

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