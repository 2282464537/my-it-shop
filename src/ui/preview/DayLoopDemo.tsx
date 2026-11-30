import { useEffect, useMemo, useState } from 'react'
import { SHOP_EVENTS, rollEvents } from '../../data/events'
import { CRISIS_EVENT_ID } from '../../game/difficulty'
import { createDayState, dayReducer, type DayState } from '../../game/dayLoop'
import { baseOrderCount, extraOrdersWasted, generateOrders, type Order } from '../../game/orders'
import { describeBuild, planOptions, type PcOption } from '../../game/pcOrder'
import { fulfillPcOption } from '../../game/fulfill'
import { buildSkuIds, ratePlanAgainstStock } from '../../game/inventory'
import { isMilestoneDay, milestoneForDay, milestoneProgress, rivalPressure, stageReviewFor } from '../../game/story'
import { dailyCard } from '../../game/knowledge'
import { fixedCostsFor, isTeachingDay } from '../../game/fixedCosts'
import { staffExtraOrders } from '../../game/staff'
import { CustomerQueue } from '../game/CustomerQueue'
import { EventModal } from '../game/EventModal'
import { TopBar } from '../game/TopBar'
import { loadDayState, saveDayState } from '../../game/daySaves'
import { SettlementOverlay } from '../panels/SettlementOverlay'
import { ReportScreen } from '../game/ReportScreen'
import { StaffPanel } from '../game/StaffPanel'
import { RecyclePanel } from '../game/RecyclePanel'
import { TradeInPanel } from '../game/TradeInPanel'
import { FleaMarketPanel } from '../fleamarket/FleaMarketPanel'
import { FlopDrawer } from '../game/FlopDrawer'
import { EndingCard } from '../game/EndingCard'
import { TutorialCoach } from '../tutorial/TutorialCoach'
import { CommissionNotes } from '../game/CommissionNotes'
import { DragAssemblyPanel } from '../game/DragAssemblyPanel'
import { shouldShowTutorial } from '../tutorial/tutorialGate'
import { PhoneRepairScreen } from '../game/PhoneRepairScreen'
import { PhoneShell, type PhoneAppDef } from '../phone/PhoneShell'
import { isPhoneAppId, type PhoneAppId } from '../phone/phoneState'
import { useSettings } from '../../game/settings'
import { PurchaseApp } from '../phone/PurchaseApp'
import { ComputerShell, isComputerAppId, type ComputerAppDef, type ComputerAppId } from '../desktop/ComputerShell'
import { leftRailFor } from '../layout/leftRail'
import { KnowledgeBook } from '../knowledge/KnowledgeBook'
import { SettingsPanel } from '../settings/SettingsPanel'
import { gradeOptions, repairQuote, riskLabel, type RepairOutcome, type ScreenGrade } from '../../game/phoneRepair'
import { blindBoxesForDay, inspectSeller, tradeInSellersForDay } from '../../game/tradeIn'
import { buyUsed, disassembleUnit, listingById } from '../../game/recycle'
import styles from './DayLoopDemo.module.css'

const SHOP_ITEMS = [
  { id: 'bench', name: '工作台升级', desc: '装配时间 -10%，容错更高', price: 800 },
  { id: 'tools', name: '工具套装', desc: '解锁精密螺丝刀与吸盘', price: 1200 },
  { id: 'shelf', name: '货架扩容', desc: '库存上限 +4', price: 600 },
]

const PRESET_REPAIR_ORDER: Order = {
  id: 'ord-2-repair',
  day: 1,
  customer: { id: 'cus-repair-0', name: '周姐', type: 'regular', patience: 82 },
  kind: 'repair',
  budget: 780,
  deadlineDays: 1,
  urgent: false,
  requirements: ['外屏碎了，能点亮就行', '当天能取'],
  criteria: [{ id: 'budget', label: '维修报价', kind: 'budget', target: 780 }],
  suggested: { cpuScore: 0, gpuScore: 0, storageGb: 0 },
  repair: { phoneId: 'phone-x1', grade: 'third', fault: '外屏碎裂' },
}

function readPresetStep(): string | null {
  return typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('step')
}

