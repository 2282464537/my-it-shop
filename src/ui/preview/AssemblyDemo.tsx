import { useMemo, useState } from 'react'
import { ALL_PARTS } from '../../data/parts'
import type { CasePart, CoolerPart, CpuPart, GpuPart, MbPart, MemPart, Part, PsuPart } from '../../data/types'
import { SLOTS, canInstallStep, currentSlot, stepScore, type AssemblyIssue, type SlotId } from '../../game/assembly'
import { checkCpuMb, checkGpuClearance, checkPciePower, checkPsuWatts } from '../../sim/compatibility'
import { checkCoolerTdp, checkM2, checkMemory } from '../../sim/rules'
import { AssemblyPanel, type AssemblySlotView } from '../panels/AssemblyPanel'
import { playPlacement, removePlacement } from '../../three/assembly/placementBus'

const CASE: CasePart = ALL_PARTS.find((p) => p.id === 'case-mid-330') as CasePart

const SLOT_CATEGORY: Record<SlotId, Part['category']> = {
  mb: 'mb', cpu: 'cpu', cooler: 'cooler', mem: 'mem', m2: 'ssd', gpu: 'gpu', psu: 'psu', post: 'psu',
}

export function AssemblyDemo() {
  const [installed, setInstalled] = useState<Partial<Record<SlotId, string>>>({})
  const [issues, setIssues] = useState<AssemblyIssue[]>([])
  const [order, setOrder] = useState<SlotId[]>([])
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null)

  const partsById = useMemo(() => new Map<string, Part>(ALL_PARTS.map((p) => [p.id, p])), [])
  const byId = (id?: string): Part | undefined => (id ? partsById.get(id) : undefined)

  const current = currentSlot(installed)
  const progress = Math.round((Object.keys(installed).length / SLOTS.length) * 100)

  const validate = (slot: SlotId, part: Part): AssemblyIssue[] => {
    const mb = byId(installed.mb) as MbPart | undefined
    const cpu = byId(installed.cpu) as CpuPart | undefined
    const gpu = byId(installed.gpu) as GpuPart | undefined
    const psu = byId(installed.psu) as PsuPart | undefined
    if (slot === 'cpu' && mb) return checkCpuMb(part as CpuPart, mb)
    if (slot === 'cooler' && cpu) return checkCoolerTdp(part as CoolerPart, cpu)
    if (slot === 'mem' && mb) return checkMemory(part as MemPart, mb)
    if (slot === 'm2' && mb) return checkM2(1, mb)
    if (slot === 'gpu') {
      const issues: AssemblyIssue[] = [...checkGpuClearance(part as GpuPart, CASE)]
      if (psu) issues.push(...checkPciePower(part as GpuPart, psu))
      return issues
    }
    if (slot === 'psu' && cpu && gpu) return checkPsuWatts(cpu, gpu, part as PsuPart)
    return []
  }

  const commit = (slot: SlotId, part: Part) => {
    setInstalled((s) => ({ ...s, [slot]: part.id }))
    setOrder((o) => [...o, slot])
    setSelectedPartId(null)
    if (slot === 'post') setIssues([{ code: 'DONE', severity: 'warn', message: '自检完成：装机顺序得分 ' + stepScore([...order, slot]) + ' 分。', hint: '接入点亮动画与验收结算是下一段。' }])
  }

  const install = (slot: SlotId, partId: string, animated: boolean) => {
    if (!canInstallStep(slot, installed)) {
      setIssues([{ code: 'STEP_ORDER', severity: 'block', message: '先完成前面的步骤。', hint: '装机按顺序来，别跳步。' }])
      return
    }
    const part = byId(partId)
    if (!part) return
    const found = validate(slot, part)
    setIssues(found)
    if (found.some((i) => i.severity === 'block')) return
    if (!animated) {
      commit(slot, part)
      return
    }
    const slow = typeof window === 'undefined' ? 0 : Number(new URLSearchParams(window.location.search).get('slow') ?? 0)
    playPlacement({
      partId: part.id,
      slotId: slot,
      label: part.brand + ' ' + part.model,
      timing: slow > 0 ? { flyMs: 620 * slow, snapMs: 160 * slow, screwMs: 220 * slow, screwTurns: 2.5 } : undefined,
      onDone: () => commit(slot, part),
    })
  }

  const pick = (slot: SlotId, partId: string) => install(slot, partId, true)
  const instant = (slot: SlotId, partId: string) => install(slot, partId, false)
  const placeSelected = (slot: SlotId) => { if (selectedPartId) install(slot, selectedPartId, true) }

  const undo = (slot: SlotId) => {
    setInstalled((s) => { const next = { ...s }; delete next[slot]; return next })
    removePlacement(slot)
    setIssues([])
  }

  const slots: AssemblySlotView[] = SLOTS.map((def) => ({
    def,
    part: byId(installed[def.id]),
    unlocked: canInstallStep(def.id, installed),
    done: Boolean(installed[def.id]),
  }))

  const options = current ? ALL_PARTS.filter((p) => p.category === SLOT_CATEGORY[current.id]).slice(0, 6) : []

  return (
    <AssemblyPanel
      orderLabel="小林同学 · 游戏整机"
      budget={8000}
      slots={slots}
      current={current}
      options={options}
      issues={issues}
      progress={progress}
      onPick={pick}
      onUndo={undo}
      selectedPartId={selectedPartId}
      onSelectPart={setSelectedPartId}
      onPlaceSlot={placeSelected}
      onInstantInstall={instant}
      onFinish={() => setIssues([{ code: 'DONE', severity: 'warn', message: '装机完成，等待自检。', hint: '下一段接入点亮动画与验收结算。' }])}
    />
  )
}
