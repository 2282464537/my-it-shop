import type {
  CasePart,
  CoolerPart,
  CpuPart,
  GpuPart,
  MbPart,
  MemPart,
  PsuPart,
  SsdPart,
} from './types'

/**
 * 配件库（MVP 教学数据，≈25 件）：真实型号近似还原，参数为教学估算。
 * 八类：cpu / mb / mem / ssd / gpu / psu / case / cooler
 */
export const CPUS: CpuPart[] = [
  { id: 'cpu-r5-7600', category: 'cpu', brand: 'AMD', model: 'Ryzen 5 7600', price: 1180, stock: 6, tdpW: 65, socket: 'AM5', cores: 6, threads: 12, score: 68, memSupport: ['DDR5'], boostGhz: 5.1 },
  { id: 'cpu-i5-14600kf', category: 'cpu', brand: 'Intel', model: 'Core i5-14600KF', price: 1490, stock: 4, tdpW: 125, socket: 'LGA1700', cores: 14, threads: 20, score: 82, memSupport: ['DDR4', 'DDR5'], boostGhz: 5.3 },
  { id: 'cpu-r7-9800x3d', category: 'cpu', brand: 'AMD', model: 'Ryzen 7 9800X3D', price: 3190, stock: 2, tdpW: 120, socket: 'AM5', cores: 8, threads: 16, score: 96, memSupport: ['DDR5'], boostGhz: 5.2 },
  { id: 'cpu-i7-14700k', category: 'cpu', brand: 'Intel', model: 'Core i7-14700K', price: 2390, stock: 3, tdpW: 125, socket: 'LGA1700', cores: 20, threads: 28, score: 88, memSupport: ['DDR5'], boostGhz: 5.6 },
  { id: 'cpu-r9-9950x', category: 'cpu', brand: 'AMD', model: 'Ryzen 9 9950X', price: 4290, stock: 2, tdpW: 170, socket: 'AM5', cores: 16, threads: 32, score: 98, memSupport: ['DDR5'], boostGhz: 5.7 },
]

export const GPUS: GpuPart[] = [
  { id: 'gpu-gtx1650', category: 'gpu', brand: 'NVIDIA', model: 'GeForce GTX 1650', price: 899, stock: 6, tdpW: 75, lengthMm: 170, heightMm: 110, thicknessMm: 35, connector: ['8pin'], pcieVer: 3, score: 18, vramGb: 4 },
  { id: 'gpu-rx6600', category: 'gpu', brand: 'AMD', model: 'Radeon RX 6600', price: 1399, stock: 5, tdpW: 132, lengthMm: 200, heightMm: 115, thicknessMm: 40, connector: ['8pin'], pcieVer: 4, score: 32, vramGb: 8 },
  { id: 'gpu-rtx4060', category: 'gpu', brand: 'NVIDIA', model: 'GeForce RTX 4060', price: 2199, stock: 5, tdpW: 115, lengthMm: 200, heightMm: 112, thicknessMm: 40, connector: ['8pin'], pcieVer: 4, score: 42, vramGb: 8 },
  { id: 'gpu-rtx5070ti', category: 'gpu', brand: 'NVIDIA', model: 'GeForce RTX 5070 Ti', price: 6499, stock: 2, tdpW: 300, lengthMm: 304, heightMm: 137, thicknessMm: 61, connector: ['12vhpwr'], pcieVer: 5, score: 82, vramGb: 16 },
  { id: 'gpu-rtx5090', category: 'gpu', brand: 'NVIDIA', model: 'GeForce RTX 5090', price: 16999, stock: 1, tdpW: 575, lengthMm: 304, heightMm: 137, thicknessMm: 61, connector: ['12vhpwr'], pcieVer: 5, score: 100, vramGb: 32 },
  { id: 'gpu-rtx4070s', category: 'gpu', brand: 'NVIDIA', model: 'GeForce RTX 4070 SUPER', price: 4299, stock: 4, tdpW: 220, lengthMm: 244, heightMm: 130, thicknessMm: 50, connector: ['8pin'], pcieVer: 4, score: 60, vramGb: 12 },
  { id: 'gpu-rtx5080', category: 'gpu', brand: 'NVIDIA', model: 'GeForce RTX 5080', price: 9999, stock: 2, tdpW: 360, lengthMm: 304, heightMm: 137, thicknessMm: 61, connector: ['12vhpwr'], pcieVer: 5, score: 90, vramGb: 16 },
]

export const MOTHERBOARDS: MbPart[] = [
  { id: 'mb-b650m', category: 'mb', brand: 'ASUS', model: 'B650M 重炮手', price: 899, stock: 5, tdpW: 30, socket: 'AM5', ddrGen: 'DDR5', formFactor: 'MATX', m2Slots: 2, pcieVer: 4, memMaxGhz: 6400 },
  { id: 'mb-b760m', category: 'mb', brand: 'MSI', model: 'B760M 迫击炮', price: 849, stock: 4, tdpW: 30, socket: 'LGA1700', ddrGen: 'DDR5', formFactor: 'MATX', m2Slots: 2, pcieVer: 4, memMaxGhz: 6800 },
  { id: 'mb-x670e', category: 'mb', brand: 'ASUS', model: 'X670E 吹雪', price: 2599, stock: 2, tdpW: 35, socket: 'AM5', ddrGen: 'DDR5', formFactor: 'ATX', m2Slots: 4, pcieVer: 5, memMaxGhz: 7600 },
  { id: 'mb-b650i', category: 'mb', brand: '技嘉', model: 'B650I 迷你雕', price: 1599, stock: 3, tdpW: 28, socket: 'AM5', ddrGen: 'DDR5', formFactor: 'ITX', m2Slots: 1, pcieVer: 4, memMaxGhz: 6400 },
]

