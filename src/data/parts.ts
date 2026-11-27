import type { CasePart, CoolerPart, CpuPart, GpuPart, MbPart, PsuPart } from './types'

/**
 * 起步配件库（T1/T2 种子数据，Wave 2 由 kimi-k3.1-pro 扩到 30 件）。
 * 真实型号只做近似还原：参数为教学估算，非官方数据。
 */
export const CPUS: CpuPart[] = [
  {
    id: 'cpu-r5-7600', category: 'cpu', brand: 'AMD', model: 'Ryzen 5 7600',
    price: 1180, stock: 6, tdpW: 65, socket: 'AM5', cores: 6, threads: 12,
    score: 68, memSupport: ['DDR5'], boostGhz: 5.1,
  },
  {
    id: 'cpu-i5-14600kf', category: 'cpu', brand: 'Intel', model: 'Core i5-14600KF',
    price: 1490, stock: 4, tdpW: 125, socket: 'LGA1700', cores: 14, threads: 20,
    score: 82, memSupport: ['DDR4', 'DDR5'], boostGhz: 5.3,
  },
  {
    id: 'cpu-r7-9800x3d', category: 'cpu', brand: 'AMD', model: 'Ryzen 7 9800X3D',
    price: 3190, stock: 2, tdpW: 120, socket: 'AM5', cores: 8, threads: 16,
    score: 96, memSupport: ['DDR5'], boostGhz: 5.2,
  },
]

export const GPUS: GpuPart[] = [
  {
    id: 'gpu-rtx4060', category: 'gpu', brand: 'NVIDIA', model: 'GeForce RTX 4060',
    price: 2199, stock: 5, tdpW: 115, lengthMm: 200, heightMm: 112, thicknessMm: 40,
    connector: ['8pin'], pcieVer: 4, score: 42, vramGb: 8,
  },
  {
    id: 'gpu-rtx5070ti', category: 'gpu', brand: 'NVIDIA', model: 'GeForce RTX 5070 Ti',
    price: 6499, stock: 2, tdpW: 300, lengthMm: 304, heightMm: 137, thicknessMm: 61,
    connector: ['12vhpwr'], pcieVer: 5, score: 82, vramGb: 16,
  },
  {
    id: 'gpu-rtx5090', category: 'gpu', brand: 'NVIDIA', model: 'GeForce RTX 5090',
    price: 16999, stock: 1, tdpW: 575, lengthMm: 304, heightMm: 137, thicknessMm: 61,
    connector: ['12vhpwr'], pcieVer: 5, score: 100, vramGb: 32,
  },
]

export const MOTHERBOARDS: MbPart[] = [
  {
    id: 'mb-b650m', category: 'mb', brand: 'ASUS', model: 'B650M 重炮手',
    price: 899, stock: 5, tdpW: 30, socket: 'AM5', ddrGen: 'DDR5',
    formFactor: 'MATX', m2Slots: 2, pcieVer: 4, memMaxGhz: 6400,
  },
  {
    id: 'mb-b760m', category: 'mb', brand: 'MSI', model: 'B760M 迫击炮',
    price: 849, stock: 4, tdpW: 30, socket: 'LGA1700', ddrGen: 'DDR5',
    formFactor: 'MATX', m2Slots: 2, pcieVer: 4, memMaxGhz: 6800,
  },
]

export const CASES: CasePart[] = [
  {
    id: 'case-mid-330', category: 'case', brand: '酷冷', model: '中塔 330',
    price: 399, stock: 5, tdpW: 5, formFactors: ['ATX', 'MATX', 'ITX'],
    maxGpuMm: 330, maxCoolerMm: 160, heightMm: 450, widthMm: 210, depthMm: 450,
    glassSide: true,
  },
  {
    id: 'case-compact-300', category: 'case', brand: '先马', model: '紧凑中塔 300',
    price: 269, stock: 6, tdpW: 5, formFactors: ['MATX', 'ITX'],
    maxGpuMm: 300, maxCoolerMm: 155, heightMm: 400, widthMm: 200, depthMm: 380,
    glassSide: true,
  },
]

export const COOLERS: CoolerPart[] = [
  {
    id: 'cooler-single-155', category: 'cooler', brand: '利民', model: '单塔风冷 155',
    price: 149, stock: 8, tdpW: 5, heightMm: 155, sockets: ['AM5', 'LGA1700'],
    tdpCapacityW: 150, kind: 'air',
  },
  {
    id: 'cooler-dual-160', category: 'cooler', brand: '利民', model: '双塔风冷 160',
    price: 299, stock: 4, tdpW: 6, heightMm: 160, sockets: ['AM5', 'LGA1700'],
    tdpCapacityW: 250, kind: 'air',
  },
]

export const PSUS: PsuPart[] = [
  {
    id: 'psu-550-8pin', category: 'psu', brand: '长城', model: '550W 金牌',
    price: 329, stock: 5, tdpW: 0, watts: 550,
    connectors: { pcie8pin: 2, '12vhpwr': 0 }, has12vhpwrAdapter: false,
    efficiency: '80+ Gold',
  },
  {
    id: 'psu-750-adapter', category: 'psu', brand: '鑫谷', model: '750W 金牌（附转接线）',
    price: 459, stock: 4, tdpW: 0, watts: 750,
    connectors: { pcie8pin: 3, '12vhpwr': 0 }, has12vhpwrAdapter: true,
    efficiency: '80+ Gold',
  },
  {
    id: 'psu-1000-12vhpwr', category: 'psu', brand: '海韵', model: '1000W 白金 ATX3.1',
    price: 1099, stock: 2, tdpW: 0, watts: 1000,
    connectors: { pcie8pin: 2, '12vhpwr': 1 }, has12vhpwrAdapter: false,
    efficiency: '80+ Platinum',
  },
]

export const ALL_PARTS = [...CPUS, ...MOTHERBOARDS, ...GPUS, ...CASES, ...COOLERS, ...PSUS]
