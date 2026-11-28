import { describe, expect, it } from 'vitest'
import { CASES, COOLERS, CPUS, GPUS, MEMS, MOTHERBOARDS, PSUS, SSDS } from '../../src/data/parts'
import { createDayState, dayReducer } from '../../src/game/dayLoop'
import {
  ALL_PARTS, STARTING_STOCK, addShipment, checkBuildStock, consumeBuild, createStartingStock,
  leadTimeDays, partById, purchaseUnitPrice, ratePlanAgainstStock, receiveShipments, stockOf,
  substituteFor, swapCompatible, totalUnits,
} from '../../src/game/inventory'
import { planOptions, type PcBuild } from '../../src/game/pcOrder'
import type { Order } from '../../src/game/orders'

function buildFor(budget = 9000): PcBuild {
  const order: Order = {
    id: 'inv-1', day: 3, customer: { id: 'c1', name: '测试', type: 'regular', patience: 80 },
    kind: 'gaming', budget, deadlineDays: 2, urgent: false,
    requirements: ['1080p 高帧率'],
    criteria: [{ id: 'budget', label: '整机预算', kind: 'budget', target: budget }],
    suggested: { cpuScore: 60, gpuScore: 50, storageGb: 1000 },
  }
  const options = planOptions(order)
  expect(options.length).toBeGreaterThan(0)
  return options[0].build
}

function emptyStock(): Record<string, number> {
  const stock: Record<string, number> = {}
  for (const id of Object.keys(STARTING_STOCK)) stock[id] = 0
  return stock
}

function stockAll(build: PcBuild): Record<string, number> {
  const stock = emptyStock()
  for (const id of [build.cpu.id, build.gpu.id, build.mb.id, build.mem.id, build.ssd.id, build.cooler.id, build.psu.id, build.chassis.id]) stock[id] = 1
  return stock
}

