import { describe, expect, it } from 'vitest'
import { CASES, COOLERS, CPUS, GPUS, MEMS, MOTHERBOARDS, SSDS } from '../../src/data/parts'
import { checkCoolerClearance, checkGpuClearance, checkPciePower, checkPsuWatts } from '../../src/sim/compatibility'
import { checkCoolerTdp, checkFormFactor, checkM2, checkMemory, checkPcieVersion } from '../../src/sim/rules'
import { estimatePerf } from '../../src/sim/perf'
import { evaluateQuote, suggestQuote } from '../../src/sim/quote'
import { evaluateAcceptance } from '../../src/sim/acceptance'
import { settleDay } from '../../src/sim/economy'

const cpu = (id: string) => CPUS.find((x) => x.id === id)!
const gpu = (id: string) => GPUS.find((x) => x.id === id)!
const mb = (id: string) => MOTHERBOARDS.find((x) => x.id === id)!
const mem = (id: string) => MEMS.find((x) => x.id === id)!
const cs = (id: string) => CASES.find((x) => x.id === id)!
const cooler = (id: string) => COOLERS.find((x) => x.id === id)!

describe('内存 / M.2 / PCIe / 板型 / 散热能力', () => {
  it('DDR4 内存插 DDR5 主板 → 阻止', () => {
    const ddr4 = { ...mem('mem-16g-6000'), ddrGen: 'DDR4' as const }
    expect(checkMemory(ddr4, mb('mb-b650m'))[0].code).toBe('MEM_DDR_MISMATCH')
  })

  it('内存频率高于主板上限 → 只警告', () => {
    const issues = checkMemory(mem('mem-32g-7200'), mb('mb-b650m'))
    expect(issues[0].code).toBe('MEM_OVERCLOCK_LIMIT')
    expect(issues[0].severity).toBe('warn')
  })

  it('M.2 需求超过插槽数 → 阻止', () => {
    const issues = checkM2(3, mb('mb-b650i'))
    expect(issues[0].code).toBe('M2_SLOTS_INSUFFICIENT')
  })

  it('PCIe 版本落后 → 警告不阻挡', () => {
    const issues = checkPcieVersion(gpu('gpu-rtx5090'), mb('mb-b650m'))
    expect(issues[0].severity).toBe('warn')
    expect(checkPcieVersion(gpu('gpu-rtx4060'), mb('mb-x670e'))).toEqual([])
  })

  it('ATX 主板进 ITX 机箱 → 阻止', () => {
    expect(checkFormFactor(mb('mb-x670e'), cs('case-itx-280'))[0].code).toBe('FORM_FACTOR_MISMATCH')
  })

  it('散热能力不足 → 阻止；余量不足 → 警告', () => {
    const weak = { ...cooler('cooler-single-155'), tdpCapacityW: 100 }
    expect(checkCoolerTdp(weak, cpu('cpu-r9-9950x'))[0].code).toBe('COOLER_TDP_INSUFFICIENT')
    const tight = { ...cooler('cooler-aio-240'), tdpCapacityW: 175 }
    expect(checkCoolerTdp(tight, cpu('cpu-r9-9950x'))[0].severity).toBe('warn')
  })
})

describe('性能估算', () => {
  it('5090 帧数高于 4060，1440p 低于 1080p', () => {
    const hi = estimatePerf(cpu('cpu-r7-9800x3d'), gpu('gpu-rtx5090'), mem('mem-32g-7200'))
    const lo = estimatePerf(cpu('cpu-r7-9800x3d'), gpu('gpu-rtx4060'), mem('mem-32g-7200'))
    expect(hi.fps1080).toBeGreaterThan(lo.fps1080)
    expect(hi.fps1440).toBeLessThan(hi.fps1080)
  })

  it('弱 CPU + 强显卡 → 瓶颈在 CPU', () => {
    const perf = estimatePerf(cpu('cpu-r5-7600'), gpu('gpu-rtx5090'))
    expect(perf.bottleneck).toBe('cpu')
  })

  it('生产力分会随 CPU 提升', () => {
    const a = estimatePerf(cpu('cpu-r5-7600'), gpu('gpu-rtx4070s'))
    const b = estimatePerf(cpu('cpu-r9-9950x'), gpu('gpu-rtx4070s'))
    expect(b.productivity).toBeGreaterThan(a.productivity)
  })
})

describe('报价与利润', () => {
  it('建议报价高于成本，min < recommended < max', () => {
    const q = suggestQuote({ partsCost: 5000, reputation: 60 })
    expect(q.recommended).toBeGreaterThan(5000)
    expect(q.min).toBeLessThan(q.recommended)
    expect(q.max).toBeGreaterThan(q.recommended)
  })

  it('急单报价更高', () => {
    const normal = suggestQuote({ partsCost: 5000 })
    const urgent = suggestQuote({ partsCost: 5000, urgency: true })
    expect(urgent.recommended).toBeGreaterThan(normal.recommended)
  })

  it('毛利过低/过高判定', () => {
    expect(evaluateQuote(5200, 5000).verdict).toBe('low')
    expect(evaluateQuote(8000, 5000).verdict).toBe('high')
    expect(evaluateQuote(6200, 5000).verdict).toBe('fair')
  })
})

describe('验收判定', () => {
  const criteria = [
    { id: 'fps', label: '1080p 帧数', kind: 'fps1080' as const, target: 100 },
    { id: 'budget', label: '预算', kind: 'budget' as const, target: 8000 },
    { id: 'ssd', label: '容量', kind: 'storageGb' as const, target: 1000 },
  ]

  it('全部达标 → passed', () => {
    const r = evaluateAcceptance(criteria, { fps1080: 130, fps1440: 90, quote: 7600, budget: 8000, storageGb: 1000, formFactor: 'MATX' })
    expect(r.passed).toBe(true)
    expect(r.score).toBe(100)
  })

  it('帧数不达标 → 给出差额', () => {
    const r = evaluateAcceptance(criteria, { fps1080: 92, fps1440: 66, quote: 7600, budget: 8000, storageGb: 1000, formFactor: 'MATX' })
    expect(r.passed).toBe(false)
    expect(r.results[0].reason).toContain('差 8 帧')
  })

  it('超预算 → 不通过', () => {
    const r = evaluateAcceptance(criteria, { fps1080: 130, fps1440: 90, quote: 9000, budget: 8000, storageGb: 1000, formFactor: 'MATX' })
    expect(r.results[1].passed).toBe(false)
  })
})

describe('日结算', () => {
  it('盈利加口碑，亏损扣口碑', () => {
    const win = settleDay({ income: 9000, partsCost: 5000, rent: 800, utilities: 200, reputation: 50 })
    expect(win.net).toBe(3000)
    expect(win.reputationDelta).toBe(2)
    const loss = settleDay({ income: 3000, partsCost: 5000, rent: 800, utilities: 200, reputation: 50 })
    expect(loss.net).toBeLessThan(0)
    expect(loss.reputationDelta).toBe(-3)
  })

  it('晚交单额外扣口碑', () => {
    const r = settleDay({ income: 9000, partsCost: 5000, rent: 800, utilities: 200, reputation: 50, lateOrders: 2 })
    expect(r.reputationDelta).toBe(0)
  })
})
