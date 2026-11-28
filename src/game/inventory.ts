/**
 * SKU 级库存 / 交期 / 缺货替代（纯函数，可单测）
 *
 * 规则要点（教学模拟）：
 * - 每个具体型号（SKU）单独计数，不再用"备件库存 N 件"笼统计数
 * - 补货有交期：GPU 3 天、主板/CPU/电源/机箱 2 天、内存/硬盘/散热 1 天
 * - 加急可把交期 -1 天，但要付 12% 加急费
 * - 缺件时先看库存里有没有兼容的同类替代件，再看到货能不能赶上下单交期
 * - 交付成功才扣库存；在途件不算库存占用（不产生每日持有成本）
 */
import { CASES, COOLERS, CPUS, GPUS, MEMS, MOTHERBOARDS, PSUS, SSDS } from '../data/parts'
import type { CasePart, CoolerPart, CpuPart, GpuPart, MbPart, MemPart, Part, PartCategory, PsuPart, SsdPart } from '../data/types'
import { checkCoolerClearance, checkCpuMb, checkGpuClearance, checkPciePower, checkPsuWatts } from '../sim/compatibility'
import type { PcBuild } from './pcOrder'

export type StockMap = Record<string, number>

export interface InboundShipment {
  skuId: string
  units: number
  /** 到达日（含）：day >= arriveDay 时入库 */
  arriveDay: number
  expedited?: boolean
  /** 到货时才付的采购款（账期；旧存档没有该字段按 0 处理） */
  dueAmount?: number
}

export interface MissingPart {
  skuId: string
  name: string
  category: PartCategory
  need: number
  have: number
}

export interface StockCheck {
  ok: boolean
  missing: MissingPart[]
}

export interface SubstituteHint {
  skuId: string
  replacementId: string
  replacementName: string
  priceDelta: number
  category: PartCategory
}

export type StockVerdict = 'ready' | 'delayed' | 'blocked'

export interface PlanStockVerdict {
  verdict: StockVerdict
  check: StockCheck
  /** 补齐缺件要等的最长交期（天） */
  waitDays: number
  /** 等待到货后是否还赶得上订单交期 */
  onTime: boolean
  substitutes: SubstituteHint[]
  note: string
}

/** 采购交期（天）：越贵越大件的品类越慢 */
export const LEAD_TIME_DAYS: Record<PartCategory, number> = {
  gpu: 3,
  cpu: 2,
  mb: 2,
  psu: 2,
  case: 2,
  mem: 1,
  ssd: 1,
  cooler: 1,
}

/** 加急费（按采购价比例） */
export const EXPEDITE_RATE = 0.12
/** 赊账额度：未付款在途 + 本单 ≤ 现金×60% + ¥2000（防止免费杠杆） */
export const CREDIT_CASH_RATE = 0.6
export const CREDIT_BASE = 2000
/** 替代件的评分容差（同品类分数差） */
export const SUBSTITUTE_SCORE_TOLERANCE = 30
/** 替代件价格上限倍数（不能比原型号贵太多，否则客户预算吃不住） */
export const SUBSTITUTE_MAX_PRICE_RATE = 1.35

export const ALL_PARTS: Part[] = [
  ...CPUS, ...GPUS, ...MOTHERBOARDS, ...MEMS, ...SSDS, ...CASES, ...COOLERS, ...PSUS,
]

const PART_MAP: Record<string, Part> = ALL_PARTS.reduce<Record<string, Part>>((acc, p) => {
  acc[p.id] = p
  return acc
}, {})

export function partById(id: string): Part | undefined {
  return PART_MAP[id]
}

export function categoryOf(id: string): PartCategory | undefined {
  return PART_MAP[id]?.category
}

/**
 * 开局库存：刚好够装 1 台入门机的 9 件（约 ¥5.4k 货值，店里本来就有），
 * 中高端件一律空仓 —— 想接高端单就得先花钱采购、等交期。
 */
