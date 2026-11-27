import { describe, expect, it } from 'vitest'
import { ALL_PARTS, CASES, COOLERS, CPUS, GPUS, MEMS, MOTHERBOARDS, PSUS, SSDS } from '../../src/data/parts'

describe('配件库完整性', () => {
  it('八类配件都达到最低数量', () => {
    expect(CPUS.length).toBeGreaterThanOrEqual(5)
    expect(GPUS.length).toBeGreaterThanOrEqual(5)
    expect(MOTHERBOARDS.length).toBeGreaterThanOrEqual(3)
    expect(MEMS.length).toBeGreaterThanOrEqual(3)
    expect(SSDS.length).toBeGreaterThanOrEqual(3)
    expect(PSUS.length).toBeGreaterThanOrEqual(3)
    expect(CASES.length).toBeGreaterThanOrEqual(3)
    expect(COOLERS.length).toBeGreaterThanOrEqual(3)
  })

  it('总数 ≥ 24 且 id 唯一', () => {
    expect(ALL_PARTS.length).toBeGreaterThanOrEqual(24)
    const ids = ALL_PARTS.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('价格与库存为正、功耗非负', () => {
    for (const p of ALL_PARTS) {
      expect(p.price).toBeGreaterThan(0)
      expect(p.stock).toBeGreaterThanOrEqual(0)
      expect(p.tdpW).toBeGreaterThanOrEqual(0)
    }
  })

  it('显卡同时覆盖 8pin 与 12VHPWR', () => {
    expect(GPUS.some((g) => g.connector.includes('8pin'))).toBe(true)
    expect(GPUS.some((g) => g.connector.includes('12vhpwr'))).toBe(true)
  })

  it('内存/SSD 字段有效', () => {
    for (const m of MEMS) {
      expect(m.capacityGb).toBeGreaterThanOrEqual(16)
      expect(m.mhz).toBeGreaterThanOrEqual(4800)
      expect(m.ddrGen).toBe('DDR5')
    }
    for (const s of SSDS) {
      expect(s.capacityGb).toBeGreaterThanOrEqual(500)
      expect(s.pcieVer).toBeGreaterThanOrEqual(4)
    }
  })

  it('电源覆盖原生 12VHPWR 与仅 8pin', () => {
    expect(PSUS.some((p) => p.connectors['12vhpwr'] > 0)).toBe(true)
    expect(PSUS.some((p) => p.connectors['12vhpwr'] === 0 && !p.has12vhpwrAdapter)).toBe(true)
  })
})
