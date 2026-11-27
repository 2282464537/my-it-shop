import { useEffect, useMemo, useState } from 'react'
import { rollEvents } from '../../data/events'
import { createDayState, dayReducer, CLOSE_HOUR, OPEN_HOUR, type DayState } from '../../game/dayLoop'
import { generateOrders, type Order } from '../../game/orders'
import { pcQuoteFor } from '../../game/pricing'
import { CustomerQueue } from '../game/CustomerQueue'
import { EventModal } from '../game/EventModal'
import { TopBar } from '../game/TopBar'
import { loadDayState, saveDayState } from '../../game/daySaves'
import { SettlementOverlay } from '../panels/SettlementOverlay'
import { ReportScreen } from '../game/ReportScreen'
import { ShopScreen } from '../game/ShopScreen'
import { FlopDrawer } from '../game/FlopDrawer'
import { TutorialCoach } from '../tutorial/TutorialCoach'
import { PhoneRepairScreen } from '../game/PhoneRepairScreen'
import { gradeOptions, repairQuote, riskLabel, type RepairOutcome, type ScreenGrade } from '../../game/phoneRepair'

const SHOP_ITEMS = [
  { id: 'bench', name: '工作台升级', desc: '装配时间 -10%，容错更高', price: 800 },
  { id: 'tools', name: '工具套装', desc: '解锁精密螺丝刀与吸盘', price: 1200 },
  { id: 'shelf', name: '货架扩容', desc: '库存上限 +4', price: 600 },
  { id: 'stock', name: '备件库存', desc: '常用配件补货，交期 -1 天', price: 500 },
]
import { CPUS, GPUS, MEMS, MOTHERBOARDS, SSDS } from '../../data/parts'
import { estimatePerf } from '../../sim/perf'
import { evaluateAcceptance } from '../../sim/acceptance'

const BUILD_PARTS = [
  CPUS.find((p) => p.id === 'cpu-r5-7600')!,
  GPUS.find((p) => p.id === 'gpu-rtx4060')!,
  MOTHERBOARDS.find((p) => p.id === 'mb-b650m')!,
  MEMS.find((p) => p.id === 'mem-16g-6000')!,
  SSDS.find((p) => p.id === 'ssd-1t-pcie4')!,
]
const BUILD_COST = BUILD_PARTS.reduce((s, p) => s + p.price, 0)
const PERF = estimatePerf(BUILD_PARTS[0] as never, BUILD_PARTS[1] as never, BUILD_PARTS[3] as never)
import styles from './DayLoopDemo.module.css'

const PARTS_COST = 5200

