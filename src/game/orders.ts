import type { CpuPart, GpuPart, MemPart, PsuPart, CasePart, CoolerPart, MbPart, SsdPart } from '../data/types'
import type { AcceptanceCriterion } from '../sim/acceptance'
import { PHONE_MODELS, REPAIR_FAULTS, type RepairOrderInfo, type ScreenGrade } from './phoneRepair'
import { dayProfile, isKindUnlocked } from './difficulty'
import { isTeachingDay } from './fixedCosts'
import { rivalPressure } from './story'
import { planPcOrder } from './pcOrder'

export type OrderKind = 'office' | 'gaming' | 'stream' | 'workstation' | 'repair'
export type CustomerType = 'student' | 'regular' | 'urgent' | 'weird' | 'enterprise'

export interface Customer {
  id: string
  name: string
  type: CustomerType
  /** 0-100，影响耐心与议价 */
  patience: number
}

export interface Order {
  id: string
  day: number
  customer: Customer
  kind: OrderKind
  budget: number
  deadlineDays: number
  urgent: boolean
  requirements: string[]
  criteria: AcceptanceCriterion[]
  /** 推荐配置（用于验收参考，不是唯一解） */
  suggested: { cpuScore: number; gpuScore: number; storageGb: number }
  /** 手机维修单的附加信息 */
  repair?: RepairOrderInfo
  /** 接单后写入的报价 */
  quotedPrice?: number
}

const CUSTOMERS: Array<Omit<Customer, 'id'>> = [
  { name: '小林同学', type: 'student', patience: 60 },
  { name: '王姐', type: 'regular', patience: 85 },
  { name: '外卖小哥阿杰', type: 'urgent', patience: 35 },
  { name: '张总', type: 'enterprise', patience: 70 },
  { name: '隔壁网吧老板', type: 'weird', patience: 45 },
  { name: '退休李老师', type: 'regular', patience: 90 },
]

export interface OrderGenOptions {
  day: number
  /** 0-100，口碑越高订单预算越高 */
  reputation: number
  /** 随机种子，便于测试 */
  seed?: number
  /** 累计利润，用于解锁工作站单；缺省按 0 处理 */
  totalProfit?: number
  /** 员工带来的额外客源（前台招客 / 技师并行），缺省 0，不影响 sim10 的 A 基准 */
  extraOrders?: number
}

/** 教学期（第 1–2 天）：整机单若无可行方案，自动换成同一位顾客的换屏单，避免无单可做。 */
export const TEACHING_PERIOD_DAYS = 2

function repairFallback(order: Order, grade: ScreenGrade, fault: string): Order {
  const budget = Math.max(order.budget, 2200)
  return {
    ...order,
    kind: 'repair',
    budget,
    requirements: [fault + '，当天能取', '只换屏，不换整机', '预算有限，别劝我换新机'],
    criteria: [{ id: 'budget', label: '维修报价', kind: 'budget', target: budget }],
    suggested: { cpuScore: 0, gpuScore: 0, storageGb: 0 },
    repair: { phoneId: PHONE_MODELS[0].id, grade, fault },
  }
}

function ensureTeachingFeasible(order: Order, day: number, grade: ScreenGrade, fault: string): Order {
  if (day > TEACHING_PERIOD_DAYS || order.kind === 'repair') return order
  return planPcOrder(order).viable ? order : repairFallback(order, grade, fault)
}

