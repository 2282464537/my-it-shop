import { useEffect, useMemo, useState } from 'react'
import { rollEvents } from '../../data/events'
import { createDayState, dayReducer, type DayState } from '../../game/dayLoop'
import { generateOrders, type Order } from '../../game/orders'
import { describeBuild, planPcOrder } from '../../game/pcOrder'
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
import styles from './DayLoopDemo.module.css'

const SHOP_ITEMS = [
  { id: 'bench', name: '工作台升级', desc: '装配时间 -10%，容错更高', price: 800 },
  { id: 'tools', name: '工具套装', desc: '解锁精密螺丝刀与吸盘', price: 1200 },
  { id: 'shelf', name: '货架扩容', desc: '库存上限 +4', price: 600 },
  { id: 'stock', name: '备件库存', desc: '常用配件补货，交期 -1 天', price: 500 },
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

  const [state, setState] = useState<DayState>(() => {
    const base = createDayState(1, 12600, 52, 1)
    if (presetStep === 'event') {
      return { ...base, phase: 'RandomEvent', events: rollEvents({ day: 1, reputation: 52, level: 1, cash: 12600 }, 1 * 977 + 13) }
    }
    if (presetStep === 'queue') {
      const qo = generateOrders({ day: 1, reputation: 52 })
      return { ...base, phase: 'CustomerQueue', queue: qo.map((o) => o.customer), queueOrders: qo }
    }
    if (presetStep === 'repair') {
      return { ...base, phase: 'CustomerQueue', queue: [PRESET_REPAIR_ORDER.customer], queueOrders: [PRESET_REPAIR_ORDER] }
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
  const [lastRepair, setLastRepair] = useState<RepairOutcome | null>(null)
  const [showFlops, setShowFlops] = useState(false)
  const [shopMessage, setShopMessage] = useState<string | undefined>(undefined)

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
  const queueOrders = state.queueOrders?.length ? state.queueOrders : orders

  const openShop = () => {
    const recentIds = state.recentEventIds?.length ? state.recentEventIds : state.events.map((e) => e.id)
    const next = dayReducer(state, { type: 'START_DAY' })
    next.events = rollEvents({ day: next.day, reputation: next.reputation, level: next.level, cash: next.cash }, next.day * 977 + 13, recentIds)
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
  const repairInfo = currentOrder?.kind === 'repair' ? currentOrder.repair : undefined
  const pcPlan = currentOrder && currentOrder.kind !== 'repair' ? planPcOrder(currentOrder) : null
  const pcPricing = pcPlan?.pricing ?? { quote: 7540, profit: 2340, affordable: true, note: '演示报价' }
  const pcQuote = pcPricing.quote

  const deliverPc = (success: boolean) => {
    const buildCost = pcPlan?.build?.cost ?? 5200
    dispatch({
      type: 'DELIVER',
      success,
      income: success ? pcQuote : Math.round(pcQuote * 0.6),
      cost: buildCost,
      tip: success ? 120 : 0,
      flopKind: 'pc',
      flopReason: success ? '验收未通过' : '整机验收未通过，返工',
    })
  }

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
          <div className={styles.card} data-tutorial="OrderQuote">
            <h2>报价 · {state.current?.customer.name}</h2>
            {pcPlan?.build ? (
              <>
                <p>推荐配置：{describeBuild(pcPlan.build)}</p>
                <p>配件成本 ¥{pcPlan.build.cost} · 预计 {pcPlan.build.perf.fps1080} 帧 · 建议报价 ¥{pcQuote} · 客户预算 ¥{currentOrder?.budget ?? 8000}</p>
                <p>预计利润 ¥{pcPricing.profit} · 验收 {pcPlan.report.results.filter((r) => r.passed).length}/{pcPlan.report.results.length} 项达标</p>
              </>
            ) : (
              <p className={styles.warnLine}>{pcPlan?.reason ?? pcPricing.note}</p>
            )}
            <p>{pcPlan ? pcPlan.reason : pcPricing.note}</p>
            <div className={styles.row}>
              <button
                className={styles.primary}
                disabled={!pcPlan?.viable}
                onClick={() => dispatch({ type: 'ACCEPT_ORDER', quote: pcQuote })}
              >
                {pcPlan?.viable ? '按 ¥' + pcQuote + ' 接单' : '这单接不了'}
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
            {pcPlan?.build ? (
              <>
                <p>配置：{describeBuild(pcPlan.build)}</p>
                <p>配件成本 ¥{pcPlan.build.cost} · 预计 {pcPlan.build.perf.fps1080} 帧</p>
                <p className={styles.hintLine}>3D 工作台可自由装配；这里按推荐配置直接完成装配。</p>
              </>
            ) : (
              <p>在 3D 工作台完成装配后点击这里继续。</p>
            )}
            <button className={styles.primary} onClick={() => dispatch({ type: 'FINISH_BUILD' })}>装配完成，进入交付</button>
          </div>
        )
      case 'Delivery': {
        const results = pcPlan?.report.results ?? []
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
              <button className={styles.primary} onClick={() => deliverPc(true)}>交付</button>
              <button className={styles.danger} onClick={() => deliverPc(false)}>硬交付（翻车）</button>
            </div>
            <p className={styles.hintLine}>「硬交付」用于演示翻车与翻车收藏，正常请点交付。</p>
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
        const results = pcPlan?.report.results ?? []
        const success = results.length ? results.every((r) => r.passed) : true
        const buildCost = pcPlan?.build?.cost ?? 5200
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
            nextPreview={'第 ' + (state.day + 1) + ' 天：可能有新事件，记得补库存。'}
            onShop={() => dispatch({ type: 'START_SHOPPING' })}
          />
        )
      case 'ShopPhase':
        return (
          <ShopScreen
            cash={state.cash}
            items={SHOP_ITEMS.map((i) => ({ ...i, owned: state.purchases.includes(i.id) }))}
            message={shopMessage}
            onBuy={(id, price) => {
              if (state.cash < price) { setShopMessage('现金不够，先接单赚钱。'); return }
              if (state.purchases.includes(id)) { setShopMessage('这个已经买过了。'); return }
              setShopMessage('已购买：' + (SHOP_ITEMS.find((i) => i.id === id)?.name ?? id))
              dispatch({ type: 'BUY', id, cost: price })
            }}
            onNextDay={() => { setShopMessage(undefined); dispatch({ type: 'NEXT_DAY' }) }}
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
