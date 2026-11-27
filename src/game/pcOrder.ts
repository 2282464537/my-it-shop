import { CASES, COOLERS, CPUS, GPUS, MEMS, MOTHERBOARDS, PSUS, SSDS } from '../data/parts'
import type { CasePart, CoolerPart, CpuPart, GpuPart, MemPart, MbPart, PsuPart, SsdPart } from '../data/types'
import { estimatePerf, type PerfEstimate } from '../sim/perf'
import { evaluateAcceptance, type AcceptanceReport } from '../sim/acceptance'
import { pcQuoteFor, type PcQuoteResult } from './pricing'
import type { Order } from './orders'

export type PcOptionStyle = 'value' | 'quiet' | 'upgrade'

export interface PcBuild {
  cpu: CpuPart
  gpu: GpuPart
  mb: MbPart
  mem: MemPart
  ssd: SsdPart
  cooler: CoolerPart
  psu: PsuPart
  chassis: CasePart
  cost: number
  perf: PerfEstimate
  totalTdpW: number
}

/** 一套“都达标但取向不同”的方案 */
export interface PcOption {
  style: PcOptionStyle
  label: string
  summary: string
  build: PcBuild
  pricing: PcQuoteResult
  report: AcceptanceReport
  /** 返修概率 0–1，交付后结算 */
  repairRisk: number
  /** 成功交付时额外口碑 */
  reputationBonus: number
  /** 客户接受该报价的概率 0–1 */
  acceptance: number
  /** 取向标签，用于 UI 徽标 */
  tags: string[]
}

export interface PcPlan {
  options: PcOption[]
  /** 兼容旧接口：性价比方案 */
  best: PcOption | null
  viable: boolean
  reason: string
}

const STYLE_META: Record<PcOptionStyle, { label: string; summary: string; tags: string[] }> = {
  value: { label: '性价比', summary: '成本最低、利润最高，但用料一般，返修率偏高。', tags: ['利润最高', '价格好谈'] },
  quiet: { label: '静音', summary: '散热余量足、低功耗卡，返修率最低，客户体验好。', tags: ['返修最低', '口碑 +1'] },
  upgrade: { label: '升级潜力', summary: '大电源、ATX 大板、全塔机箱，以后好升级。', tags: ['口碑 +2', '易升级'] },
}

const RISK: Record<PcOptionStyle, number> = { value: 0.1, quiet: 0.04, upgrade: 0.06 }
const REP_BONUS: Record<PcOptionStyle, number> = { value: 0, quiet: 1, upgrade: 2 }
const ACCEPTANCE_MOD: Record<PcOptionStyle, number> = { value: 0.02, quiet: 0.05, upgrade: -0.04 }

function targetFps(order: Order): number {
  const c = order.criteria.find((x) => x.kind === 'fps1080')
  return c ? Number(c.target) : 0
}

