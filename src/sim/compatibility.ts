import type { CasePart, CoolerPart, CpuPart, GpuPart, MbPart, PsuPart, RuleIssue } from '../data/types'

/** 估算整机推荐电源功率（W），教学用简单模型：GPU 满载 + CPU 峰值 + 余量 */
export function recommendedPsuWatts(cpu: Pick<CpuPart, 'tdpW'>, gpu: Pick<GpuPart, 'tdpW'>): number {
  const raw = gpu.tdpW * 1.6 + cpu.tdpW * 1.3 + 100
  return Math.ceil(raw / 50) * 50
}

export function checkCpuMb(cpu: CpuPart, mb: MbPart): RuleIssue[] {
  if (cpu.socket !== mb.socket) {
    return [{
      code: 'SOCKET_MISMATCH',
      severity: 'block',
      message: `CPU 是 ${cpu.socket} 接口，主板是 ${mb.socket}，装不上。`,
      hint: '接口（Socket）决定 CPU 能不能插进插槽，AM5 与 LGA1700 不通用。',
    }]
  }
  return []
}

/** 12VHPWR 供电口与电源接口匹配检查（新增专项规则） */
export function checkPciePower(gpu: GpuPart, psu: PsuPart): RuleIssue[] {
  const issues: RuleIssue[] = []
  const needs12vhpwr = gpu.connector.includes('12vhpwr')
  if (needs12vhpwr) {
    if (psu.connectors['12vhpwr'] >= 1) {
      // 原生 12VHPWR，直接通过
    } else if (psu.has12vhpwrAdapter) {
      issues.push({
        code: 'PCIE_ADAPTER_REQUIRED',
        severity: 'warn',
        message: '显卡需要 12VHPWR，这块电源没有原生接口，必须用附带的转接线。',
        hint: '转接线要插满 3-4 个 8pin，插不满或接触不良会烧接口。',
      })
    } else {
      issues.push({
        code: 'PCIE_CONNECTOR_MISSING',
        severity: 'block',
        message: `显卡用 12VHPWR 供电，这块电源只有 8pin，缺接口也没有转接线。`,
        hint: '12VHPWR（12+4pin）是新一代显卡的供电标准，不能拿单根 8pin 硬插。',
      })
    }
  }
  const needs8pin = gpu.connector.filter((c) => c === '8pin').length
  if (needs8pin > psu.connectors.pcie8pin) {
    issues.push({
      code: 'PCIE_8PIN_INSUFFICIENT',
      severity: 'block',
      message: `显卡需要 ${needs8pin} 个 8pin，电源只有 ${psu.connectors.pcie8pin} 个。`,
    })
  }
  return issues
}

export function checkPsuWatts(cpu: CpuPart, gpu: GpuPart, psu: PsuPart): RuleIssue[] {
  const need = recommendedPsuWatts(cpu, gpu)
  if (psu.watts < need * 0.8) {
    return [{
      code: 'PSU_UNDERPOWER',
      severity: 'block',
      message: `推荐 ${need}W，这块电源只有 ${psu.watts}W，带不动。`,
      hint: '电源长期满载会保护性关机，严重时伤硬盘与主板。',
    }]
  }
  if (psu.watts < need) {
    return [{
      code: 'PSU_TIGHT',
      severity: 'warn',
      message: `推荐 ${need}W，这块电源 ${psu.watts}W，余量偏紧。`,
      hint: '建议留 20% 余量，应对瞬时功耗峰值。',
    }]
  }
  return []
}

/** 散热器限高（新增专项规则）：机箱限高比散热器矮就装不进侧板 */
export function checkCoolerClearance(cooler: CoolerPart, chassis: CasePart): RuleIssue[] {
  if (cooler.heightMm > chassis.maxCoolerMm) {
    return [{
      code: 'COOLER_TOO_TALL',
      severity: 'block',
      message: `散热器高 ${cooler.heightMm}mm，机箱限高 ${chassis.maxCoolerMm}mm，侧板盖不上。`,
      hint: '风冷高度要 ≤ 机箱限高，水冷则看冷排位，别只看风扇尺寸。',
    }]
  }
  if (chassis.maxCoolerMm - cooler.heightMm < 10) {
    return [{
      code: 'COOLER_TIGHT',
      severity: 'warn',
      message: `散热器与侧板只剩 ${chassis.maxCoolerMm - cooler.heightMm}mm，走线可能顶到。`,
    }]
  }
  return []
}

/** 机箱显卡限长（新增专项规则） */
export function checkGpuClearance(gpu: GpuPart, chassis: CasePart): RuleIssue[] {
  if (gpu.lengthMm > chassis.maxGpuMm) {
    return [{
      code: 'GPU_TOO_LONG',
      severity: 'block',
      message: `显卡长 ${gpu.lengthMm}mm，机箱限长 ${chassis.maxGpuMm}mm，塞不进去。`,
      hint: '显卡限长要把前面板风扇、硬盘架厚度算进去，标称值通常已扣除。',
    }]
  }
  if (chassis.maxGpuMm - gpu.lengthMm < 20) {
    return [{
      code: 'GPU_TIGHT',
      severity: 'warn',
      message: `显卡与前面板只剩 ${chassis.maxGpuMm - gpu.lengthMm}mm，电源线可能顶住。`,
    }]
  }
  return []
}