export const STARTING_STOCK: StockMap = {
  'cpu-r5-7600': 1,
  'gpu-gtx1650': 1,
  'gpu-rx6600': 1,
  'mb-b650m': 1,
  'mem-16g-6000': 1,
  'ssd-1t-pcie4': 1,
  'case-mid-330': 1,
  'cooler-single-155': 1,
  'psu-550-8pin': 1,
}

export function createStartingStock(): StockMap {
  return { ...STARTING_STOCK }
}

export function stockOf(stock: StockMap, skuId: string): number {
  return Math.max(0, Math.floor(stock[skuId] ?? 0))
}

/** 已到货的库存件数（用于每日库存占用成本） */
export function totalUnits(stock: StockMap): number {
  return Object.values(stock).reduce((sum, n) => sum + Math.max(0, Math.floor(n)), 0)
}

/** 在途件数（按 SKU 汇总） */
export function inboundUnitsOf(skuId: string, inbound: InboundShipment[], day = Number.MAX_SAFE_INTEGER): number {
  return inbound
    .filter((s) => s.skuId === skuId && s.arriveDay <= day)
    .reduce((sum, s) => sum + s.units, 0)
}

/** 交期：加急 -1 天，最少 1 天 */
export function leadTimeDays(category: PartCategory, expedited = false): number {
  const base = LEAD_TIME_DAYS[category] ?? 1
  return expedited ? Math.max(1, base - 1) : base
}

export function canExpedite(category: PartCategory): boolean {
  return (LEAD_TIME_DAYS[category] ?? 1) > 1
}

/** 采购单价：标价 + 加急费（四舍五入到元） */
export function purchaseUnitPrice(skuOrPart: string | Part, expedited = false): number {
  const part = typeof skuOrPart === 'string' ? PART_MAP[skuOrPart] : skuOrPart
  if (!part) return 0
  return Math.round(part.price * (expedited ? 1 + EXPEDITE_RATE : 1))
}

/** 追加一笔在途单；同 SKU 同到货日合并 */
export function purchaseCreditLimit(cash: number): number {
  return Math.round(cash * CREDIT_CASH_RATE + CREDIT_BASE)
}

/** 未付款在途额 + 已到货未付的采购欠款 */
export function outstandingPurchase(inbound: InboundShipment[], purchaseArrears = 0): number {
  return Math.max(0, Math.round(purchaseArrears + inbound.reduce((sum, s) => sum + (s.dueAmount ?? 0), 0)))
}

/** 这笔下单还差多少额度（0 表示能下） */
export function purchaseCreditGap(cash: number, outstanding: number, amount: number): number {
  return Math.max(0, Math.round(outstanding + amount - purchaseCreditLimit(cash)))
}

export function addShipment(inbound: InboundShipment[], ship: InboundShipment): InboundShipment[] {
  const out = inbound.map((s) => ({ ...s }))
  const hit = out.find((s) => s.skuId === ship.skuId && s.arriveDay === ship.arriveDay && !!s.expedited === !!ship.expedited)
  if (hit) {
    hit.units += ship.units
    hit.dueAmount = (hit.dueAmount ?? 0) + (ship.dueAmount ?? 0)
  } else out.push({ ...ship })
  return out
}

/** 到货结算：把 arriveDay <= day 的在途件并入库存 */
export function receiveShipments(
  stock: StockMap,
  inbound: InboundShipment[],
  day: number,
): { stock: StockMap; inbound: InboundShipment[]; received: InboundShipment[]; due: number; units: number } {
  const received = inbound.filter((s) => s.arriveDay <= day)
  if (received.length === 0) return { stock, inbound, received: [], due: 0, units: 0 }
  const nextStock = { ...stock }
  for (const s of received) nextStock[s.skuId] = stockOf(nextStock, s.skuId) + s.units
  return {
    stock: nextStock,
    inbound: inbound.filter((s) => s.arriveDay > day),
    received,
    due: received.reduce((sum, s) => sum + (s.dueAmount ?? 0), 0),
    units: received.reduce((sum, s) => sum + s.units, 0),
  }
}