function targetStorage(order: Order): number {
  const c = order.criteria.find((x) => x.kind === 'storageGb')
  return c ? Number(c.target) : 0
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
const round10 = (n: number) => Math.round(n / 10) * 10

interface Candidate {
  build: PcBuild
  score: number
}

/**
 * 在预算内枚举兼容组合，为三种取向各挑一套。
 * 兼容性：插槽/DDR 匹配、散热器限高、显卡限长、板型、电源瓦数与 12VHPWR。
 */
function collectCandidates(budget: number, fpsTarget: number, storageTarget: number, minProfit: number) {
  const value: Candidate[] = []
  const quiet: Candidate[] = []
  const upgrade: Candidate[] = []

  for (const cpu of CPUS) {
    for (const mb of MOTHERBOARDS) {
      if (mb.socket !== cpu.socket) continue
      for (const mem of MEMS) {
        if (mem.ddrGen !== mb.ddrGen) continue
        for (const ssd of SSDS) {
          if (ssd.capacityGb < storageTarget) continue
          for (const cooler of COOLERS) {
            if (!cooler.sockets.includes(cpu.socket)) continue
            if (cooler.tdpCapacityW < cpu.tdpW) continue
            for (const chassis of CASES) {
              if (!chassis.formFactors.includes(mb.formFactor)) continue
              if (cooler.heightMm > chassis.maxCoolerMm) continue
              for (const gpu of GPUS) {
                if (gpu.lengthMm > chassis.maxGpuMm) continue
                const totalTdpW = cpu.tdpW + gpu.tdpW + mb.tdpW + 40
                for (const psu of PSUS) {
                  if (psu.watts < totalTdpW * 1.25) continue
                  if (gpu.connector.includes('12vhpwr') && psu.connectors['12vhpwr'] < 1 && !psu.has12vhpwrAdapter) continue
                  if (gpu.connector.includes('8pin') && psu.connectors.pcie8pin < 1) continue

                  const cost = cpu.price + gpu.price + mb.price + mem.price + ssd.price + cooler.price + psu.price + chassis.price
                  if (cost > budget) continue
                  const quote = Math.min(round10(cost * 1.18), budget)
                  if (quote - cost < minProfit) continue
                  const perf = estimatePerf(cpu, gpu, mem)
                  if (perf.fps1080 < fpsTarget) continue

                  const build: PcBuild = { cpu, gpu, mb, mem, ssd, cooler, psu, chassis, cost, perf, totalTdpW }
                  const profit = quote - cost
                  const headroom = cooler.tdpCapacityW - cpu.tdpW
                  const upgradeRoom = (psu.watts / (totalTdpW * 1.25)) * 100 + mb.m2Slots * 20 + (chassis.maxGpuMm - gpu.lengthMm) / 4

                  value.push({ build, score: profit })
                  if (headroom >= 80) quiet.push({ build, score: -gpu.tdpW - cost * 0.004 + headroom * 0.05 })
                  if (mb.formFactor === 'ATX' && mb.pcieVer >= 5 && mb.m2Slots >= 4 && psu.watts >= 850 && chassis.maxGpuMm >= 380) {
                    upgrade.push({ build, score: upgradeRoom - cost * 0.004 })
                  }
                }
              }
            }
          }
        }
      }
    }
  }
  const sortTop = (list: Candidate[], n = 6) => list.sort((a, b) => b.score - a.score).slice(0, n)
  return { value: sortTop(value), quiet: sortTop(quiet), upgrade: sortTop(upgrade) }
}

function toOption(style: PcOptionStyle, build: PcBuild, budget: number, order: Order): PcOption {
  const pricing = pcQuoteFor({ budget, partsCost: build.cost })
  const quote = pricing.quote
  const report = evaluateAcceptance(order.criteria, {
    fps1080: build.perf.fps1080,
    fps1440: build.perf.fps1440,
    quote,
    budget,
    storageGb: build.ssd.capacityGb,
    formFactor: build.mb.formFactor,
  })
  const markup = build.cost > 0 ? (quote - build.cost) / build.cost : 1
  const acceptance = clamp(0.95 - markup * 0.7 + ACCEPTANCE_MOD[style], 0.3, 0.95)
  const meanTdp = build.totalTdpW
  const risk = clamp(RISK[style] + (meanTdp > 450 ? 0.02 : 0) - (build.cooler.tdpCapacityW - build.cpu.tdpW > 120 ? 0.01 : 0), 0.01, 0.3)
  return {
    style,
    label: STYLE_META[style].label,
    summary: STYLE_META[style].summary,
    build,
    pricing,
    report,
    repairRisk: Math.round(risk * 100) / 100,
    reputationBonus: REP_BONUS[style],
    acceptance: Math.round(acceptance * 100) / 100,
    tags: STYLE_META[style].tags,
  }
}

const cache = new Map<string, PcOption[]>()

/** 对外主接口：给出 2–3 套都达标、取向不同的方案 */
export function planOptions(order: Order, minProfit = 300): PcOption[] {
  const budget = order.budget
  const fpsTarget = targetFps(order)
  const storageTarget = targetStorage(order)
  const key = [budget, fpsTarget, storageTarget, minProfit, order.kind].join('|')
  const cached = cache.get(key)
  if (cached) return cached

  const groups = collectCandidates(budget, fpsTarget, storageTarget, minProfit)
  const picks: PcOption[] = []
  const usedCosts = new Set<number>()
  const order_: PcOptionStyle[] = ['value', 'quiet', 'upgrade']
  for (const style of order_) {
    const pool = groups[style]
    const chosen = pool.find((c) => !usedCosts.has(c.build.cost)) ?? pool[0]
    if (!chosen) continue
    usedCosts.add(chosen.build.cost)
    picks.push(toOption(style, chosen.build, budget, order))
  }
  if (cache.size > 200) cache.clear()
  cache.set(key, picks)
  return picks
}

/** 兼容旧接口：返回性价比方案 + 是否可接单 */
export function planPcOrder(order: Order, minProfit = 300): PcPlan {
  const options = planOptions(order, minProfit)
  const best = options.find((o) => o.style === 'value') ?? options[0] ?? null
  if (!best) {
    return {
      options: [],
      best: null,
      viable: false,
      reason: '这个预算挑不出能赚钱的配置，建议拒单或让客户加预算。',
    }
  }
  const viable = options.some((o) => o.pricing.affordable && o.report.passed)
  const failed = best.report.results.filter((r) => !r.passed)
  const reason = viable
    ? '预算内有 ' + options.length + ' 套达标方案，按取向挑一套。'
    : '预算内最好只能到 ' + best.build.perf.fps1080 + ' 帧，' + failed.map((r) => r.label + '差 ' + (Number(r.target) - Number(r.actual))).join('，') + '，硬接会翻车。'
  return { options, best, viable, reason }
}

/** 旧签名保留：只取性价比方案（测试与兼容用） */
export function pickBuild(budget: number, fpsTarget: number, storageTarget: number, minProfit = 300): PcBuild | null {
  const order = {
    id: 'probe', day: 1, customer: { id: 'c', name: 'probe', type: 'regular' as const, patience: 50 }, kind: 'gaming' as const,
    budget, deadlineDays: 2, urgent: false, requirements: [], suggested: { cpuScore: 0, gpuScore: 0, storageGb: 0 },
    criteria: [
      ...(fpsTarget ? [{ id: 'fps', label: 'fps', kind: 'fps1080' as const, target: fpsTarget }] : []),
      { id: 'storage', label: 'storage', kind: 'storageGb' as const, target: storageTarget },
      { id: 'budget', label: 'budget', kind: 'budget' as const, target: budget },
    ],
  }
  return planOptions(order, minProfit)[0]?.build ?? null
}

export function describeBuild(build: PcBuild): string {
  return [build.cpu.model, build.gpu.model, build.mb.model, build.mem.model, build.ssd.model, build.cooler.model, build.psu.model, build.chassis.model].join(' + ')
}

/** 方案对比：判断是否存在严格占优（测试与 UI 提示共用） */
export function compareOptions(a: PcOption, b: PcOption): 'a-dominates' | 'b-dominates' | 'tradeoff' {
  const axes: ((x: PcOption) => number)[] = [
    (x) => x.pricing.profit,
    (x) => -x.repairRisk,
    (x) => x.reputationBonus,
    (x) => x.acceptance,
  ]
  const aBetter = axes.map((f) => f(a) - f(b))
  if (aBetter.every((d) => d >= 0) && aBetter.some((d) => d > 0)) return 'a-dominates'
  if (aBetter.every((d) => d <= 0) && aBetter.some((d) => d < 0)) return 'b-dominates'
  return 'tradeoff'
}
