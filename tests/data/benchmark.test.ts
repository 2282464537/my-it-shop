import { describe, expect, it } from 'vitest'
import { BENCHMARK_PARTS } from '../../src/data/benchmark-parts'
import { CPUS, GPUS, ALL_PARTS } from '../../src/data/parts'

describe('Wave 1 标杆件规格', () => {
  it('三件都在：显卡 / 主板 / 机箱', () => {
    expect(BENCHMARK_PARTS.map((p) => p.category).sort()).toEqual(['case', 'gpu', 'motherboard'])
  })

  it('每件至少 8 个可辨识特征', () => {
    for (const part of BENCHMARK_PARTS) {
      expect(part.features.length, part.label).toBeGreaterThanOrEqual(8)
    }
  })

  it('特征 id 不重复', () => {
    for (const part of BENCHMARK_PARTS) {
      const ids = part.features.map((f) => f.id)
      expect(new Set(ids).size, part.label).toBe(ids.length)
    }
  })

  it('显卡真实比例：长 280-360mm，厚 50-80mm', () => {
    const gpuSpec = BENCHMARK_PARTS.find((p) => p.category === 'gpu')!
    expect(gpuSpec.dimensionsMm.length).toBeGreaterThanOrEqual(280)
    expect(gpuSpec.dimensionsMm.length).toBeLessThanOrEqual(360)
    expect(gpuSpec.dimensionsMm.thickness!).toBeGreaterThanOrEqual(50)
    expect(gpuSpec.dimensionsMm.thickness!).toBeLessThanOrEqual(80)
  })

  it('主板 mATX 尺寸 244×244mm，机箱高度 400-550mm', () => {
    const mb = BENCHMARK_PARTS.find((p) => p.category === 'motherboard')!
    expect(mb.dimensionsMm.length).toBe(244)
    expect(mb.dimensionsMm.height).toBe(244)
    const c = BENCHMARK_PARTS.find((p) => p.category === 'case')!
    expect(c.dimensionsMm.height).toBeGreaterThanOrEqual(400)
    expect(c.dimensionsMm.height).toBeLessThanOrEqual(550)
  })
})

describe('种子配件数据', () => {
  it('CPU 与 GPU 各至少 3 档', () => {
    expect(CPUS.length).toBeGreaterThanOrEqual(3)
    expect(GPUS.length).toBeGreaterThanOrEqual(3)
  })

  it('GPU 分数覆盖入门 / 主流 / 旗舰三档', () => {
    const scores = GPUS.map((g) => g.score).sort((a, b) => a - b)
    expect(scores[0]).toBeLessThan(60)
    expect(Math.max(...scores)).toBeGreaterThan(90)
    const tiers = new Set(scores.map((s) => (s < 60 ? 'entry' : s < 85 ? 'mid' : 'high')))
    expect(tiers.size).toBeGreaterThanOrEqual(3)
  })

  it('所有配件 id 唯一、价格与功耗为正', () => {
    const ids = ALL_PARTS.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const p of ALL_PARTS) {
      expect(p.price).toBeGreaterThan(0)
      expect(p.tdpW).toBeGreaterThanOrEqual(0)
    }
  })
})