/** 检查一组 SKU 是否都至少有 need 件 */
export function checkStock(skuIds: Array<{ skuId: string; need?: number }>, stock: StockMap): StockCheck {
  const missing: MissingPart[] = []
  for (const row of skuIds) {
    const need = row.need ?? 1
    const have = stockOf(stock, row.skuId)
    if (have < need) {
      const part = partById(row.skuId)
      missing.push({
        skuId: row.skuId,
        name: part ? part.brand + ' ' + part.model : row.skuId,
        category: part?.category ?? 'gpu',
        need,
        have,
      })
    }
  }
  return { ok: missing.length === 0, missing }
}

/** 整机方案是否备件齐全（一台机每个部件 1 件） */
export function checkBuildStock(build: PcBuild, stock: StockMap): StockCheck {
  return checkStock(buildSkuIds(build).map((skuId) => ({ skuId, need: 1 })), stock)
}

export function buildSkuIds(build: PcBuild): string[] {
  return [build.cpu.id, build.gpu.id, build.mb.id, build.mem.id, build.ssd.id, build.cooler.id, build.psu.id, build.chassis.id]
}

/** 交付时扣减库存；返回扣减后的库存与仍缺的 SKU */
export function consumeBuild(stock: StockMap, build: PcBuild): { stock: StockMap; shortages: string[] } {
  const next = { ...stock }
  const shortages: string[] = []
  for (const skuId of buildSkuIds(build)) {
    const have = stockOf(next, skuId)
    if (have <= 0) {
      shortages.push(skuId)
      continue
    }
    next[skuId] = have - 1
  }
  return { stock: next, shortages }
}

function scoreOf(part: Part): number {
  if (part.category === 'cpu') return (part as CpuPart).score
  if (part.category === 'gpu') return (part as GpuPart).score
  return 0
}

const BLOCK = (issues: { severity: string }[]) => issues.some((i) => i.severity === 'block')

/**
 * 换件后整机是否仍然装得上（复用 sim/compatibility 的规则，避免两套判定）
 */
export function swapCompatible(build: PcBuild, category: PartCategory, candidate: Part): boolean {
  if (candidate.category !== category) return false
  switch (category) {
    case 'cpu': {
      const cpu = candidate as CpuPart
      if (BLOCK(checkCpuMb(cpu, build.mb))) return false
      return build.cooler.tdpCapacityW >= cpu.tdpW
    }
    case 'mb': {
      const mb = candidate as MbPart
      if (BLOCK(checkCpuMb(build.cpu, mb))) return false
      if (mb.ddrGen !== build.mem.ddrGen) return false
      return build.chassis.formFactors.includes(mb.formFactor)
    }
    case 'mem': {
      const mem = candidate as MemPart
      return mem.ddrGen === build.mb.ddrGen
    }
    case 'ssd': {
      const ssd = candidate as SsdPart
      return ssd.pcieVer <= build.mb.pcieVer
    }
    case 'gpu': {
      const gpu = candidate as GpuPart
      if (BLOCK(checkGpuClearance(gpu, build.chassis))) return false
      if (BLOCK(checkPciePower(gpu, build.psu))) return false
      return !BLOCK(checkPsuWatts(build.cpu, gpu, build.psu))
    }
    case 'psu': {
      const psu = candidate as PsuPart
      if (BLOCK(checkPciePower(build.gpu, psu))) return false
      return !BLOCK(checkPsuWatts(build.cpu, build.gpu, psu))
    }
    case 'case': {
      const chassis = candidate as CasePart
      if (!chassis.formFactors.includes(build.mb.formFactor)) return false
      if (BLOCK(checkGpuClearance(build.gpu, chassis))) return false
      return !BLOCK(checkCoolerClearance(build.cooler, chassis))
    }
    case 'cooler': {
      const cooler = candidate as CoolerPart
      if (!cooler.sockets.includes(build.cpu.socket)) return false
      if (BLOCK(checkCoolerClearance(cooler, build.chassis))) return false
      return cooler.tdpCapacityW >= build.cpu.tdpW
    }
    default:
      return false
  }
}

