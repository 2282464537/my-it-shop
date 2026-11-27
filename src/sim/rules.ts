import type { CasePart, CoolerPart, CpuPart, GpuPart, MbPart, MemPart, RuleIssue } from '../data/types'

/** 内存代数与主板、频率上限 */
export function checkMemory(mem: MemPart, mb: MbPart): RuleIssue[] {
  const issues: RuleIssue[] = []
  if (mem.ddrGen !== mb.ddrGen) {
    issues.push({
      code: 'MEM_DDR_MISMATCH', severity: 'block',
      message: `内存是 ${mem.ddrGen}，主板只支持 ${mb.ddrGen}，插槽不通用。`,
      hint: 'DDR4 与 DDR5 的缺口位置不同，不能混插。',
    })
  }
  if (mem.mhz > mb.memMaxGhz) {
    issues.push({
      code: 'MEM_OVERCLOCK_LIMIT', severity: 'warn',
      message: `内存标称 ${mem.mhz}MHz，主板支持到 ${mb.memMaxGhz}MHz，只能降频运行。`,
    })
  }
  return issues
}

/** M.2 数量不足 */
export function checkM2(slotsUsed: number, mb: MbPart): RuleIssue[] {
  if (slotsUsed > mb.m2Slots) {
    return [{
      code: 'M2_SLOTS_INSUFFICIENT', severity: 'block',
      message: `需要 ${slotsUsed} 个 M.2，主板只有 ${mb.m2Slots} 个。`,
      hint: '可以换大容量单盘，或选 M.2 更多的板子。',
    }]
  }
  return []
}

/** PCIe 版本落后只降速不阻挡 */
export function checkPcieVersion(gpu: GpuPart, mb: MbPart): RuleIssue[] {
  if (gpu.pcieVer > mb.pcieVer) {
    return [{
      code: 'PCIE_DOWNGRADE', severity: 'warn',
      message: `显卡 PCIe ${gpu.pcieVer}.0，主板 ${mb.pcieVer}.0，会降到低速通道。`,
      hint: '通常只损失个位数性能，但旗舰卡会明显一点。',
    }]
  }
  return []
}

/** 主板板型与机箱 */
export function checkFormFactor(mb: MbPart, chassis: CasePart): RuleIssue[] {
  if (!chassis.formFactors.includes(mb.formFactor)) {
    return [{
      code: 'FORM_FACTOR_MISMATCH', severity: 'block',
      message: `${mb.formFactor} 主板装不进只支持 ${chassis.formFactors.join('/')} 的机箱。`,
    }]
  }
  return []
}

/** 散热器压不压得住 CPU */
export function checkCoolerTdp(cooler: CoolerPart, cpu: CpuPart): RuleIssue[] {
  if (cooler.tdpCapacityW < cpu.tdpW) {
    return [{
      code: 'COOLER_TDP_INSUFFICIENT', severity: 'block',
      message: `散热器标称 ${cooler.tdpCapacityW}W，CPU 峰值 ${cpu.tdpW}W，压不住会降频。`,
      hint: '散热器解热能力要大于 CPU 峰值功耗。',
    }]
  }
  if (cooler.tdpCapacityW < cpu.tdpW * 1.15) {
    return [{
      code: 'COOLER_TDP_TIGHT', severity: 'warn',
      message: `散热余量不足，高负载噪音会偏大。`,
    }]
  }
  return []
}