export const MEMS: MemPart[] = [
  { id: 'mem-16g-6000', category: 'mem', brand: '金士顿', model: '16GB DDR5 6000', price: 329, stock: 8, tdpW: 5, ddrGen: 'DDR5', capacityGb: 16, mhz: 6000, modules: 2, hasRgb: false },
  { id: 'mem-32g-6000', category: 'mem', brand: '光威', model: '32GB DDR5 6000', price: 579, stock: 6, tdpW: 6, ddrGen: 'DDR5', capacityGb: 32, mhz: 6000, modules: 2, hasRgb: true },
  { id: 'mem-32g-7200', category: 'mem', brand: '芝奇', model: '32GB DDR5 7200', price: 899, stock: 3, tdpW: 7, ddrGen: 'DDR5', capacityGb: 32, mhz: 7200, modules: 2, hasRgb: true },
]

export const SSDS: SsdPart[] = [
  { id: 'ssd-1t-pcie4', category: 'ssd', brand: '致态', model: 'TiPlus7100 1TB', price: 429, stock: 8, tdpW: 5, capacityGb: 1000, pcieVer: 4, readMbs: 7000 },
  { id: 'ssd-2t-pcie4', category: 'ssd', brand: '三星', model: '990 EVO 2TB', price: 899, stock: 5, tdpW: 6, capacityGb: 2000, pcieVer: 4, readMbs: 7250 },
  { id: 'ssd-2t-pcie5', category: 'ssd', brand: '英睿达', model: 'T705 2TB', price: 1499, stock: 3, tdpW: 9, capacityGb: 2000, pcieVer: 5, readMbs: 13600 },
]

export const CASES: CasePart[] = [
  { id: 'case-mid-330', category: 'case', brand: '酷冷', model: '中塔 330', price: 399, stock: 5, tdpW: 5, formFactors: ['ATX', 'MATX', 'ITX'], maxGpuMm: 330, maxCoolerMm: 160, heightMm: 450, widthMm: 210, depthMm: 450, glassSide: true },
  { id: 'case-compact-300', category: 'case', brand: '先马', model: '紧凑中塔 300', price: 269, stock: 6, tdpW: 5, formFactors: ['MATX', 'ITX'], maxGpuMm: 300, maxCoolerMm: 155, heightMm: 400, widthMm: 200, depthMm: 380, glassSide: true },
  { id: 'case-full-400', category: 'case', brand: '联力', model: '全塔 400', price: 899, stock: 2, tdpW: 6, formFactors: ['ATX', 'MATX', 'ITX'], maxGpuMm: 400, maxCoolerMm: 175, heightMm: 520, widthMm: 230, depthMm: 480, glassSide: true },
  { id: 'case-itx-280', category: 'case', brand: '乔思伯', model: 'ITX 小钢炮', price: 469, stock: 4, tdpW: 4, formFactors: ['ITX'], maxGpuMm: 280, maxCoolerMm: 150, heightMm: 320, widthMm: 200, depthMm: 340, glassSide: true },
]

export const COOLERS: CoolerPart[] = [
  { id: 'cooler-single-155', category: 'cooler', brand: '利民', model: '单塔风冷 155', price: 149, stock: 8, tdpW: 5, heightMm: 155, sockets: ['AM5', 'LGA1700'], tdpCapacityW: 150, kind: 'air' },
  { id: 'cooler-dual-160', category: 'cooler', brand: '利民', model: '双塔风冷 160', price: 299, stock: 4, tdpW: 6, heightMm: 160, sockets: ['AM5', 'LGA1700'], tdpCapacityW: 250, kind: 'air' },
  { id: 'cooler-aio-240', category: 'cooler', brand: '九州风神', model: '240 水冷', price: 399, stock: 3, tdpW: 8, heightMm: 60, sockets: ['AM5', 'LGA1700'], tdpCapacityW: 280, kind: 'aio' },
  { id: 'cooler-aio-360', category: 'cooler', brand: '瓦尔基里', model: '360 水冷', price: 699, stock: 2, tdpW: 10, heightMm: 60, sockets: ['AM5', 'LGA1700'], tdpCapacityW: 360, kind: 'aio' },
]

export const PSUS: PsuPart[] = [
  { id: 'psu-550-8pin', category: 'psu', brand: '长城', model: '550W 金牌', price: 329, stock: 5, tdpW: 0, watts: 550, connectors: { pcie8pin: 2, '12vhpwr': 0 }, has12vhpwrAdapter: false, efficiency: '80+ Gold' },
  { id: 'psu-750-adapter', category: 'psu', brand: '鑫谷', model: '750W 金牌（附转接线）', price: 459, stock: 4, tdpW: 0, watts: 750, connectors: { pcie8pin: 3, '12vhpwr': 0 }, has12vhpwrAdapter: true, efficiency: '80+ Gold' },
  { id: 'psu-1000-12vhpwr', category: 'psu', brand: '海韵', model: '1000W 白金 ATX3.1', price: 1099, stock: 2, tdpW: 0, watts: 1000, connectors: { pcie8pin: 2, '12vhpwr': 1 }, has12vhpwrAdapter: false, efficiency: '80+ Platinum' },
  { id: 'psu-850-12vhpwr', category: 'psu', brand: '振华', model: '850W 金牌 ATX3.0', price: 799, stock: 3, tdpW: 0, watts: 850, connectors: { pcie8pin: 2, '12vhpwr': 1 }, has12vhpwrAdapter: false, efficiency: '80+ Gold' },
]

export const ALL_PARTS = [...CPUS, ...MOTHERBOARDS, ...MEMS, ...SSDS, ...GPUS, ...CASES, ...COOLERS, ...PSUS]
