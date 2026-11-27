import { describe, expect, it } from 'vitest'
import { CASES, COOLERS, CPUS, GPUS, MOTHERBOARDS, PSUS } from '../../src/data/parts'
import {
  checkCoolerClearance,
  checkCpuMb,
  checkGpuClearance,
  checkPciePower,
  checkPsuWatts,
  recommendedPsuWatts,
} from '../../src/sim/compatibility'

const cpu = (id: string) => { const p = CPUS.find((x) => x.id === id); if (!p) throw new Error(id); return p }
const gpu = (id: string) => { const p = GPUS.find((x) => x.id === id); if (!p) throw new Error(id); return p }
const psu = (id: string) => { const p = PSUS.find((x) => x.id === id); if (!p) throw new Error(id); return p }
const cs = (id: string) => { const p = CASES.find((x) => x.id === id); if (!p) throw new Error(id); return p }
const cool = (id: string) => { const p = COOLERS.find((x) => x.id === id); if (!p) throw new Error(id); return p }

describe('12VHPWR 供电规则', () => {
  it('没有 12VHPWR 接口也没有转接线 → 阻止', () => {
    const issues = checkPciePower(gpu('gpu-rtx5090'), psu('psu-550-8pin'))
    expect(issues.some((i) => i.code === 'PCIE_CONNECTOR_MISSING' && i.severity === 'block')).toBe(true)
  })

  it('有转接线 → 只警告，不阻止', () => {
    const issues = checkPciePower(gpu('gpu-rtx5090'), psu('psu-750-adapter'))
    expect(issues.length).toBe(1)
    expect(issues[0].code).toBe('PCIE_ADAPTER_REQUIRED')
    expect(issues[0].severity).toBe('warn')
  })

  it('原生 12VHPWR → 通过', () => {
    expect(checkPciePower(gpu('gpu-rtx5090'), psu('psu-1000-12vhpwr'))).toEqual([])
  })

  it('8pin 显卡插只有 1 个 8pin 的电源 → 阻止', () => {
    const thin: typeof PSUS[number] = { ...psu('psu-550-8pin'), connectors: { pcie8pin: 0, '12vhpwr': 0 } }
    const issues = checkPciePower(gpu('gpu-rtx4060'), thin)
    expect(issues.some((i) => i.code === 'PCIE_8PIN_INSUFFICIENT')).toBe(true)
  })
})

describe('散热限高规则', () => {
  it('160mm 双塔装进 155mm 限高 → 阻止并给数值', () => {
    const issues = checkCoolerClearance(cool('cooler-dual-160'), cs('case-compact-300'))
    expect(issues[0].code).toBe('COOLER_TOO_TALL')
    expect(issues[0].severity).toBe('block')
    expect(issues[0].message).toContain('160mm')
    expect(issues[0].message).toContain('155mm')
    expect(issues[0].hint).toBeTruthy()
  })

  it('155mm 单塔装 160mm 限高机箱 → 通过（余量 5mm 仅警告）', () => {
    const issues = checkCoolerClearance(cool('cooler-single-155'), cs('case-mid-330'))
    expect(issues.every((i) => i.severity === 'warn')).toBe(true)
  })

  it('矮散热器 → 无问题', () => {
    const short = { ...cool('cooler-single-155'), heightMm: 120 }
    expect(checkCoolerClearance(short, cs('case-compact-300'))).toEqual([])
  })
})

describe('机箱显卡限长规则', () => {
  it('304mm 显卡塞 300mm 机箱 → 阻止', () => {
    const issues = checkGpuClearance(gpu('gpu-rtx5090'), cs('case-compact-300'))
    expect(issues[0].code).toBe('GPU_TOO_LONG')
    expect(issues[0].severity).toBe('block')
    expect(issues[0].hint).toBeTruthy()
  })

  it('304mm 显卡装 330mm 机箱 → 余量 26mm，通过', () => {
    expect(checkGpuClearance(gpu('gpu-rtx5090'), cs('case-mid-330'))).toEqual([])
  })

  it('恰好卡满（余量 0）→ 允许但警告', () => {
    const tight = { ...cs('case-compact-300'), maxGpuMm: 304 }
    const issues = checkGpuClearance(gpu('gpu-rtx5090'), tight)
    expect(issues[0].code).toBe('GPU_TIGHT')
    expect(issues[0].severity).toBe('warn')
  })
})

describe('CPU / 主板 / 电源功率', () => {
  it('AM5 CPU 插 LGA1700 主板 → 阻止', () => {
    const issues = checkCpuMb(cpu('cpu-r5-7600'), MOTHERBOARDS[1])
    expect(issues[0].code).toBe('SOCKET_MISMATCH')
  })

  it('同接口 → 通过', () => {
    expect(checkCpuMb(cpu('cpu-r7-9800x3d'), MOTHERBOARDS[0])).toEqual([])
  })

  it('5090 推荐电源 ≥ 1000W', () => {
    expect(recommendedPsuWatts(cpu('cpu-r7-9800x3d'), gpu('gpu-rtx5090'))).toBeGreaterThanOrEqual(1000)
  })

  it('550W 带 5090 → 阻止', () => {
    const issues = checkPsuWatts(cpu('cpu-r7-9800x3d'), gpu('gpu-rtx5090'), psu('psu-550-8pin'))
    expect(issues[0].code).toBe('PSU_UNDERPOWER')
  })
})
