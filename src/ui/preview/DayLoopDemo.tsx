import { useMemo, useState } from 'react'
import { rollEvents } from '../../data/events'
import { createDayState, dayReducer, CLOSE_HOUR, OPEN_HOUR, type DayState } from '../../game/dayLoop'
import { generateOrders } from '../../game/orders'
import { CustomerQueue } from '../game/CustomerQueue'
import { EventModal } from '../game/EventModal'
import { TopBar } from '../game/TopBar'
import { SettlementOverlay } from '../panels/SettlementOverlay'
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

export function DayLoopDemo() {
  const [state, setState] = useState<DayState>(() => {
    const step = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('step')
    const base = createDayState(2, 12600, 52, 1)
    if (step === 'event') {
      return { ...base, phase: 'RandomEvent', events: rollEvents({ day: 2, reputation: 52, level: 1, cash: 12600 }, 2 * 977 + 13) }
    }
    if (step === 'queue') {
      return { ...base, phase: 'CustomerQueue', queue: generateOrders({ day: 2, reputation: 52 }).map((o) => o.customer) }
    }
    if (step === 'settle') {
      return { ...base, phase: 'OrderSettlement', stats: { income: 7920, cost: 7386, tips: 120, profit: 654, served: 1, failed: 0 }, reputation: 54 }
    }
    if (step === 'report') {
      return { ...base, phase: 'DayEndReport', hour: 19, stats: { income: 15400, cost: 12100, tips: 220, profit: 3520, served: 2, failed: 0 }, reputation: 54 }
    }
    return base
  })
  const dispatch = (action: Parameters<typeof dayReducer>[1]) => setState((s) => dayReducer(s, action))

  const customers = useMemo(() => {
    const orders = generateOrders({ day: state.day, reputation: state.reputation })
    return orders.map((o) => o.customer)
  }, [state.day, state.reputation])

  const openShop = () => {
    const next = dayReducer(state, { type: 'START_DAY' })
    next.events = rollEvents({ day: next.day, reputation: next.reputation, level: next.level, cash: next.cash }, next.day * 977 + 13)
    next.queue = customers
    setState({ ...next })
  }

  const choose = (choiceId: string) => dispatch({ type: 'RESOLVE_EVENT', choiceId })
  const pick = (id: string) => dispatch({ type: 'PICK_CUSTOMER', customerId: id })
  const nextDay = () => {
    if (state.phase === 'NextDay') openShop()
    else dispatch({ type: 'NEXT_DAY' })
  }

  const overlay = () => {
    switch (state.phase) {
      case 'DayStart':
      case 'NextDay':
        return (
          <div className={styles.card}>
            <h2>{state.phase === 'NextDay' ? '第 ' + (state.day + 1) + ' 天' : '开店准备'}</h2>
            <p>房租 ¥800 · 水电 ¥200 · 库存检查已完成</p>
            <button className={styles.primary} onClick={state.phase === 'NextDay' ? nextDay : openShop}>开门营业</button>
          </div>
        )
      case 'RandomEvent':
        return state.events.length ? <EventModal event={state.events[0]} onChoose={choose} /> : <div className={styles.card}><button onClick={openShop}>生成事件</button></div>
      case 'CustomerQueue':
        return <CustomerQueue customers={state.queue} day={state.day} reputation={state.reputation} onPick={pick} />
      case 'OrderQuote':
        return (
          <div className={styles.card}>
            <h2>报价 · {state.current?.customer.name}</h2>
            <p>配件成本 ¥{PARTS_COST}，建议报价 ¥{Math.round(PARTS_COST * 1.45)}，客户预算 ¥{customers[0]?.patience ? 8000 : 8000}</p>
            <div className={styles.row}>
              <button className={styles.primary} onClick={() => dispatch({ type: 'ACCEPT_ORDER', quote: 7800 })}>按 ¥7800 接单</button>
              <button className={styles.ghost} onClick={() => dispatch({ type: 'REJECT_ORDER' })}>拒单</button>
            </div>
          </div>
        )
      case 'Workbench':
        return (
          <div className={styles.card}>
            <h2>本单装配</h2>
            <p>在 3D 工作台完成装配后点击这里继续。</p>
            <button className={styles.primary} onClick={() => dispatch({ type: 'FINISH_BUILD' })}>装配完成，进入交付</button>
          </div>
        )
      case 'Delivery':
        return (
          <div className={styles.card}>
            <h2>交付验收</h2>
            <p>三条验收标准全部达标？</p>
            <div className={styles.row}>
              <button className={styles.primary} onClick={() => dispatch({ type: 'DELIVER', success: true, income: 7800, cost: PARTS_COST, tip: 120 })}>达标交付</button>
              <button className={styles.danger} onClick={() => dispatch({ type: 'DELIVER', success: false, income: 4680, cost: PARTS_COST, tip: 0 })}>失败返工</button>
            </div>
          </div>
        )
      case 'OrderSettlement': {
        const quote = 7800
        const report = evaluateAcceptance(
          [
            { id: 'fps', label: '1080p 游戏帧数', kind: 'fps1080', target: 100 },
            { id: 'budget', label: '整机预算', kind: 'budget', target: 8000 },
            { id: 'ssd', label: '固态容量', kind: 'storageGb', target: 1000 },
          ],
          { fps1080: PERF.fps1080, fps1440: PERF.fps1440, quote, budget: 8000, storageGb: 1000, formFactor: 'MATX' },
        )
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
            recentOrders={[]}
            onCollect={() => dispatch({ type: 'SETTLE_DONE' })}
            onBack={() => setState({ ...state, phase: 'CustomerQueue' })}
            onViewFlop={() => {}}
          />
        )
      }
      case 'DayEndReport':
        return (
          <div className={styles.card}>
            <h2>第 {state.day} 天 · 打烊日报</h2>
            <ul className={styles.report}>
              <li><span>成交</span><b>{state.stats.served} 单</b></li>
              <li><span>翻车</span><b>{state.stats.failed} 单</b></li>
              <li><span>营收</span><b>¥{state.stats.income}</b></li>
              <li><span>成本</span><b>¥{state.stats.cost}</b></li>
              <li><span>利润</span><b>¥{state.stats.profit}</b></li>
              <li><span>口碑</span><b>{state.reputation}</b></li>
            </ul>
            <button className={styles.primary} onClick={() => dispatch({ type: 'END_SHOPPING' })}>进入采购</button>
          </div>
        )
      case 'ShopPhase':
        return (
          <div className={styles.card}>
            <h2>采购与升级</h2>
            <p>这里接库存、工具、店铺升级（下一段实现）。</p>
            <button className={styles.primary} onClick={() => dispatch({ type: 'NEXT_DAY' })}>收工，进入下一天</button>
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className={styles.wrap}>
      <TopBar day={state.day} hour={state.hour} phase={state.phase} queueCount={state.queue.length} cash={state.cash} reputation={state.reputation} />
      <div className={styles.center}>{overlay()}</div>
    </div>
  )
}