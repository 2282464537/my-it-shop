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

export function riskLabel(risk: RepairRisk): string {
  return RISKS[risk].label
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

// ── 1B 换屏完整流程（会话状态机 + 结算） ─────────────────────────────

export const GRADE_LABEL: Record<ScreenGrade, string> = {
  genuine: '原装屏',
  pulled: '拆机屏',
  third: '国产屏',
}

export const GRADE_COLOR: Record<ScreenGrade, string> = {
  genuine: '#e7b46a',
  pulled: '#8fb8d8',
  third: '#9fd3a6',
}

export const REPAIR_FAULTS = ['外屏碎裂', '触控失灵', '进水黑屏', '电池鼓包'] as const

export interface RepairOrderInfo {
  phoneId: string
  grade: ScreenGrade
  fault: string
}

export interface RepairSession {
  orderId: string
  phone: PhoneModel
  grade: ScreenGrade
  tools: RepairTool[]
  doneLayers: string[]
  incidents: RepairRunResult['incidents']
  status: 'ready' | 'running' | 'done'
  minutes: number
  score: number
}

export interface CreateRepairSessionInput {
  orderId: string
  phoneId: string
  grade: ScreenGrade
  /** 默认四件工具齐全；传缺项可演示工具校验 */
  tools?: RepairTool[]
}

export function createRepairSession(input: CreateRepairSessionInput): RepairSession {
  const phone = PHONE_MODELS.find((p) => p.id === input.phoneId) ?? PHONE_MODELS[0]
  return {
    orderId: input.orderId,
    phone,
    grade: input.grade,
    tools: input.tools ?? TOOLS.map((t) => t.id),
    doneLayers: [],
    incidents: [],
    status: 'ready',
    minutes: 0,
    score: 100,
  }
}

/** 下一层要拆的步骤；全部完成返回 undefined */
export function repairNextLayer(session: RepairSession): RepairLayer | undefined {
  return REPAIR_LAYERS.find((l) => !session.doneLayers.includes(l.id))
}

export function repairToolStatus(tools: RepairTool[]) {
  return TOOLS.map((t) => ({ ...t, owned: tools.includes(t.id) }))
}

/** 执行一层拆机：顺序 + 工具校验，roll 可注入（测试稳定） */
export function performRepairLayer(session: RepairSession, layerId: string, roll: number): RepairSession {
  if (session.status === 'done') return session
  const next = repairNextLayer(session)
  if (!next || next.id !== layerId) return session
  if (!session.tools.includes(next.tool)) return session
  const risk = RISKS[next.risk]
  const incident = roll < risk.chance
  const incidents = incident
    ? [...session.incidents, { layer: next, risk: next.risk, cash: risk.cash, reputation: risk.reputation }]
    : session.incidents
  const doneLayers = [...session.doneLayers, next.id]
  return {
    ...session,
    doneLayers,
    incidents,
    minutes: session.minutes + next.minutes,
    score: Math.max(0, session.score - (incident ? 25 : 0)),
    status: doneLayers.length === REPAIR_LAYERS.length ? 'done' : 'running',
  }
}

export interface RepairCriterion {
  id: string
  label: string
  target: string
  actual: string
  passed: boolean
}

/** 结算用的验收条目 */
export function repairCriteria(session: RepairSession): RepairCriterion[] {
  const layerOrder = REPAIR_LAYERS.map((l) => l.label)
  const doneLabels = session.doneLayers.map((id) => REPAIR_LAYERS.find((l) => l.id === id)?.label ?? id)
  return [
    {
      id: 'layers',
      label: '三层拆机',
      target: layerOrder.join(' → '),
      actual: doneLabels.length ? doneLabels.join(' → ') : '未开始',
      passed: doneLabels.length === REPAIR_LAYERS.length,
    },
    {
      id: 'tools',
      label: '工具齐全',
      target: '热风枪 / 撬片 / 五角螺丝刀 / 镊子',
      actual: repairToolStatus(session.tools).filter((t) => t.owned).map((t) => t.label).join(' / ') || '无',
      passed: repairToolStatus(session.tools).every((t) => t.owned),
    },
    {
      id: 'risk',
      label: '风险控制',
      target: '0 起事故',
      actual: session.incidents.length ? session.incidents.length + ' 起事故' : '无事故',
      passed: session.incidents.length === 0,
    },
    {
      id: 'grade',
      label: '屏幕等级',
      target: GRADE_LABEL[session.grade],
      actual: GRADE_LABEL[session.grade],
      passed: true,
    },
  ]
}

export interface RepairOutcome {
  success: boolean
  income: number
  cost: number
  tip: number
  profit: number
  minutes: number
  score: number
  reputationDelta: number
  incidents: RepairRunResult['incidents']
  criteria: RepairCriterion[]
}

/** 维修结算：成功收全款 + 3% 小费；出事故则返工/赔件 */
export function repairOutcome(session: RepairSession, quote: number): RepairOutcome {
  const partsCost = session.phone.screenPrices[session.grade]
  const incidentCost = session.incidents.reduce((sum, i) => sum + i.cash, 0)
  const success = session.status === 'done' && session.incidents.length === 0
  const income = success ? quote : 0
  const tip = success ? Math.round(quote * 0.03) : 0
  const cost = partsCost + incidentCost
  const incidentRep = session.incidents.reduce((sum, i) => sum + i.reputation, 0)
  return {
    success,
    income,
    cost,
    tip,
    profit: income + tip - cost,
    minutes: session.minutes,
    score: session.score,
    reputationDelta: success ? 2 : Math.min(-1, incidentRep - 1),
    incidents: session.incidents,
    criteria: repairCriteria(session),
  }
}

/** 屏幕档位的成本/建议报价/利润预览（UI 用） */
export function gradeOptions(model: PhoneModel = PHONE_MODELS[0], labor = 120) {
  return (Object.keys(GRADE_LABEL) as ScreenGrade[]).map((grade) => ({
    grade,
    label: GRADE_LABEL[grade],
    color: GRADE_COLOR[grade],
    ...repairQuote({ grade, labor, model }),
  }))
}
