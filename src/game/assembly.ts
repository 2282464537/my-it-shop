import type { CasePart, CoolerPart, CpuPart, GpuPart, MbPart, MemPart, PsuPart, SsdPart } from '../data/types'

/** T4 装机槽位（顺序即装配步骤） */
export type SlotId = 'mb' | 'cpu' | 'cooler' | 'mem' | 'm2' | 'gpu' | 'psu' | 'post'

export interface SlotDef {
  id: SlotId
  label: string
  /** 进入该步骤前必须完成的槽位 */
  after: SlotId[]
  hint: string
}

export const SLOTS: SlotDef[] = [
  { id: 'mb', label: '主板入箱', after: [], hint: '先把主板放到铜柱上，四角对位。' },
  { id: 'cpu', label: '安装 CPU', after: ['mb'], hint: 'CPU 缺口与插槽三角对齐，压杆轻放。' },
  { id: 'cooler', label: '安装散热器', after: ['cpu'], hint: '先撕保护膜，再对角拧紧螺丝。' },
  { id: 'mem', label: '安装内存', after: ['cpu'], hint: '听到两侧卡扣“咔”一声才算插到位。' },
  { id: 'm2', label: '安装 M.2', after: ['mb'], hint: '斜插到底，压平后拧螺丝。' },
  { id: 'gpu', label: '安装显卡', after: ['mb'], hint: '对准 PCIe 卡扣，听到卡扣回弹再上螺丝。' },
  { id: 'psu', label: '安装电源', after: [], hint: '风扇朝下或朝上，按机箱风道决定。' },
  { id: 'post', label: '点亮自检', after: ['cooler', 'mem', 'm2', 'gpu', 'psu'], hint: '开机自检，确认无报警再进系统。' },
]

export interface AssemblyPartInput {
  mb?: MbPart
  cpu?: CpuPart
  cooler?: CoolerPart
  mem?: MemPart
  m2?: SsdPart
  gpu?: GpuPart
  psu?: PsuPart
  chassis?: CasePart
}

export interface AssemblyIssue {
  code: string
  severity: 'block' | 'warn'
  message: string
  hint?: string
}

export interface AssemblyState {
  installed: Partial<Record<SlotId, string>>
  step: number
  issues: AssemblyIssue[]
}

export const initialAssembly: AssemblyState = { installed: {}, step: 0, issues: [] }

export function canInstallStep(slot: SlotId, installed: Partial<Record<SlotId, string>>): boolean {
  const def = SLOTS.find((s) => s.id === slot)
  if (!def) return false
  return def.after.every((a) => Boolean(installed[a]))
}

export function currentSlot(installed: Partial<Record<SlotId, string>>): SlotDef | undefined {
  return SLOTS.find((s) => !installed[s.id])
}

export function stepScore(installedOrder: SlotId[]): number {
  const expected = SLOTS.map((s) => s.id).filter((id) => installedOrder.includes(id))
  let score = 0
  for (let i = 0; i < installedOrder.length; i++) {
    if (installedOrder[i] === expected[i]) score += 1
  }
  return installedOrder.length ? Math.round((score / installedOrder.length) * 100) : 100
}