export function DayLoopDemo() {
  const presetStep = useMemo(() => readPresetStep(), [])
  const focusPanel = useMemo(() => (typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('focus')), [])
  // 手机 UI 状态只在 URL 里给截图/演示用，不入日存档
  const phoneParam = useMemo(() => (typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('phone')), [])
  const phoneInitialApp: PhoneAppId | null = isPhoneAppId(phoneParam) ? phoneParam : null
  const phoneInitialOpen = phoneParam === '1' || phoneInitialApp !== null
  const phoneTabParam = useMemo(() => (typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('tab')), [])
  const computerParam = useMemo(() => (typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('computer')), [])
  // 旧截图参数 focus=... 继续可用：自动打开对应的电脑 App
  const focusComputerApp: ComputerAppId | null =
    focusPanel === 'flea' ? 'flea'
    : focusPanel === 'staff' ? 'staff'
    : focusPanel === 'tradein' || focusPanel === 'blindbox' || focusPanel === 'recycle' ? 'recycle'
    : focusPanel === 'shop' || focusPanel === 'inventory' ? 'purchase'
    : null
  const computerInitialApp: ComputerAppId | null = isComputerAppId(computerParam) ? computerParam : focusComputerApp
  const computerInitialOpen = computerParam === '1' || computerInitialApp !== null

  const [state, setState] = useState<DayState>(() => {
    const base = createDayState(1, 12600, 52, 1)
    if (presetStep === 'event') {
      return { ...base, phase: 'RandomEvent', events: rollEvents({ day: 1, reputation: 52, level: 1, cash: 12600 }, 1 * 977 + 13) }
    }
    if (presetStep === 'queue') {
      const qo = generateOrders({ day: 1, reputation: 52 })
      return { ...base, phase: 'CustomerQueue', queue: qo.map((o) => o.customer), queueOrders: qo }
    }
    if (presetStep === 'urgent') {
      const urgentEvent = SHOP_EVENTS.find((e) => e.id === 'urgent-phone')
      const qo = generateOrders({ day: 2, reputation: 52 })
      return { ...base, day: 2, phase: 'RandomEvent', events: urgentEvent ? [urgentEvent] : [], queue: qo.map((o) => o.customer), queueOrders: qo }
    }
    if (presetStep === 'commissions') {
      // 截图夹具：3 张可接的换屏单，用来拍便签三态（不参与正式流程）
      const faults = ['外屏碎裂', '触控失灵', '进水黑屏']
      const grades: ScreenGrade[] = ['third', 'pulled', 'genuine']
      const names = ['周姐', '小林同学', '王姐']
      const list: Order[] = faults.map((fault, i) => {
        const quote = repairQuote({ grade: grades[i] })
        const budget = Math.round((quote.suggested * 1.55) / 10) * 10
        const customer = { id: 'cus-shot-' + i, name: names[i], type: 'regular' as const, patience: 80 }
        return {
          id: 'ord-shot-' + i, day: 6, customer, kind: 'repair', budget, deadlineDays: 1, urgent: false,
          requirements: [fault + '，当天能取', '只换屏，不换整机'],
          criteria: [{ id: 'budget', label: '维修报价', kind: 'budget', target: budget }],
          suggested: { cpuScore: 0, gpuScore: 0, storageGb: 0 },
          repair: { phoneId: 'phone-x1', grade: grades[i], fault },
        }
      })
      return { ...base, day: 6, phase: 'CustomerQueue', queue: list.map((o) => o.customer), queueOrders: list }
    }
    if (presetStep === 'repair') {
      return { ...base, phase: 'CustomerQueue', queue: [PRESET_REPAIR_ORDER.customer], queueOrders: [PRESET_REPAIR_ORDER] }
    }
    if (presetStep === 'pressure') {
      const qo = generateOrders({ day: 8, reputation: 58, totalProfit: 9000 })
      return {
        ...base,
        day: 8,
        phase: 'CustomerQueue',
        clock: 10 * 60,
        hour: 10,
        reputation: 58,
        totalProfit: 9000,
        queue: qo.map((o) => o.customer),
        queueOrders: qo,
      }
    }
    if (presetStep === 'options') {
      const qo: Order = {
        id: 'ord-options', day: 6,
        customer: { id: 'cus-opt', name: '张总', type: 'enterprise', patience: 70 },
        kind: 'gaming', budget: 12000, deadlineDays: 2, urgent: false,
        requirements: ['1080p 高帧率', '能开直播软件', '以后能升级显卡'],
        criteria: [
          { id: 'fps1080', label: '1080p 游戏帧数', kind: 'fps1080', target: 100 },
          { id: 'budget', label: '整机预算', kind: 'budget', target: 12000 },
          { id: 'storage', label: '固态容量', kind: 'storageGb', target: 1000 },
        ],
        suggested: { cpuScore: 75, gpuScore: 80, storageGb: 1000 },
      }
      return { ...base, day: 6, phase: 'OrderQuote', clock: 11 * 60, hour: 11, queue: [qo.customer], queueOrders: [qo], current: { customer: qo.customer, order: qo } }
    }
    if (presetStep === 'teaching') {
      const stats = { income: 2438, cost: 1498, tips: 96, profit: 940, served: 2, failed: 0 }
      return {
        ...base,
        day: 1,
        phase: 'DayEndReport',
        clock: 17 * 60,
        hour: 17,
        cash: 12940,
        stats,
        reputation: 53,
        totalProfit: 940,
        lastCosts: { rent: 310, utilities: 180, depreciation: 50, inventory: 0, payroll: 0, total: 540, arrears: 0, purchaseArrears: 0, rentArrears: 0, note: '教学日房租减半，固定成本已结清。' },
        arrears: 0,
        events: rollEvents({ day: 1, reputation: 50, level: 1, cash: 12000 }, 1 * 977 + 13),
        history: [
          { id: 'h0', customer: '王姐', amount: 1778, status: 'paid' },
          { id: 'h1', customer: '小林同学', amount: 660, status: 'paid' },
        ],
      }
    }
    if (presetStep === 'costs') {
      const stats = { income: 15120, cost: 12011, tips: 340, profit: 1549, served: 3, failed: 0 }
      return {
        ...base,
        day: 7,
        phase: 'DayEndReport',
        clock: 19 * 60,
        hour: 19,
        stats,
        reputation: 61,
        totalProfit: 9800,
        lowRepStreak: 0,
        lastCosts: { rent: 1200, utilities: 300, depreciation: 50, inventory: 100, payroll: 0, total: 1650, arrears: 320, purchaseArrears: 0, rentArrears: 320, note: '现金不足，欠款 ¥320 记到明天，口碑 -1。' },
        arrears: 320,
        events: rollEvents({ day: 7, reputation: 61, level: 1, cash: 9000 }, 7 * 977 + 13),
        history: [
          { id: 'h0', customer: '王姐', amount: 8510, status: 'paid' },
          { id: 'h1', customer: '张总', amount: 4540, status: 'paid' },
          { id: 'h2', customer: '小林同学', amount: 660, status: 'paid' },
        ],
      }
    }
    if (presetStep === 'workbench') {
      const pool = generateOrders({ day: 6, reputation: 60, totalProfit: 12000 })
      const order = pool.find((o) => o.kind !== 'repair') ?? pool[0]
      return { ...base, day: 6, phase: 'Workbench', clock: 600, hour: 10, current: { customer: order.customer, order } }
    }
    if (presetStep === 'settle') {
      const order: Order = {
        id: 'ord-settle', day: 1,
        customer: { id: 'cus-settle', name: '小林同学', type: 'student', patience: 60 },
        kind: 'gaming', budget: 8000, deadlineDays: 2, urgent: false,
        requirements: ['1080p 高帧率'],
        criteria: [
          { id: 'fps1080', label: '1080p 游戏帧数', kind: 'fps1080', target: 90 },
          { id: 'budget', label: '整机预算', kind: 'budget', target: 8000 },
          { id: 'storage', label: '固态容量', kind: 'storageGb', target: 1000 },
        ],
        suggested: { cpuScore: 75, gpuScore: 80, storageGb: 1000 },
        quotedPrice: 7540,
      }
      return {
        ...base,
        phase: 'OrderSettlement',
        current: { customer: order.customer, order },
        stats: { income: 7540, cost: 5200, tips: 120, profit: 2460, served: 1, failed: 0 },
        reputation: 54,
        history: [{ id: 'h0', customer: order.customer.name, amount: 7540, status: 'paid' }],
      }
    }
    const realDayStats = { income: 8780, cost: 7064, tips: 176, profit: 1892, served: 3, failed: 0 }
    if (presetStep === 'shop') {
      return { ...base, phase: 'ShopPhase', clock: 19 * 60, hour: 19, stats: realDayStats, reputation: 59, purchases: [] }
    }
    if (presetStep === 'buy') {
      return {
        ...base,
        day: 3,
        phase: 'ShopPhase',
        clock: 19 * 60,
        hour: 19,
        cash: 12600,
        reputation: 59,
        stats: realDayStats,
        purchases: [],
        inbound: [
          { skuId: 'gpu-rtx4070s', units: 1, arriveDay: 6, expedited: false, dueAmount: 4299 },
          { skuId: 'cpu-r5-7600', units: 1, arriveDay: 5, expedited: false, dueAmount: 1180 },
          { skuId: 'mem-16g-6000', units: 2, arriveDay: 4, expedited: false, dueAmount: 658 },
          { skuId: 'ssd-2t-pcie4', units: 2, arriveDay: 4, expedited: true, dueAmount: 2014 },
        ],
      }
    }
    if (presetStep === 'disassembly') {
      const unit = buyUsed(listingById('used-pc-gaming')!, 3, 0)
      return { ...base, day: 3, phase: 'ShopPhase', clock: 19 * 60, hour: 19, stats: realDayStats, reputation: 59, cash: 9000, purchases: ['tools'], recycleStock: [unit] }
    }
    if (presetStep === 'parts') {
      const unit = buyUsed(listingById('used-pc-gaming')!, 3, 0)
      const result = disassembleUnit(unit, 20261128, 3)
      return { ...base, day: 3, phase: 'ShopPhase', clock: 19 * 60, hour: 19, stats: realDayStats, reputation: 59, cash: 9000, purchases: ['tools'], recycleParts: result.parts, recycleNotice: '拆件完成：' + result.parts.length + ' 件' + (result.stuckPartName ? '；' + result.stuckPartName + ' 砸手里' : '') + (result.damagedPartName ? '；' + result.damagedPartName + ' 拆坏' : '') + '。' }
    }
    if (presetStep === 'tradein') {
      const sellers = tradeInSellersForDay(4, 20261128).map((s) => inspectSeller(s))
      return {
        ...base,
        day: 4,
        phase: 'ShopPhase',
        clock: 19 * 60,
        hour: 19,
        cash: 9000,
        reputation: 59,
        stats: realDayStats,
        purchases: ['tools'],
        tradeInSellers: sellers,
        blindBoxes: blindBoxesForDay(4, 20261128),
        tradeInNotice: '验机完成：' + sellers[0].name + ' · ' + (sellers[0].faultKnown ? '见下方结果' : '未检出异常（仍有暗病风险）'),
      }
    }
    if (presetStep === 'report') {
      return {
        ...base,
        phase: 'DayEndReport',
        clock: 19 * 60,
        hour: 19,
        stats: realDayStats,
        reputation: 59,
        events: rollEvents({ day: 1, reputation: 52, level: 1, cash: 12600 }, 1 * 977 + 13),
        resolvedEvents: [],
        history: [
          { id: 'h0', customer: '张总', amount: 6920, status: 'paid' },
          { id: 'h1', customer: '外卖小哥阿杰', amount: 1200, status: 'paid' },
          { id: 'h2', customer: '小林同学', amount: 660, status: 'paid' },
        ],
      }
    }
    return base
  })

  const [repairGrade, setRepairGrade] = useState<ScreenGrade>('third')
  const [optionStyle, setOptionStyle] = useState<'value' | 'quiet' | 'upgrade'>('value')
  const [lastRepair, setLastRepair] = useState<RepairOutcome | null>(null)
  const [showFlops, setShowFlops] = useState(false)
  const [shopMessage, setShopMessage] = useState<string | undefined>(undefined)
  const [keyboardMode, setKeyboardMode] = useState(false)
  const reducedMotion = useSettings((s) => s.reducedMotion)

  const tutorialParam = useMemo(() => {
    if (typeof window === 'undefined') return null
    return new URLSearchParams(window.location.search).get('tutorial')
  }, [])
  const [tutorialDone, setTutorialDone] = useState(() => {
    try {
      return typeof window !== 'undefined' && localStorage.getItem('it-shop:tutorial-done') === '1'
    } catch {
      return false
    }
  })
  const tutorialEnabled = shouldShowTutorial(tutorialParam, tutorialDone)
  const finishTutorial = () => {
    setTutorialDone(true)
    try { localStorage.setItem('it-shop:tutorial-done', '1') } catch { /* ignore */ }
  }

  const dispatch = (action: Parameters<typeof dayReducer>[1]) => setState((s) => dayReducer(s, action))

  useEffect(() => {
    if (presetStep) return
    void loadDayState().then((saved) => { if (saved) setState(saved) })
  }, [presetStep])
  useEffect(() => {
    const t = setTimeout(() => { void saveDayState(state) }, 600)
    return () => clearTimeout(t)
  }, [state])

  // PWA 更新刷新前：立刻把当前日状态落盘，避免丢当天进度
  useEffect(() => {
    const flush = () => { void saveDayState(state) }
    window.addEventListener('it-shop:flush-save', flush)
    return () => window.removeEventListener('it-shop:flush-save', flush)
  }, [state])

  const orders = useMemo(() => {
    if (presetStep === 'repair') return [PRESET_REPAIR_ORDER]
    return generateOrders({ day: state.day, reputation: state.reputation, totalProfit: state.totalProfit ?? 0, extraOrders: staffExtraOrders(state.staff ?? []) })
  }, [presetStep, state.day, state.reputation, state.totalProfit, state.staff])
  const customers = useMemo(() => orders.map((o) => o.customer), [orders])
  const queueOrders = state.queueOrders?.length ? state.queueOrders : orders

  const openShop = () => {
    const recentIds = state.recentEventIds?.length ? state.recentEventIds : state.events.map((e) => e.id)
    const next = dayReducer(state, { type: 'START_DAY' })
    next.events = rollEvents({ day: next.day, reputation: next.reputation, level: next.level, cash: next.cash }, next.day * 977 + 13, recentIds)
    // 连续 3 天口碑 < 40：强制插入差评潮（当天首个事件）
    if ((state.lowRepStreak ?? 0) >= 3) {
      const crisis = SHOP_EVENTS.find((e) => e.id === CRISIS_EVENT_ID)
      if (crisis && !next.events.some((e) => e.id === crisis.id)) next.events = [crisis, ...next.events].slice(0, 2)
    }
    next.recentEventIds = Array.from(new Set([...recentIds, ...next.events.map((e) => e.id)])).slice(-8)
    next.queue = customers
    next.queueOrders = orders
    setState({ ...next })
  }

  const choose = (choiceId: string) => dispatch({ type: 'RESOLVE_EVENT', choiceId })
  const pick = (id: string) => {
    const order = orders.find((o) => o.customer.id === id) ?? queueOrders.find((o) => o.customer.id === id)
    if (order?.repair) setRepairGrade(order.repair.grade)
    dispatch({ type: 'PICK_CUSTOMER', customerId: id, order })
  }
  const nextDay = () => {
    if (state.phase === 'NextDay') openShop()
    else dispatch({ type: 'NEXT_DAY' })
  }

  const currentOrder = state.current?.order
  const activeCommission = currentOrder ? (state.commissions ?? []).find((c) => c.order.id === currentOrder.id) : undefined
  const hasVisibleNotes = (state.commissions ?? []).some((c) => c.status !== 'cancelled')
  const repairInfo = currentOrder?.kind === 'repair' ? currentOrder.repair : undefined
  const pcOptions: PcOption[] = currentOrder && currentOrder.kind !== 'repair' ? planOptions(currentOrder) : []
  const selectedOption = pcOptions.find((o) => o.style === optionStyle) ?? pcOptions[0] ?? null
  const pcPricing = selectedOption?.pricing ?? { quote: 7540, profit: 2340, affordable: true, note: '演示报价' }
  const pcQuote = pcPricing.quote
  const pcViable = pcOptions.some((o) => o.pricing.affordable && o.report.passed)
  const pcPlan = { options: pcOptions, viable: pcViable, reason: pcViable ? '预算内有 ' + pcOptions.length + ' 套达标方案，按取向挑一套。' : '这个预算挑不出达标且能赚钱的配置，建议拒单。' }
  const optionStock = (option: PcOption) =>
    ratePlanAgainstStock({ build: option.build, stock: state.inventory, day: state.day, deadlineDays: currentOrder?.deadlineDays ?? 1 })
  const selectedStock = selectedOption ? optionStock(selectedOption) : null
  const storyDay = state.phase === 'NextDay' ? state.day + 1 : state.day
  const storyMilestone = milestoneForDay(storyDay)
  const storyProgress = storyMilestone ? milestoneProgress(storyMilestone, state) : null
  const rival = rivalPressure(storyDay)
  const stageReview = stageReviewFor({ day: storyDay, totalProfit: state.totalProfit ?? 0, reputation: state.reputation })
  const extraStaff = staffExtraOrders(state.staff ?? [])
  const staffWasted = extraStaff > 0 && extraOrdersWasted(baseOrderCount(storyDay, state.reputation), extraStaff)

  const deliverPc = (hardFail: boolean) => {
    if (!selectedOption) return
    if (hardFail) {
      const base = selectedOption.build.cost
      dispatch({
        type: 'DELIVER', success: false, income: Math.round(pcQuote * 0.6), cost: base, tip: 0,
        repDelta: -5, flopKind: 'pc', flopReason: '整机验收未通过，返工', buildSkus: buildSkuIds(selectedOption.build),
      })
      return
    }
    const result = fulfillPcOption({ option: selectedOption, quote: pcQuote, roll: Math.random() })
    dispatch({
      type: 'DELIVER',
      success: result.success,
      income: result.income,
      cost: result.cost,
      tip: result.tip,
      repDelta: result.repDelta,
      flopKind: 'pc',
      flopReason: result.repaired ? '交付后返修（' + selectedOption.label + '方案）' : result.reason,
      buildSkus: buildSkuIds(selectedOption.build),
    })
  }

  const overlay = () => {
    switch (state.phase) {
      case 'DayStart':
      case 'NextDay':
        if (stageReview && !state.lastEnding) {
          return <EndingCard review={stageReview} onContinue={() => dispatch({ type: 'ACK_ENDING' })} />
        }
        return (
          <div className={styles.card} data-tutorial="DayStart">
            <h2>{state.phase === 'NextDay' ? '第 ' + (state.day + 1) + ' 天' : '开店准备'}</h2>
            <p>
              今日固定成本 ¥{fixedCostsFor(state.phase === 'NextDay' ? state.day + 1 : state.day, state.level).total}
              （房租 + 水电 + 工具折旧）
            </p>
            {(state.arrears ?? 0) > 0 && (
              <p className={styles.warnLine}>昨天现金不够，还欠 ¥{state.arrears}，今天打烊会先扣这笔。</p>
            )}
            {(state.lastArrivalDue ?? 0) > 0 && (
              <p className={state.lastArrivalShortfall > 0 ? styles.warnLine : styles.hintLine}>
                今日到货应付 ¥{state.lastArrivalDue}
                {state.lastArrivalShortfall > 0
                  ? '，现金不足，欠 ¥' + state.lastArrivalShortfall + '（口碑 −1）'
                  : '，已付清。'}
              </p>
            )}
            {staffWasted && <p className={styles.warnLine}>客流已满（5 单上限），额外客源今天没生效。</p>}
            {isTeachingDay(state.phase === 'NextDay' ? state.day + 1 : state.day) && (
              <p className={styles.okLineP}>教学日：房租减半，订单已按“能赚钱”生成，放心练手。</p>
            )}
            {storyMilestone && (
              <p className={styles.hintLine}>
                主线 · {storyMilestone.title}：{storyMilestone.brief}（当前 {storyProgress?.label}）
              </p>
            )}
            {storyDay >= 6 && <p className={styles.hintLine}>对手：{rival.note}</p>}
            <a className={styles.knowledgeLink} href="?ui=knowledge">
              今日小知识 · {dailyCard(storyDay).title}：{dailyCard(storyDay).headline} →
            </a>
            {stageReview && (
              <p className={styles.hintLine}>
                {stageReview.title}：{stageReview.brief}
              </p>
            )}
            <p className={styles.hintLine}>库存 {state.stockUnits ?? 0} 件 · 累计利润 ¥{Math.round(state.totalProfit ?? 0)}</p>
            <button className={styles.primary} onClick={state.phase === 'NextDay' ? nextDay : openShop}>开门营业</button>
          </div>
        )
      case 'RandomEvent':
        return state.events.length
          ? <EventModal event={state.events.find((e) => !state.resolvedEvents.includes(e.id)) ?? state.events[0]} onChoose={choose} />
          : <div className={styles.card}><button onClick={openShop}>生成事件</button></div>
      case 'CustomerQueue':
        return (
          <CustomerQueue
            customers={state.queue}
            orders={queueOrders}
            day={state.day}
            reputation={state.reputation}
            onPick={pick}
            onCloseShop={() => dispatch({ type: 'CLOSE_SHOP' })}
          />
        )
      case 'OrderQuote': {
        if (repairInfo) {
          const options = gradeOptions()
          const q = repairQuote({ grade: repairGrade })
          const budget = currentOrder?.budget ?? 0
          const overBudget = q.suggested > budget
          const cheapestFit = options.find((o) => o.suggested <= budget)
          return (
            <div className={styles.card} data-tutorial="OrderQuote">
              <h2>换屏报价 · {state.current?.customer.name}</h2>
              <p>手机：iPhone 13 · 故障：{repairInfo.fault} · 客户预算 ¥{budget}</p>
              <div className={styles.gradeRow}>
                {options.map((o) => (
                  <button key={o.grade} className={repairGrade === o.grade ? styles.gradeOn : styles.grade} onClick={() => setRepairGrade(o.grade)}>
                    <b>{o.label}</b>
                    <span>成本 ¥{o.partsCost}</span>
                    <small>报 ¥{o.suggested} · 利润 ¥{o.profit}</small>
                  </button>
                ))}
              </div>
              <p>配件成本 ¥{q.partsCost} · 工费 ¥{q.labor} · 建议报价 ¥{q.suggested} · 预计利润 ¥{q.profit}</p>
              {overBudget && (
                <p className={styles.warnLine}>
                  客户预算 ¥{budget}，这档屏报价 ¥{q.suggested} 超了 ¥{q.suggested - budget}。
                  {cheapestFit ? '客户能接受' + cheapestFit.label + '（报 ¥' + cheapestFit.suggested + '）。' : '连最便宜的屏都超预算，建议拒单。'}
                </p>
              )}
              <div className={styles.row}>
                <button className={styles.primary} disabled={overBudget} onClick={() => dispatch({ type: 'ACCEPT_ORDER', quote: q.suggested, grade: repairGrade })}>
                  {overBudget ? '超预算，接不了' : '按 ¥' + q.suggested + ' 接单'}
                </button>
                {overBudget && cheapestFit && (
                  <button className={styles.primary} onClick={() => setRepairGrade(cheapestFit.grade)}>换{cheapestFit.label}</button>
                )}
                <button className={styles.ghost} onClick={() => dispatch({ type: 'REJECT_ORDER' })}>拒单</button>
              </div>
            </div>
          )
        }
        return (
          <div className={styles.cardWide} data-tutorial="OrderQuote">
            <h2>选方案 · {state.current?.customer.name}</h2>
            <p className={styles.subLine}>预算 ¥{currentOrder?.budget ?? 8000} · 三套都达标，但利润 / 返修 / 口碑取向不同</p>
            {pcOptions.length === 0 && <p className={styles.warnLine}>{pcPlan.reason}</p>}
            <div className={styles.optionGridData}>
              {pcOptions.map((o) => {
                const stock = optionStock(o)
                return (
                <button
                  key={o.style}
                  className={optionStyle === o.style ? styles.optionCardOn : styles.optionCard}
                  onClick={() => setOptionStyle(o.style)}
                  aria-pressed={optionStyle === o.style}
                >
                  <span className={styles.optionLabel}>{o.label}</span>
                  <span className={styles.optionSummary}>{o.summary}</span>
                  <span className={styles.optionStats}>
                    <em>成本 ¥{o.build.cost}</em>
                    <em className={o.pricing.profit >= 600 ? styles.okText : o.pricing.profit >= 300 ? styles.warnText : styles.badText}>利润 ¥{o.pricing.profit}</em>
                    <em>返修 {Math.round(o.repairRisk * 100)}%</em>
                    <em>接受度 {Math.round(o.acceptance * 100)}%</em>
                    {o.reputationBonus > 0 && <em className={styles.okText}>口碑 +{o.reputationBonus}</em>}
                    <em className={styles.evText}>期望净利 ¥{o.expectedProfit}</em>
                    <em className={stock.verdict === 'ready' ? styles.okText : stock.verdict === 'delayed' ? styles.warnText : styles.badText}>
                      备件 {stock.verdict === 'ready' ? '齐' : stock.verdict === 'delayed' ? '等 ' + stock.waitDays + ' 天' : '缺货'}
                    </em>
                  </span>
                  <span className={styles.optionTags}>{o.tags.join(' · ')}</span>
                </button>
                )
              })}
            </div>
            {selectedOption && (
              <>
                <p className={styles.buildLine}>{describeBuild(selectedOption.build)}</p>
                <p className={styles.subLine}>预计 {selectedOption.build.perf.fps1080} 帧 · 验收 {selectedOption.report.results.filter((r) => r.passed).length}/{selectedOption.report.results.length} 项达标 · 报价 ¥{pcQuote}</p>
              </>
            )}
            <div className={styles.row}>
              {selectedStock && selectedStock.verdict !== 'ready' && (
                <p className={selectedStock.verdict === 'blocked' ? styles.warnLine : styles.subLine}>
                  {selectedStock.note}
                  {selectedStock.substitutes.length > 0 && ' 可换：' + selectedStock.substitutes.map((s) => s.replacementName).join('、')}
                </p>
              )}
              <button
                className={styles.primary}
                disabled={!pcViable || !selectedOption || selectedStock?.verdict === 'blocked'}
                onClick={() => dispatch({ type: 'ACCEPT_ORDER', quote: pcQuote })}
              >
                {!pcViable || !selectedOption
                  ? '这单接不了'
                  : selectedStock?.verdict === 'blocked'
                    ? '缺货，补不齐'
                    : '按 ¥' + pcQuote + ' 接单（' + selectedOption.label + '）'}
              </button>
              <button className={styles.ghost} onClick={() => dispatch({ type: 'REJECT_ORDER' })}>拒单</button>
            </div>
          </div>
        )
      }
      case 'Workbench':
        if (repairInfo && currentOrder) {
          return (
            <PhoneRepairScreen
              orderId={currentOrder.id}
              info={repairInfo}
              customer={state.current?.customer.name}
              urgent={Boolean(activeCommission?.urgent)}
              withNotes={hasVisibleNotes}
              onComplete={(outcome) => {
                setLastRepair(outcome)
                dispatch({
                  type: 'DELIVER',
                  success: outcome.success,
                  income: outcome.income,
                  cost: outcome.cost,
                  tip: outcome.tip,
                  flopKind: 'repair',
                  flopReason: outcome.incidents[0] ? '换屏事故：' + riskLabel(outcome.incidents[0].risk) : '换屏返工',
                })
              }}
              onCancel={() => dispatch({ type: 'REJECT_ORDER' })}
            />
          )
        }
        if (!keyboardMode && !reducedMotion) {
          return (
            <div data-tutorial="Workbench">
              <DragAssemblyPanel
                title="本单装配 · 显卡"
                onFinish={() => dispatch({ type: 'FINISH_BUILD' })}
                onKeyboardMode={() => setKeyboardMode(true)}
              />
            </div>
          )
        }
        return (
          <div className={styles.card} data-tutorial="Workbench">
            <h2>本单装配（键盘模式）</h2>
            {selectedOption ? (
              <>
                <p>方案：{selectedOption.label} · {describeBuild(selectedOption.build)}</p>
                <p>配件成本 ¥{selectedOption.build.cost} · 预计 {selectedOption.build.perf.fps1080} 帧 · 返修率 {Math.round(selectedOption.repairRisk * 100)}%</p>
                <p className={styles.hintLine}>键盘 / 减少动效模式：按所选方案一键完成装配。</p>
              </>
            ) : (
              <p>在 3D 工作台完成装配后点击这里继续。</p>
            )}
            <button className={styles.primary} onClick={() => dispatch({ type: 'FINISH_BUILD' })}>装配完成，进入交付</button>
            {!reducedMotion && <button className={styles.ghost} onClick={() => setKeyboardMode(false)}>切回拖拽模式</button>}
          </div>
        )
      case 'Delivery': {
        const results = selectedOption?.report.results ?? []
        const allPass = results.length ? results.every((r) => r.passed) : true
        return (
          <div className={styles.card} data-tutorial="Delivery">
            <h2>交付验收 · {state.current?.customer.name}</h2>
            {results.length > 0 ? (
              <>
                <ul className={styles.checkList}>
                  {results.map((r) => (
                    <li key={r.id} className={r.passed ? styles.okLine : styles.badLine}>
                      {r.passed ? '✓' : '✗'} {r.label}：要求 {String(r.target)}，实际 {String(r.actual)}
                    </li>
                  ))}
                </ul>
                <p>{allPass ? '全部达标，可以放心交付。' : '有项目没达标，硬交付会翻车。'}</p>
              </>
            ) : (
              <p>检查验收标准后再交付。</p>
            )}
            <div className={styles.row}>
              <button className={styles.primary} onClick={() => deliverPc(false)}>交付</button>
              <button className={styles.danger} onClick={() => deliverPc(true)}>硬交付（翻车）</button>
            </div>
            <p className={styles.hintLine}>方案返修率 {selectedOption ? Math.round(selectedOption.repairRisk * 100) : 0}%：交付后仍可能返修；「硬交付」用于演示翻车收藏。</p>
          </div>
        )
      }
      case 'OrderSettlement': {
        if (repairInfo && lastRepair) {
          return (
            <SettlementOverlay
              success={lastRepair.success}
              profit={lastRepair.profit}
              income={lastRepair.income}
              cost={lastRepair.cost}
              reputationBefore={state.reputation - lastRepair.reputationDelta}
              reputationAfter={state.reputation}
              tip={lastRepair.tip}
              customerReaction={lastRepair.success ? '“换好了，跟新的一样，谢谢师傅。”' : '“屏幕又出问题了，这可不行。”'}
              criteria={lastRepair.criteria}
              recentOrders={state.history}
              onCollect={() => dispatch({ type: 'SETTLE_DONE' })}
              onBack={() => setState({ ...state, phase: 'Workbench' })}
              onViewFlop={() => setShowFlops(true)}
            />
          )
        }
        const quote = currentOrder?.quotedPrice ?? pcQuote
        const results = selectedOption?.report.results ?? []
        const success = results.length ? results.every((r) => r.passed) : true
        const buildCost = selectedOption?.build.cost ?? 5200
        return (
          <SettlementOverlay
            success={success}
            profit={quote + (success ? 120 : 0) - buildCost}
            income={quote}
            cost={buildCost}
            reputationBefore={state.reputation - (success ? 2 : -4)}
            reputationAfter={state.reputation}
            tip={success ? 120 : 0}
            customerReaction={success ? '“帧数够、声音也小，下次还找你。”' : '“这配置不行，得返工。”'}
            criteria={results.map((r) => ({ id: r.id, label: r.label, target: String(r.target), actual: String(r.actual), passed: r.passed }))}
            recentOrders={state.history}
            onCollect={() => dispatch({ type: 'SETTLE_DONE' })}
            onBack={() => setState({ ...state, phase: 'CustomerQueue' })}
            onViewFlop={() => setShowFlops(true)}
          />
        )
      }
      case 'DayEndReport':
        return (
          <ReportScreen
            day={state.day}
            income={state.stats.income}
            cost={state.stats.cost}
            tips={state.stats.tips}
            profit={state.stats.profit}
            reputationBefore={state.reputation - (state.stats.served * 2 - state.stats.failed * 4)}
            reputationAfter={state.reputation}
            served={state.stats.served}
            failed={state.stats.failed}
            events={state.events.map((e) => ({ title: e.title, choice: '已处理', effect: '见当日经营' }))}
            review={state.stats.profit >= 0 ? '今天整体不错，客人反馈稳定。' : '今天亏了，明天注意报价与成本。'}
            recentOrders={state.history}
            nextPreview={'第 ' + (state.day + 1) + ' 天：可能有新事件，固定成本 ¥' + fixedCostsFor(state.day + 1, state.level).total + '。'}
            costs={state.lastCosts}
            arrears={state.arrears}
            lastArrivalDue={state.lastArrivalDue}
            lastArrivalShortfall={state.lastArrivalShortfall}
            teachingDay={isTeachingDay(state.day)}
            milestone={state.milestoneHit}
            onShop={() => dispatch({ type: 'START_SHOPPING' })}
          />
        )
      case 'ShopPhase':
        return (
          <div className={styles.afterHours} data-tutorial="ShopPhase">
            <header className={styles.afterHead}>
              <h2>打烊 · 今日收尾</h2>
              <span className={styles.afterCash}>现金 ¥{state.cash}</span>
            </header>
            <p>库存 {state.stockUnits ?? 0} 件 · 明天固定成本 ¥{fixedCostsFor(state.day + 1, state.level).total}</p>
            <p className={styles.afterHint}>采购 / 闲鱼 / 员工 / 回收 已收进设备：</p>
            <p className={styles.afterHint}>📱 手机（右下角）：采购 · 闲鱼 · 知识本 · 设置</p>
            <p className={styles.afterHint}>💻 电脑（右下角）：采购 · 闲鱼 · 员工 · 回收</p>
            <button className={styles.primary} onClick={() => { setShopMessage(undefined); dispatch({ type: 'NEXT_DAY' }) }}>收工，进入下一天</button>
          </div>
        )
      default:
        return null
    }
  }

  const shopItems = SHOP_ITEMS.map((i) => ({ ...i, owned: state.purchases.includes(i.id) }))
  const buyUpgrade = (id: string, price: number) => {
    if (state.cash < price) { setShopMessage('现金不够，先接单赚钱。'); return }
    if (state.purchases.includes(id)) { setShopMessage('这个已经买过了。'); return }
    setShopMessage('已购买：' + (SHOP_ITEMS.find((i) => i.id === id)?.name ?? id))
    dispatch({ type: 'BUY', id, cost: price })
  }

  const phoneApps: PhoneAppDef[] = [
    {
      id: 'purchase',
      label: '采购',
      icon: '🛒',
      render: () => (
        <PurchaseApp
          day={state.day}
          cash={state.cash}
          inventory={state.inventory}
          inbound={state.inbound}
          purchaseArrears={state.purchaseArrears ?? 0}
          onBuy={(skuId, units, expedite) => dispatch({ type: 'BUY_SKU', skuId, units, expedite })}
          shopItems={shopItems}
          shopMessage={shopMessage}
          onBuyUpgrade={buyUpgrade}
          initialTab={phoneTabParam === 'logistics' ? 'logistics' : phoneTabParam === 'upgrade' ? 'upgrade' : 'goods'}
        />
      ),
    },
    {
      id: 'flea',
      label: '闲鱼',
      icon: '🐟',
      render: () => (
        <FleaMarketPanel
          compact
          flea={state.flea}
          recycleStock={state.recycleStock}
          retailBuyers={state.retailBuyers}
          day={state.day}
          cash={state.cash}
          onList={(unitId, askPrice) => dispatch({ type: 'FLEA_LIST', unitId, askPrice })}
          onPhoto={(listingId) => dispatch({ type: 'FLEA_PHOTO', listingId })}
          onChange={(flea) => dispatch({ type: 'SET_FLEA', flea })}
          onSold={(listingId, income) => dispatch({ type: 'FLEA_SOLD', listingId, income })}
          onRetailSold={(buyerId, unitId, price) => dispatch({ type: 'RETAIL_SOLD', buyerId, unitId, price })}
        />
      ),
    },
    {
      id: 'knowledge',
      label: '知识本',
      icon: '📚',
      render: () => <KnowledgeBook embedded />,
    },
    {
      id: 'settings',
      label: '设置',
      icon: '⚙️',
      render: ({ home }) => <SettingsPanel embedded onClose={home} installPrompt={null} onInstalled={() => {}} />,
    },
  ]

  const computerApps: ComputerAppDef[] = [
    {
      id: 'purchase',
      label: '采购',
      icon: '🛒',
      render: () => (
        <PurchaseApp
          day={state.day}
          cash={state.cash}
          inventory={state.inventory}
          inbound={state.inbound}
          purchaseArrears={state.purchaseArrears ?? 0}
          onBuy={(skuId, units, expedite) => dispatch({ type: 'BUY_SKU', skuId, units, expedite })}
          shopItems={shopItems}
          shopMessage={shopMessage}
          onBuyUpgrade={buyUpgrade}
          initialTab={phoneTabParam === 'logistics' ? 'logistics' : phoneTabParam === 'upgrade' ? 'upgrade' : 'goods'}
        />
      ),
    },
    {
      id: 'flea',
      label: '闲鱼',
      icon: '🐟',
      render: () => (
        <FleaMarketPanel
          flea={state.flea}
          recycleStock={state.recycleStock}
          retailBuyers={state.retailBuyers}
          day={state.day}
          cash={state.cash}
          onList={(unitId, askPrice) => dispatch({ type: 'FLEA_LIST', unitId, askPrice })}
          onPhoto={(listingId) => dispatch({ type: 'FLEA_PHOTO', listingId })}
          onChange={(flea) => dispatch({ type: 'SET_FLEA', flea })}
          onSold={(listingId, income) => dispatch({ type: 'FLEA_SOLD', listingId, income })}
          onRetailSold={(buyerId, unitId, price) => dispatch({ type: 'RETAIL_SOLD', buyerId, unitId, price })}
        />
      ),
    },
    {
      id: 'staff',
      label: '员工',
      icon: '👥',
      render: () => (
        <StaffPanel
          cash={state.cash}
          staff={state.staff}
          day={state.day}
          reputation={state.reputation}
          onHire={(candidateId) => dispatch({ type: 'HIRE', candidateId })}
          onFire={(staffId) => dispatch({ type: 'FIRE', staffId })}
        />
      ),
    },
    {
      id: 'recycle',
      label: '回收',
      icon: '♻️',
      render: () => (
        <div className={styles.computerStack}>
          <TradeInPanel
            cash={state.cash}
            sellers={state.tradeInSellers ?? []}
            blindBoxes={state.blindBoxes ?? []}
            notice={state.tradeInNotice}
            section="all"
            onInspect={(sellerId) => dispatch({ type: 'INSPECT_TRADE_IN', sellerId })}
            onOffer={(sellerId, offer) => dispatch({ type: 'OFFER_TRADE_IN', sellerId, offer })}
            onBuyBlind={(boxId) => dispatch({ type: 'BUY_BLIND_BOX', boxId })}
          />
          <RecyclePanel
            cash={state.cash}
            stock={state.recycleStock}
            parts={state.recycleParts ?? []}
            toolTier={state.purchases.includes('tools') ? 3 : 0}
            notice={state.recycleNotice}
            onBuy={(listingId) => dispatch({ type: 'BUY_USED', listingId })}
            onRefurbish={(unitId) => dispatch({ type: 'REFURBISH', unitId })}
            onSell={(unitId) => dispatch({ type: 'SELL_USED', unitId })}
            onDisassemble={(unitId) => dispatch({ type: 'DISASSEMBLE', unitId, toolTier: state.purchases.includes('tools') ? 3 : 0 })}
            onSellPart={(partId) => dispatch({ type: 'SELL_PART', partId })}
          />
        </div>
      ),
    },
  ]

  return (
    <div className={styles.wrap}>
      <TopBar day={state.day} hour={state.hour} phase={state.phase} queueCount={state.queue.length} cash={state.cash} reputation={state.reputation} />
      <div className={styles.center} data-left-rail={leftRailFor(state.phase) ?? 'none'}>{overlay()}</div>
      <PhoneShell apps={phoneApps} initialOpen={phoneInitialOpen} initialApp={phoneInitialApp} />
      <ComputerShell apps={computerApps} initialOpen={computerInitialOpen} initialApp={computerInitialApp} />
      <CommissionNotes
        commissions={state.commissions ?? []}
        day={state.day}
        onStart={(id) => dispatch({ type: 'START_COMMISSION', id })}
      />
      <TutorialCoach phase={state.phase} enabled={tutorialEnabled} onFinish={finishTutorial} />
      <FlopDrawer records={state.flops ?? []} open={showFlops} onClose={() => setShowFlops(false)} />
    </div>
  )
}