/** 演示用固定维修单：走真实报价/拆机/结算规则，不依赖随机队列抽到 repair */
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
  const [state, setState] = useState<DayState>(() => {
    const base = createDayState(1, 12600, 52, 1)
    if (presetStep === 'event') {
      return { ...base, phase: 'RandomEvent', events: rollEvents({ day: 1, reputation: 52, level: 1, cash: 12600 }, 1 * 977 + 13) }
    }
    if (presetStep === 'queue') {
      return { ...base, phase: 'CustomerQueue', queue: generateOrders({ day: 1, reputation: 52 }).map((o) => o.customer) }
    }
    if (presetStep === 'repair') {
      return { ...base, phase: 'CustomerQueue', queue: [PRESET_REPAIR_ORDER.customer] }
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
    if (presetStep === 'shop') {
      return { ...base, phase: 'ShopPhase', clock: 19 * 60, hour: 19, stats: { income: 15400, cost: 12100, tips: 220, profit: 3520, served: 2, failed: 0 }, reputation: 54 }
    }
    if (presetStep === 'report') {
      return { ...base, phase: 'DayEndReport', hour: 19, stats: { income: 15400, cost: 12100, tips: 220, profit: 3520, served: 2, failed: 0 }, reputation: 54 }
    }
    return base
  })
  const [repairGrade, setRepairGrade] = useState<ScreenGrade>('third')
  const [lastRepair, setLastRepair] = useState<RepairOutcome | null>(null)
  const [showFlops, setShowFlops] = useState(false)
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
  const tutorialEnabled = tutorialParam === '1' || (tutorialParam !== '0' && !tutorialDone)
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

  const orders = useMemo(() => {
    if (presetStep === 'repair') return [PRESET_REPAIR_ORDER]
    return generateOrders({ day: state.day, reputation: state.reputation })
  }, [presetStep, state.day, state.reputation])
  const customers = useMemo(() => orders.map((o) => o.customer), [orders])

  const openShop = () => {
    const next = dayReducer(state, { type: 'START_DAY' })
    next.events = rollEvents({ day: next.day, reputation: next.reputation, level: next.level, cash: next.cash }, next.day * 977 + 13)
    next.queue = customers
    setState({ ...next })
  }

  const choose = (choiceId: string) => dispatch({ type: 'RESOLVE_EVENT', choiceId })
  const pick = (id: string) => {
    const order = orders.find((o) => o.customer.id === id)
    if (order?.repair) setRepairGrade(order.repair.grade)
    dispatch({ type: 'PICK_CUSTOMER', customerId: id, order })
  }
  const nextDay = () => {
    if (state.phase === 'NextDay') openShop()
    else dispatch({ type: 'NEXT_DAY' })
  }

  const currentOrder = state.current?.order
  const repairInfo = currentOrder?.kind === 'repair' ? currentOrder.repair : undefined
  const pcPricing = currentOrder
    ? pcQuoteFor({ budget: currentOrder.budget, partsCost: PARTS_COST })
    : { quote: 7540, profit: 2340, affordable: true, note: '演示报价' }
  const pcQuote = pcPricing.quote

  const overlay = () => {
    switch (state.phase) {
      case 'DayStart':
      case 'NextDay':
        return (
          <div className={styles.card} data-tutorial="DayStart">
            <h2>{state.phase === 'NextDay' ? '第 ' + (state.day + 1) + ' 天' : '开店准备'}</h2>
            <p>房租 ¥800 · 水电 ¥200 · 库存检查已完成</p>
            <button className={styles.primary} onClick={state.phase === 'NextDay' ? nextDay : openShop}>开门营业</button>
          </div>
        )
      case 'RandomEvent':
        return state.events.length ? <EventModal event={state.events[0]} onChoose={choose} /> : <div className={styles.card}><button onClick={openShop}>生成事件</button></div>
      case 'CustomerQueue':
        return <CustomerQueue customers={state.queue} orders={orders} day={state.day} reputation={state.reputation} onPick={pick} />
      case 'OrderQuote': {
        if (repairInfo) {
          const options = gradeOptions()
          const q = repairQuote({ grade: repairGrade })
          return (
            <div className={styles.card} data-tutorial="OrderQuote">
              <h2>换屏报价 · {state.current?.customer.name}</h2>
              <p>手机：iPhone 13 · 故障：{repairInfo.fault} · 客户预算 ¥{currentOrder?.budget}</p>
              <div className={styles.gradeRow}>
                {options.map((o) => (
                  <button key={o.grade} className={repairGrade === o.grade ? styles.gradeOn : styles.grade} onClick={() => setRepairGrade(o.grade)}>
                    <b>{o.label}</b>
                    <span>成本 ¥{o.partsCost}</span>
                    <small>报 ¥{o.suggested}</small>
                  </button>
                ))}
              </div>
              <p>配件成本 ¥{q.partsCost} · 工费 ¥{q.labor} · 建议报价 ¥{q.suggested} · 预计利润 ¥{q.profit}{q.suggested > (currentOrder?.budget ?? 0) ? ' · 超出客户预算，选低一档或拒单' : ''}</p>
              <div className={styles.row}>
                <button className={styles.primary} disabled={q.suggested > (currentOrder?.budget ?? 0)} onClick={() => dispatch({ type: 'ACCEPT_ORDER', quote: q.suggested, grade: repairGrade })}>按 ¥{q.suggested} 接单</button>
                <button className={styles.ghost} onClick={() => dispatch({ type: 'REJECT_ORDER' })}>拒单</button>
              </div>
            </div>
          )
        }
        return (
          <div className={styles.card} data-tutorial="OrderQuote">
            <h2>报价 · {state.current?.customer.name}</h2>
            <p>配件成本 ¥{PARTS_COST} · 建议报价 ¥{pcQuote} · 客户预算 ¥{currentOrder?.budget ?? 8000} · 预计利润 ¥{pcPricing.profit}</p>
            <p>{pcPricing.note}</p>
            <div className={styles.row}>
              <button className={styles.primary} disabled={!pcPricing.affordable} onClick={() => dispatch({ type: 'ACCEPT_ORDER', quote: pcQuote })}>按 ¥{pcQuote} 接单</button>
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
        return (
          <div className={styles.card} data-tutorial="Workbench">
            <h2>本单装配</h2>
            <p>在 3D 工作台完成装配后点击这里继续。</p>
            <button className={styles.primary} onClick={() => dispatch({ type: 'FINISH_BUILD' })}>装配完成，进入交付</button>
          </div>
        )
      case 'Delivery':
        return (
          <div className={styles.card} data-tutorial="Delivery">
            <h2>交付验收</h2>
            <p>三条验收标准全部达标？</p>
            <div className={styles.row}>
              <button className={styles.primary} onClick={() => dispatch({ type: 'DELIVER', success: true, income: pcQuote, cost: PARTS_COST, tip: 120, flopKind: 'pc', flopReason: '验收未通过' })}>达标交付</button>
              <button className={styles.danger} onClick={() => dispatch({ type: 'DELIVER', success: false, income: Math.round(pcQuote * 0.6), cost: PARTS_COST, tip: 0, flopKind: 'pc', flopReason: '验收未通过' })}>失败返工</button>
            </div>
          </div>
        )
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
        const criteria = currentOrder?.criteria?.length
          ? currentOrder.criteria
          : [
              { id: 'fps', label: '1080p 游戏帧数', kind: 'fps1080' as const, target: 100 },
              { id: 'budget', label: '整机预算', kind: 'budget' as const, target: 8000 },
              { id: 'ssd', label: '固态容量', kind: 'storageGb' as const, target: 1000 },
            ]
        const report = evaluateAcceptance(criteria, {
          fps1080: PERF.fps1080,
          fps1440: PERF.fps1440,
          quote,
          budget: currentOrder?.budget ?? 8000,
          storageGb: 1000,
          formFactor: 'MATX',
        })
        const success = report.passed
        return (
          <SettlementOverlay
            success={success}
            profit={quote + 120 - BUILD_COST}
            income={quote}
            cost={BUILD_COST}
            reputationBefore={state.reputation - (success ? 2 : -4)}
            reputationAfter={state.reputation}
            tip={success ? 120 : 0}
            customerReaction={success ? '“帧数够、声音也小，下次还找你。”' : '“容量不够，得返工。”'}
            criteria={report.results.map((r) => ({ id: r.id, label: r.label, target: String(r.target), actual: String(r.actual), passed: r.passed }))}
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
            nextPreview={'第 ' + (state.day + 1) + ' 天：可能有新事件，记得补库存。'}
            onShop={() => dispatch({ type: 'END_SHOPPING' })}
          />
        )
      case 'ShopPhase':
        return (
          <ShopScreen
            cash={state.cash}
            items={SHOP_ITEMS.map((i) => ({ ...i, owned: state.purchases.includes(i.id) }))}
            onBuy={(id, price) => dispatch({ type: 'BUY', id, cost: price })}
            onNextDay={() => dispatch({ type: 'NEXT_DAY' })}
          />
        )
      default:
        return null
    }
  }

  return (
    <div className={styles.wrap}>
      <TopBar day={state.day} hour={state.hour} phase={state.phase} queueCount={state.queue.length} cash={state.cash} reputation={state.reputation} />
      <div className={styles.center}>{overlay()}</div>
      <TutorialCoach phase={state.phase} enabled={tutorialEnabled} onFinish={finishTutorial} />
      <FlopDrawer records={state.flops ?? []} open={showFlops} onClose={() => setShowFlops(false)} />
    </div>
  )
}
