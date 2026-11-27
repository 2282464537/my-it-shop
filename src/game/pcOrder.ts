import { CPUS, GPUS, MEMS, MOTHERBOARDS, SSDS } from '../data/parts'
import type { CpuPart, GpuPart, MemPart, MbPart, SsdPart } from '../data/types'
import { estimatePerf, type PerfEstimate } from '../sim/perf'
import { evaluateAcceptance, type AcceptanceReport } from '../sim/acceptance'
import { pcQuoteFor, type PcQuoteResult } from './pricing'
import type { Order } from './orders'

export interface PcBuild {
  cpu: CpuPart
  gpu: GpuPart
  mb: MbPart
  mem: MemPart
  ssd: SsdPart
  cost: number
  perf: PerfEstimate
}

export interface PcPlan {
  build: PcBuild | null
  pricing: PcQuoteResult
  report: AcceptanceReport
  /** 报价可接受且所有验收项达标，才建议接单 */
  viable: boolean
  reason: string
}

function targetFps(order: Order): number {
  const c = order.criteria.find((x) => x.kind === 'fps1080')
  return c ? Number(c.target) : 0
}

function targetStorage(order: Order): number {
  const c = order.criteria.find((x) => x.kind === 'storageGb')
  return c ? Number(c.target) : 0
}

/**
 * 在预算内挑“最划算”的一套：优先满足帧数目标并留足利润，其次取帧数最高的。
 * 纯函数、确定性；报价页与交付验收共用，避免固定演示配置导致必翻车。
 */
export function pickBuild(budget: number, fpsTarget: number, storageTarget: number, minProfit = 300): PcBuild | null {
  let best: PcBuild | null = null
  let bestScore = -Infinity
  for (const cpu of CPUS) {
    for (const mb of MOTHERBOARDS) {
      if (mb.socket !== cpu.socket) continue
      for (const mem of MEMS) {
        if (mem.ddrGen !== mb.ddrGen) continue
        for (const ssd of SSDS) {
          if (ssd.capacityGb < storageTarget) continue
          for (const gpu of GPUS) {
            const cost = cpu.price + gpu.price + mb.price + mem.price + ssd.price
            if (cost > budget) continue
            const quote = Math.min(Math.round((cost * 1.18) / 10) * 10, budget)
            if (quote - cost < minProfit) continue
            const perf = estimatePerf(cpu, gpu, mem)
            const meets = perf.fps1080 >= fpsTarget
            // 达标优先；同达标按利润（预算-成本）挑，留出更多毛利；不达标取帧数最高，便于提示差多少
            const score = meets ? 1000 + (budget - cost) / 20 : perf.fps1080
            if (score > bestScore) {
              bestScore = score
              best = { cpu, gpu, mb, mem, ssd, cost, perf }
            }
          }
        }
      }
    }
  }
  return best
}

/** 把一张订单折算成可执行配置 + 报价 + 验收结果 */
export function planPcOrder(order: Order): PcPlan {
  const fpsTarget = targetFps(order)
  const storageTarget = targetStorage(order)
  const build = pickBuild(order.budget, fpsTarget, storageTarget)
  if (!build) {
    return {
      build: null,
      pricing: { quote: 0, profit: 0, affordable: false, note: '预算内没有能留出利润的配置。' },
      report: { results: [], passed: false, score: 0 },
      viable: false,
      reason: '这个预算挑不出能赚钱的配置，建议拒单或让客户加预算。',
    }
  }
  const pricing = pcQuoteFor({ budget: order.budget, partsCost: build.cost })
  const quote = order.quotedPrice ?? pricing.quote
  const report = evaluateAcceptance(order.criteria, {
    fps1080: build.perf.fps1080,
    fps1440: build.perf.fps1440,
    quote,
    budget: order.budget,
    storageGb: build.ssd.capacityGb,
    formFactor: build.mb.formFactor,
  })
  const failed = report.results.filter((r) => !r.passed)
  const viable = pricing.affordable && report.passed
  const reason = !pricing.affordable
    ? pricing.note
    : report.passed
      ? '预算内能配出达标机器，可以接单。'
      : '预算内最好只能到 ' + build.perf.fps1080 + ' 帧，' + failed.map((r) => r.label + '差 ' + (Number(r.target) - Number(r.actual))).join('，') + '，硬接会翻车。'
  return { build, pricing, report, viable, reason }
}

export function describeBuild(build: PcBuild): string {
  return [build.cpu.model, build.gpu.model, build.mb.model, build.mem.model, build.ssd.model].join(' + ')
}