describe('SKU 级库存 / 交期 / 替代', () => {
  it('开局只备 1 台入门机的 9 件常用件，高端件空仓', () => {
    const stock = createStartingStock()
    expect(totalUnits(stock)).toBe(9)
    expect(stockOf(stock, 'gpu-gtx1650')).toBe(1)
    expect(stockOf(stock, 'gpu-rtx5090')).toBe(0)
    expect(stockOf(stock, 'cpu-r9-9950x')).toBe(0)
    for (const [id, n] of Object.entries(STARTING_STOCK)) {
      expect(partById(id)).toBeDefined()
      expect(n).toBeGreaterThan(0)
    }
  })

  it('整机缺件能判出缺哪几件；有兼容替代件时给建议', () => {
    const build = buildFor()
    const check = checkBuildStock(build, emptyStock())
    expect(check.ok).toBe(false)
    expect(check.missing.length).toBe(8)
    expect(check.missing[0].need).toBe(1)

    const stocked: Record<string, number> = {}
    for (const p of ALL_PARTS) stocked[p.id] = 0
    for (const p of ALL_PARTS.filter((x) => x.category === 'gpu' && x.id !== build.gpu.id)) stocked[p.id] = 1
    const expected = ALL_PARTS.filter((p) => p.category === 'gpu' && p.id !== build.gpu.id && swapCompatible(build, 'gpu', p))
    const swap = substituteFor(build, 'gpu', stocked)
    if (expected.length === 0) expect(swap).toBeNull()
    else {
      expect(swap).not.toBeNull()
      expect(swapCompatible(build, 'gpu', swap!)).toBe(true)
      expect(swap!.price).toBeLessThanOrEqual(build.gpu.price * 1.35)
    }
  })

  it('替代件先过兼容性：跨接口主板不会被推荐', () => {
    const build = buildFor()
    const stock = emptyStock()
    for (const mb of MOTHERBOARDS) {
      const ok = swapCompatible(build, 'mb', mb)
      if (mb.socket !== build.cpu.socket) {
        expect(ok).toBe(false)
        stock[mb.id] = 1
        const swap = substituteFor(build, 'mb', stock)
        expect(swap === null || (swap as { socket: string }).socket === build.cpu.socket).toBe(true)
        stock[mb.id] = 0
      }
    }
    const sameSocket = MOTHERBOARDS.find((m) => m.socket === build.cpu.socket)!
    stock[sameSocket.id] = 1
    const pick = substituteFor(build, 'mb', stock)
    if (pick) expect(swapCompatible(build, 'mb', pick)).toBe(true)
  })

  it('补货交期：GPU 3 天 / 内存 1 天；加急 -1 天且加价 12%', () => {
    expect(leadTimeDays('gpu')).toBe(3)
    expect(leadTimeDays('mem')).toBe(1)
    expect(leadTimeDays('gpu', true)).toBe(2)
    expect(leadTimeDays('mem', true)).toBe(1)
    const gpu = GPUS[0]
    expect(purchaseUnitPrice(gpu, true)).toBe(Math.round(gpu.price * 1.12))
    expect(purchaseUnitPrice(gpu, false)).toBe(gpu.price)
  })

  it('在途件按到货日入库：早一天不到，到货当天才并进库存', () => {
    const stock = { 'gpu-rtx4060': 0 }
    const inbound = addShipment([], { skuId: 'gpu-rtx4060', units: 2, arriveDay: 4 })
    const early = receiveShipments(stock, inbound, 3)
    expect(early.stock['gpu-rtx4060']).toBe(0)
    expect(early.received.length).toBe(0)
    expect(early.inbound.length).toBe(1)
    const onTime = receiveShipments(stock, inbound, 4)
    expect(onTime.stock['gpu-rtx4060']).toBe(2)
    expect(onTime.inbound.length).toBe(0)
    const merged = addShipment(inbound, { skuId: 'gpu-rtx4060', units: 1, arriveDay: 4 })
    expect(merged.length).toBe(1)
    expect(merged[0].units).toBe(3)
  })

  it('接单前判定：齐件 ready / 等得起 delayed / 等不起 blocked', () => {
    const build = buildFor()
    const ready = ratePlanAgainstStock({ build, stock: stockAll(build), day: 2, deadlineDays: 1 })
    expect(ready.verdict).toBe('ready')
    expect(ready.waitDays).toBe(0)

    const missingGpu = { ...stockAll(build), [build.gpu.id]: 0 }
    const blocked = ratePlanAgainstStock({ build, stock: missingGpu, day: 2, deadlineDays: 1 })
    expect(blocked.verdict).toBe('blocked')
    expect(blocked.waitDays).toBe(leadTimeDays('gpu'))
    expect(blocked.onTime).toBe(false)
    expect(blocked.check.missing.length).toBe(1)

    const delayed = ratePlanAgainstStock({ build, stock: missingGpu, day: 2, deadlineDays: 3 })
    expect(delayed.verdict).toBe('delayed')
    expect(delayed.onTime).toBe(true)
  })

  it('交付扣库存：一台机扣 8 个 SKU，扣完再判就缺件', () => {
    const build = buildFor()
    const out = consumeBuild(stockAll(build), build)
    expect(out.shortages.length).toBe(0)
    expect(checkBuildStock(build, out.stock).ok).toBe(false)
    for (const id of [build.cpu.id, build.gpu.id, build.mb.id, build.mem.id, build.ssd.id, build.cooler.id, build.psu.id, build.chassis.id]) {
      expect(out.stock[id]).toBe(0)
    }
  })

  it('备件库每个 SKU 都能查到品类（采购面板按品类排交期）', () => {
    for (const p of [...CASES, ...COOLERS, ...MEMS, ...SSDS, ...PSUS, ...MOTHERBOARDS]) {
      expect(partById(p.id)?.category).toBe(p.category)
    }
  })
})

