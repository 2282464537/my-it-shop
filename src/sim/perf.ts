import type { CpuPart, GpuPart, MemPart } from '../data/types'

export interface PerfEstimate {
  fps1080: number
  fps1440: number
  /** 生产力综合分（0-100 教学估算） */
  productivity: number
  bottleneck: 'cpu' | 'gpu' | 'balanced'
  note: string
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

/**
 * 性能估算（教学用简化模型，非实测）：
 * 1080p 帧数主要由 GPU 决定，CPU 提供 25% 影响；高分辨率按 0.72 折算；内存频率小幅加成。
 */
export function estimatePerf(cpu: CpuPart, gpu: GpuPart, mem?: MemPart): PerfEstimate {
  const gpuFactor = clamp(gpu.score / 100, 0, 1)
  const cpuFactor = clamp(cpu.score / 100, 0, 1)
  const memFactor = mem ? clamp(0.92 + (mem.mhz - 5200) / 26000, 0.92, 1.06) : 0.95
  const fps1080 = Math.round((35 + 165 * gpuFactor * (0.75 + 0.25 * cpuFactor)) * memFactor)
  const fps1440 = Math.round(fps1080 * 0.72)
  const productivity = Math.round(clamp(cpu.score * 0.85 + gpu.score * 0.15, 0, 100))
  let bottleneck: PerfEstimate['bottleneck'] = 'balanced'
  if (cpu.score < gpu.score * 0.8) bottleneck = 'cpu'
  else if (gpu.score < cpu.score * 0.8) bottleneck = 'gpu'
  const note =
    bottleneck === 'cpu'
      ? '显卡强于 CPU，1080p 高帧率会被 CPU 拖住，建议升级 CPU 或提高分辨率。'
      : bottleneck === 'gpu'
        ? 'CPU 有明显余量，游戏性能主要看显卡。'
        : 'CPU 与显卡搭配均衡，没有明显短板。'
  return { fps1080, fps1440, productivity, bottleneck, note }
}
