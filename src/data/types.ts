/** 数据模型：配件与游戏实体的类型定义（内容数据驱动，规则层只用这些结构） */

export type PartCategory = 'cpu' | 'mb' | 'mem' | 'ssd' | 'gpu' | 'psu' | 'case' | 'cooler'
export type Socket = 'AM5' | 'LGA1700'
export type DdrGen = 'DDR4' | 'DDR5'
export type GpuConnector = '8pin' | '12vhpwr'
export type CaseFormFactor = 'ATX' | 'MATX' | 'ITX'

export interface PartBase {
  id: string
  category: PartCategory
  /** 真实品牌名（教学近似，非官方） */
  brand: string
  model: string
  price: number
  stock: number
  /** 典型功耗 W，用于整机功耗与电源估算 */
  tdpW: number
  note?: string
}

export interface CpuPart extends PartBase {
  category: 'cpu'
  socket: Socket
  cores: number
  threads: number
  /** 综合跑分（游戏/生产力合成，0-100 教学估算） */
  score: number
  memSupport: DdrGen[]
  boostGhz: number
}

export interface MbPart extends PartBase {
  category: 'mb'
  socket: Socket
  ddrGen: DdrGen
  formFactor: CaseFormFactor
  m2Slots: number
  pcieVer: number
  memMaxGhz: number
}

export interface GpuPart extends PartBase {
  category: 'gpu'
  lengthMm: number
  heightMm: number
  thicknessMm: number
  connector: GpuConnector[]
  pcieVer: number
  score: number
  vramGb: number
}

export interface CasePart extends PartBase {
  category: 'case'
  formFactors: CaseFormFactor[]
  maxGpuMm: number
  maxCoolerMm: number
  heightMm: number
  widthMm: number
  depthMm: number
  glassSide: boolean
}

export interface CoolerPart extends PartBase {
  category: 'cooler'
  heightMm: number
  sockets: Socket[]
  tdpCapacityW: number
  kind: 'air' | 'aio'
}

export interface PsuPart extends PartBase {
  category: 'psu'
  watts: number
  connectors: { pcie8pin: number; '12vhpwr': number }
  /** 是否随机附带 12VHPWR 转接线（8pin×3/4 → 12VHPWR） */
  has12vhpwrAdapter: boolean
  efficiency: '80+' | '80+ Bronze' | '80+ Gold' | '80+ Platinum'
}

export interface MemPart extends PartBase {
  category: 'mem'
  ddrGen: DdrGen
  capacityGb: number
  mhz: number
  modules: number
  hasRgb: boolean
}

export interface SsdPart extends PartBase {
  category: 'ssd'
  capacityGb: number
  pcieVer: number
  readMbs: number
}

export type Part = CpuPart | MbPart | GpuPart | CasePart | CoolerPart | PsuPart | MemPart | SsdPart

/** 规则层返回的兼容性问题 */
export interface RuleIssue {
  code: string
  severity: 'block' | 'warn'
  message: string
  hint?: string
}