describe('库存接进日循环', () => {
  it('采购 SKU：下单只记应付、不扣现金，在途不算货架占用，到货前不能装机', () => {
    const s0 = createDayState(3, 20000, 50, 1)
    const gpu = GPUS[0]
    const s1 = dayReducer(s0, { type: 'BUY_SKU', skuId: gpu.id, units: 2 })
    // 账期：下单不付现金，到货日才扣
    expect(s1.cash).toBe(s0.cash)
    expect(s1.inbound.length).toBe(1)
    expect(s1.inbound[0].arriveDay).toBe(3 + leadTimeDays('gpu'))
    expect(s1.inbound[0].dueAmount).toBe(gpu.price * 2)
    // 在途不计库存占用
    expect(s1.stockUnits).toBe(s0.stockUnits)
    expect(stockOf(s1.inventory, gpu.id)).toBe(stockOf(s0.inventory, gpu.id))
  })

  it('加急采购更贵但早一天到；现金不够时下单不成立', () => {
    const s0 = createDayState(3, 20000, 50, 1)
    const gpu = GPUS[0]
    const normal = dayReducer(s0, { type: 'BUY_SKU', skuId: gpu.id, units: 1 })
    const fast = dayReducer(s0, { type: 'BUY_SKU', skuId: gpu.id, units: 1, expedite: true })
    expect(fast.inbound[0].dueAmount ?? 0).toBeGreaterThan(normal.inbound[0].dueAmount ?? 0)
    expect(fast.inbound[0].arriveDay).toBe(3 + leadTimeDays('gpu', true))
    // 账期下下单不扣现金，但现金不足仍然不能下单
    expect(fast.cash).toBe(s0.cash)
    expect(normal.cash).toBe(s0.cash)
    const expensive = GPUS.find((p) => p.price > 3000)!
    const broke = dayReducer({ ...s0, cash: 0 }, { type: 'BUY_SKU', skuId: expensive.id, units: 1 })
    expect(broke.inbound.length).toBe(0)
    expect(broke.cash).toBe(0)
  })

  it('等到到货日开门：在途变库存、到货扣款、货架占用增加', () => {
    const s0 = createDayState(3, 20000, 50, 1)
    const gpu = GPUS[0]
    const s1 = dayReducer(s0, { type: 'BUY_SKU', skuId: gpu.id, units: 2 })
    let s = dayReducer({ ...s1, phase: 'NextDay' }, { type: 'NEXT_DAY' })
    s = dayReducer({ ...s, phase: 'NextDay' }, { type: 'NEXT_DAY' })
    expect(stockOf(s.inventory, gpu.id)).toBe(stockOf(s0.inventory, gpu.id))
    expect(s.inbound.length).toBe(1)
    s = dayReducer({ ...s, phase: 'NextDay' }, { type: 'NEXT_DAY' })
    expect(s.day).toBe(6)
    expect(stockOf(s.inventory, gpu.id)).toBe(stockOf(s0.inventory, gpu.id) + 2)
    expect(s.inbound.length).toBe(0)
    expect(s.stockUnits).toBe(s0.stockUnits + 2)
    expect(s.cash).toBe(s0.cash - gpu.price * 2)
  })

  it('交付带 buildSkus：库存 -1，采购款从这次成本里冲掉', () => {
    const s0 = createDayState(3, 20000, 50, 1)
    const gpu = GPUS[0]
    const cpu = CPUS[0]
    const s1 = { ...s0, inventory: { ...s0.inventory, [gpu.id]: 1, [cpu.id]: 1 }, phase: 'OrderSettlement' as const }
    const cost = gpu.price + cpu.price + 200
    const out = dayReducer(s1, { type: 'DELIVER', success: true, income: 5000, cost, tip: 0, buildSkus: [gpu.id, cpu.id] })
    expect(stockOf(out.inventory, gpu.id)).toBe(0)
    expect(stockOf(out.inventory, cpu.id)).toBe(0)
    expect(out.stats.cost).toBe(200)
    expect(out.cash).toBe(s1.cash + 5000 - 200)
  })

  it('开局库存不计每日占用，固定成本与无库存版本一致', () => {
    const s = createDayState(1, 12000, 50, 1)
    expect(s.stockUnits).toBe(0)
    expect(totalUnits(s.inventory)).toBe(9)
    expect(s.inbound.length).toBe(0)
  })
})