/** 线性同余随机，保证同一 seed 产出稳定（可测） */
function rng(seed: number) {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

/** 生成当日订单（纯函数，不依赖 UI） */
export const MAX_ORDERS_PER_DAY = 5

/** 不含员工额外客源的基础订单数（已按 5 上限钳制） */
export function baseOrderCount(day: number, reputation: number): number {
  const profile = dayProfile(day)
  return Math.max(1, Math.min(MAX_ORDERS_PER_DAY, 2 + Math.floor(reputation / 40) + (day > 3 ? 1 : 0) + profile.extraOrders))
}

/** 额外客源是否被 5 单上限吃掉（只用于提示，不改数值） */
export function extraOrdersWasted(base: number, extra: number): boolean {
  return extra > 0 && base >= MAX_ORDERS_PER_DAY
}

export function generateOrders({ day, reputation, seed = day * 7919 + 17, totalProfit = 0, extraOrders = 0 }: OrderGenOptions): Order[] {
  const rnd = rng(seed)
  const profile = dayProfile(day)
  const count = Math.max(1, Math.min(MAX_ORDERS_PER_DAY, baseOrderCount(day, reputation) + Math.max(0, Math.trunc(extraOrders ?? 0))))
  // 口碑越高、天数越晚，预算越高；难度曲线再乘一层
  // 对手压价：第 6 天起小幅压预算（下限 0.92，不叠加惩罚）
  const repFactor = (0.9 + reputation / 500) * profile.budgetScale * rivalPressure(day).budgetScale
  const unlocked = { reputation, totalProfit }

  const orders: Order[] = []
  /** 当天不重复出现同一位顾客，避免队列里两个同名的人 */
  const usedCustomers = new Set<number>()
  for (let i = 0; i < count; i++) {
    let cIndex = Math.floor(rnd() * CUSTOMERS.length)
    if (usedCustomers.size < CUSTOMERS.length) {
      while (usedCustomers.has(cIndex)) cIndex = (cIndex + 1) % CUSTOMERS.length
      usedCustomers.add(cIndex)
    }
    const c = CUSTOMERS[cIndex]
    let kindRoll = rnd()
    let kind: OrderKind = kindRoll < 0.35 ? 'gaming' : kindRoll < 0.55 ? 'office' : kindRoll < 0.7 ? 'stream' : kindRoll < 0.85 ? 'workstation' : 'repair'
    // 未解锁的高预算单降级为普通整机单（不会凭空出现工作站/直播单）
    for (let guard = 0; guard < 3 && !isKindUnlocked(kind, unlocked); guard++) {
      kindRoll = rnd()
      kind = kindRoll < 0.5 ? 'office' : kindRoll < 0.85 ? 'gaming' : 'repair'
    }
    const repairGrade: ScreenGrade = rnd() < 0.55 ? 'third' : rnd() < 0.75 ? 'pulled' : 'genuine'
    const repairFault = REPAIR_FAULTS[Math.floor(rnd() * REPAIR_FAULTS.length)]
    const repairCost = PHONE_MODELS[0].screenPrices[repairGrade]
    const baseBudget =
      kind === 'office' ? 4500 : kind === 'gaming' ? 8000 : kind === 'stream' ? 11000 : kind === 'workstation' ? 16000 : Math.round((repairCost * 1.55 + 120) / 10) * 10
    // 教学日：预算上浮，保证第一天的单都能赚钱（不出负利润单）
    const jitter = isTeachingDay(day) ? 1.12 + rnd() * 0.08 : 0.9 + rnd() * 0.25
    const budget = Math.round((baseBudget * repFactor * jitter) / 10) * 10
    const urgent = c.type === 'urgent' || rnd() < profile.urgentChance
    const deadlineDays = urgent ? 1 : 2 + Math.floor(rnd() * 3)
    const baseFps = kind === 'gaming' ? 100 : kind === 'stream' ? 80 : kind === 'workstation' ? 60 : 0
    // 前期验收目标低（教学），第 6 天起恢复到 100%
    const fps = baseFps ? Math.round((baseFps * profile.targetScale) / 5) * 5 : 0

    const criteria: AcceptanceCriterion[] = []
    if (kind !== 'repair') {
      if (fps > 0) criteria.push({ id: 'fps1080', label: '1080p 游戏帧数', kind: 'fps1080', target: fps })
      criteria.push({ id: 'budget', label: '整机预算', kind: 'budget', target: budget })
      criteria.push({ id: 'storage', label: '固态容量', kind: 'storageGb', target: kind === 'workstation' ? 2000 : 1000 })
    } else {
      criteria.push({ id: 'budget', label: '维修报价', kind: 'budget', target: budget })
    }

    const requirements =
      kind === 'office' ? ['办公稳定，能开十几个网页', '安静，风扇别太吵', '预算别超太多']
        : kind === 'gaming' ? ['1080p 高帧率', '能开直播软件', '以后能升级显卡']
          : kind === 'stream' ? ['直播 + 游戏同开', '灯光好看一点', '声音别太吵']
            : kind === 'workstation' ? ['渲染与大文件读写要快', '32GB 起步', '长期稳定']
              : [repairFault + '，当天能取', '只换屏，不换整机', '预算有限，别劝我换新机']

    const baseOrder: Order = {
      id: 'ord-' + day + '-' + i,
      day,
      customer: { ...c, id: 'cus-' + c.type + '-' + i },
      kind,
      budget,
      deadlineDays,
      urgent,
      requirements,
      criteria,
      suggested: {
        cpuScore: kind === 'workstation' ? 85 : kind === 'gaming' ? 75 : 60,
        gpuScore: kind === 'gaming' ? 80 : kind === 'stream' ? 70 : 40,
        storageGb: kind === 'workstation' ? 2000 : 1000,
      },
      ...(kind === 'repair'
        ? { repair: { phoneId: PHONE_MODELS[0].id, grade: repairGrade, fault: repairFault } }
        : {}),
    }
    orders.push(ensureTeachingFeasible(baseOrder, day, repairGrade, repairFault))
  }
  return orders
}