/**
 * 找库存里能直接顶上的同品类替代件：先过兼容性，再看评分/价格接近度。
 * 库存为 0 的一律不算（缺货替代必须"现在就能拿到"）。
 */
export function substituteFor(
  build: PcBuild,
  category: PartCategory,
  stock: StockMap,
  options: { maxPriceRate?: number } = {},
): Part | null {
  const original = pickPart(build, category)
  if (!original) return null
  const maxRate = options.maxPriceRate ?? SUBSTITUTE_MAX_PRICE_RATE
  const candidates = ALL_PARTS.filter((p) => {
    if (p.category !== category || p.id === original.id) return false
    if (stockOf(stock, p.id) <= 0) return false
    if (p.price > original.price * maxRate) return false
    return swapCompatible(build, category, p)
  })
  if (candidates.length === 0) return null
  const priceOf = (p: Part) => p.price
  candidates.sort((a, b) => {
    const scoreGap = Math.abs(scoreOf(a) - scoreOf(original)) - Math.abs(scoreOf(b) - scoreOf(original))
    if (scoreGap !== 0) return scoreGap
    return Math.abs(priceOf(a) - priceOf(original)) - Math.abs(priceOf(b) - priceOf(original))
  })
  return candidates[0] ?? null
}

export function pickPart(build: PcBuild, category: PartCategory): Part | undefined {
  switch (category) {
    case 'cpu': return build.cpu
    case 'mb': return build.mb
    case 'mem': return build.mem
    case 'ssd': return build.ssd
    case 'gpu': return build.gpu
    case 'psu': return build.psu
    case 'case': return build.chassis
    case 'cooler': return build.cooler
    default: return undefined
  }
}

/**
 * 接单前的备件判定：
 * - ready   库存齐 / 有替代件
 * - delayed 要等补货，但赶得上交期
 * - blocked 缺货且补货赶不上交期
 */
export function ratePlanAgainstStock(input: {
  build: PcBuild
  stock: StockMap
  /** 今天（下货同日算第 0 天） */
  day: number
  deadlineDays: number
}): PlanStockVerdict {
  const { build, stock, deadlineDays } = input
  const check = checkBuildStock(build, stock)
  if (check.ok) {
    return { verdict: 'ready', check, waitDays: 0, onTime: true, substitutes: [], note: '备件齐全，可以直接装机。' }
  }

  const substitutes: SubstituteHint[] = []
  for (const m of check.missing) {
    const swap = substituteFor(build, m.category, stock)
    if (swap) {
      substitutes.push({
        skuId: m.skuId,
        replacementId: swap.id,
        replacementName: swap.brand + ' ' + swap.model,
        priceDelta: swap.price - (partById(m.skuId)?.price ?? swap.price),
        category: m.category,
      })
    }
  }
  const allSwappable = substitutes.length === check.missing.length
  const waitDays = Math.max(...check.missing.map((m) => leadTimeDays(m.category)), 0)
  const onTime = waitDays <= deadlineDays

  if (allSwappable) {
    return {
      verdict: 'ready',
      check,
      waitDays,
      onTime,
      substitutes,
      note: '缺 ' + check.missing.length + ' 件，库存里有可替换的同类件。',
    }
  }
  if (onTime) {
    return {
      verdict: 'delayed',
      check,
      waitDays,
      onTime,
      substitutes,
      note: '缺 ' + check.missing.length + ' 件，补货要等 ' + waitDays + ' 天（交期 ' + deadlineDays + ' 天，赶得上）。',
    }
  }
  return {
    verdict: 'blocked',
    check,
    waitDays,
    onTime,
    substitutes,
    note: '缺 ' + check.missing.length + ' 件，补货要等 ' + waitDays + ' 天，超过客户交期 ' + deadlineDays + ' 天，建议拒单或换方案。',
  }
}
