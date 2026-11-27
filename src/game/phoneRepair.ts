/** 1B 手机换屏：数据 + 纯规则（无 DOM，可测） */

export type ScreenGrade = 'genuine' | 'pulled' | 'third'
export type RepairTool = 'heatgun' | 'pry' | 'screwdriver' | 'tweezers'
export type RepairRisk = 'cable-tear' | 'static' | 'battery' | 'seal'

export interface PhoneModel {
  id: string
  brand: string
  model: string
  screenPrices: Record<ScreenGrade, number>
}

export const PHONE_MODELS: PhoneModel[] = [
  { id: 'phone-x1', brand: 'Apple', model: 'iPhone 13', screenPrices: { genuine: 1299, pulled: 799, third: 399 } },
]

export const TOOLS: { id: RepairTool; label: string; purpose: string }[] = [
  { id: 'heatgun', label: '热风枪', purpose: '软化防水胶' },
  { id: 'pry', label: '撬片', purpose: '分离后盖与屏幕' },
  { id: 'screwdriver', label: '五角螺丝刀', purpose: '拆尾部螺丝' },
  { id: 'tweezers', label: '镊子', purpose: '夹排线与小件' },
]

export interface RepairLayer {
  id: 'back' | 'cable' | 'screen'
  label: string
  tool: RepairTool
  risk: RepairRisk
  minutes: number
}

/** 3 层拆机：后盖 → 排线 → 屏幕（顺序固定） */
export const REPAIR_LAYERS: RepairLayer[] = [
  { id: 'back', label: '拆后盖', tool: 'heatgun', risk: 'seal', minutes: 12 },
  { id: 'cable', label: '断排线', tool: 'tweezers', risk: 'cable-tear', minutes: 6 },
  { id: 'screen', label: '拆屏幕', tool: 'pry', risk: 'cable-tear', minutes: 10 },
]

export const RISKS: Record<RepairRisk, { label: string; chance: number; cash: number; reputation: number }> = {
  'cable-tear': { label: '排线撕裂', chance: 0.12, cash: 120, reputation: -3 },
  static: { label: '静电击穿', chance: 0.06, cash: 200, reputation: -4 },
  battery: { label: '电池鼓包漏液', chance: 0.05, cash: 260, reputation: -4 },
  seal: { label: '防水胶失效', chance: 0.08, cash: 60, reputation: -1 },
}

export interface RepairQuoteInput {
  grade: ScreenGrade
  labor?: number
  model?: PhoneModel
}

export interface RepairQuote {
  partsCost: number
  labor: number
  suggested: number
  profit: number
}

export function repairQuote({ grade, labor = 120, model = PHONE_MODELS[0] }: RepairQuoteInput): RepairQuote {
  const partsCost = model.screenPrices[grade]
  const suggested = Math.round((partsCost * 1.35 + labor) / 10) * 10
  return { partsCost, labor, suggested, profit: suggested - partsCost - labor }
}

export interface RepairRunResult {
  success: boolean
  incidents: { layer: RepairLayer; risk: RepairRisk; cash: number; reputation: number }[]
  minutes: number
  score: number
}

/** 按层执行维修；每层按风险掷骰（roll 可注入，测试稳定） */
export function runRepair(layers: RepairLayer[], rolls: number[]): RepairRunResult {
  const incidents: RepairRunResult['incidents'] = []
  let score = 100
  let minutes = 0
  layers.forEach((layer, i) => {
    minutes += layer.minutes
    const risk = RISKS[layer.risk]
    const roll = rolls[i] ?? 0.99
    if (roll < risk.chance) {
      incidents.push({ layer, risk: layer.risk, cash: risk.cash, reputation: risk.reputation })
      score -= 25
    }
  })
  return { success: incidents.length === 0, incidents, minutes, score: Math.max(0, score) }
}

/** 检查工具与顺序：返回不能开工的原因 */
export function checkRepairReady(ownedTools: RepairTool[], doneLayers: string[]): string[] {
  const problems: string[] = []
  for (const layer of REPAIR_LAYERS) {
    if (!ownedTools.includes(layer.tool)) problems.push(`缺少工具：${TOOLS.find((t) => t.id === layer.tool)?.label}`)
  }
  const order = REPAIR_LAYERS.map((l) => l.id)
  const sorted = [...doneLayers].sort((a, b) => order.indexOf(a as never) - order.indexOf(b as never))
  if (doneLayers.join() !== sorted.join()) problems.push('拆机顺序不对：必须按 后盖 → 排线 → 屏幕')
  return problems
}
