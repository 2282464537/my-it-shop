import { describe, expect, it } from 'vitest'
import { createDayState, dayReducer } from '../../src/game/dayLoop'
import {
  RECYCLE_MARKET,
  buyUsed,
  disassembleUnit,
  disassemblyDamageChance,
  disassemblyPartsFor,
  disassemblyPreview,
  listingById,
  resalePrice,
} from '../../src/game/recycle'

const PC = buyUsed(listingById('used-pc-gaming')!, 3)
const PHONE = buyUsed(listingById('used-phone-12')!, 3)
const GPU = buyUsed(listingById('used-gpu-3060')!, 3)

describe('拆件卖配件', () => {
  it('整机 6–8 件、手机 4–5 件；单件价恒低于整机可售价', () => {
    expect(disassemblyPartsFor('pc').length).toBeGreaterThanOrEqual(6)
    expect(disassemblyPartsFor('pc').length).toBeLessThanOrEqual(8)
    expect(disassemblyPartsFor('phone').length).toBeGreaterThanOrEqual(4)
    expect(disassemblyPartsFor('phone').length).toBeLessThanOrEqual(5)
    for (const unit of [PC, PHONE, GPU]) {
      const whole = resalePrice(unit)
      const result = disassembleUnit(unit, 123, 3)
      expect(result.parts.length).toBe(disassemblyPartsFor(unit.kind).length)
      for (const part of result.parts) {
        expect(part.price).toBeGreaterThan(0)
        expect(part.price).toBeLessThan(whole)
      }
    }
  })

  it('全部卖掉的总价落在整机的 110%–130%，且分件价格之和等于总价', () => {
    const whole = resalePrice(PC)
    for (let seed = 0; seed < 50; seed++) {
      const result = disassembleUnit(PC, seed, 3)
      const ratio = result.totalIfAllSold / whole
      expect(ratio).toBeGreaterThanOrEqual(1.095)
      expect(ratio).toBeLessThanOrEqual(1.305)
      expect(result.parts.reduce((a, p) => a + p.price, 0)).toBe(result.totalIfAllSold)
    }
  })

  it('20% 概率某件砸手里（1000 个种子约 20%）', () => {
    let stuck = 0
    for (let seed = 0; seed < 1000; seed++) {
      if (disassembleUnit(PC, seed, 3).stuckPartName) stuck++
    }
    const rate = stuck / 1000
    expect(rate).toBeGreaterThan(0.17)
    expect(rate).toBeLessThan(0.23)
  })

  it('拆坏概率随工具等级下降，最低 2%', () => {
    expect(disassemblyDamageChance(0)).toBe(0.05)
    expect(disassemblyDamageChance(1)).toBe(0.04)
    expect(disassemblyDamageChance(2)).toBe(0.03)
    expect(disassemblyDamageChance(3)).toBe(0.02)
    expect(disassemblyDamageChance(9)).toBe(0.02)
  })

  it('拆件预览给出件数 / 预计总价区间 / 次数 / 风险，不泄露具体结果', () => {
    const preview = disassemblyPreview(PC, 3)
    expect(preview.count).toBe(7)
    expect(preview.salesCount).toBe(7)
    expect(preview.totalMin).toBe(Math.round(resalePrice(PC) * 1.1))
    expect(preview.totalMax).toBe(Math.round(resalePrice(PC) * 1.3))
    expect(preview.totalExpected).toBe(Math.round(resalePrice(PC) * 1.2))
    expect(preview.stuckChance).toBe(0.2)
    expect(preview.damageChance).toBe(0.02)
    expect(preview.minutes).toBe(30)
  })

  it('隐藏故障在拆件时显形：主板按废品计价', () => {
    const unit = { ...PC, hiddenFault: 'board' as const }
    const result = disassembleUnit(unit, 42, 3)
    expect(result.revealedFault).toBe('board')
    const mb = result.parts.find((p) => p.name === '主板')!
    expect(mb.unsellable).toBe(true)
    expect(mb.scrapValue).toBeLessThan(mb.price)
  })

  it('日循环：拆件 30 分钟、整机下架配件上架；卖配件按废品/正价结算', () => {
    const s0 = createDayState(3, 6000, 50, 1)
    const s1 = dayReducer({ ...s0, recycleStock: [PC], clock: 600 }, { type: 'DISASSEMBLE', unitId: PC.id, toolTier: 3 })
    expect(s1.recycleStock.length).toBe(0)
    expect(s1.recycleParts.length).toBe(7)
    expect(s1.clock).toBe(630)
    expect(s1.recycleNotice).toContain('拆件完成')

    const sellable = s1.recycleParts.find((p) => !p.unsellable)!
    const s2 = dayReducer(s1, { type: 'SELL_PART', partId: sellable.id })
    expect(s2.recycleParts.length).toBe(6)
    expect(s2.cash).toBe(s1.cash + sellable.price)
    expect(s2.totalProfit).toBe(s1.totalProfit + sellable.price)

    const scrap = s1.recycleParts.find((p) => p.unsellable)
    if (scrap) {
      const s3 = dayReducer(s1, { type: 'SELL_PART', partId: scrap.id })
      expect(s3.cash).toBe(s1.cash + scrap.scrapValue)
    }
  })
})
