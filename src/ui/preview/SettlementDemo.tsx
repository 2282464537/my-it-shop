import { CPUS, GPUS, MEMS, MOTHERBOARDS, SSDS } from '../../data/parts'
import { estimatePerf } from '../../sim/perf'
import { evaluateQuote, suggestQuote } from '../../sim/quote'
import { evaluateAcceptance } from '../../sim/acceptance'
import { SettlementOverlay } from '../panels/SettlementOverlay'

const budget = 8000

function buildCase(withGoodSsd: boolean) {
  const cpu = CPUS.find((c) => c.id === 'cpu-r5-7600')!
  const gpu = GPUS.find((g) => g.id === 'gpu-rtx4070s')!
  const mb = MOTHERBOARDS.find((m) => m.id === 'mb-b650m')!
  const mem = MEMS.find((m) => m.id === 'mem-32g-6000')!
  const ssd = SSDS.find((s) => s.id === (withGoodSsd ? 'ssd-1t-pcie4' : 'ssd-1t-pcie4'))!
  const cost = cpu.price + gpu.price + mb.price + mem.price + ssd.price
  const perf = estimatePerf(cpu, gpu, mem)
  const suggestion = suggestQuote({ partsCost: cost, reputation: 52 })
  const quote = Math.min(suggestion.recommended, budget - 200)
  const storageGb = withGoodSsd ? 1000 : 500
  const report = evaluateAcceptance(
    [
      { id: 'fps', label: '1080p 游戏帧数', kind: 'fps1080', target: 100 },
      { id: 'budget', label: '整机预算', kind: 'budget', target: budget },
      { id: 'ssd', label: '固态容量', kind: 'storageGb', target: 1000 },
    ],
    { fps1080: perf.fps1080, fps1440: perf.fps1440, quote, budget, storageGb, formFactor: 'MATX' },
  )
  const q = evaluateQuote(quote, cost)
  const tip = report.passed ? 120 : 0
  const income = report.passed ? quote + tip : Math.round(quote * 0.6)
  const profit = income - cost
  return { cost, quote, income, profit, tip, perf, report, q }
}

const recent = [
  { id: 'o1', customer: '小林同学', amount: 7800, status: 'paid' as const },
  { id: 'o2', customer: '王姐', amount: 5200, status: 'paid' as const },
  { id: 'o3', customer: '阿杰', amount: 0, status: 'failed' as const },
  { id: 'o4', customer: '李老师', amount: 4300, status: 'paid' as const },
  { id: 'o5', customer: '张总', amount: 15800, status: 'paid' as const },
]

export function SettlementDemo() {
  const fail = new URLSearchParams(window.location.search).get('fail') === '1'
  const good = buildCase(true)
  const bad = buildCase(false)
  const v = fail ? bad : good
  const success = v.report.passed
  return (
    <SettlementOverlay
      success={success}
      profit={v.profit}
      income={v.income}
      cost={v.cost}
      reputationBefore={52}
      reputationAfter={success ? 55 : 47}
      tip={v.tip}
      customerReaction={
        success
          ? '“这机器比我想的安静，帧数也够，下次换电脑还找你。”'
          : '“容量只有 500GB，装完游戏就没空间了，得返工加硬盘。”'
      }
      criteria={v.report.results.map((r) => ({
        id: r.id,
        label: r.label,
        target: String(r.target),
        actual: String(r.actual),
        passed: r.passed,
      }))}
      recentOrders={recent}
      onCollect={() => console.log('collect', v.quote, v.profit)}
      onBack={() => console.log('back')}
      onViewFlop={() => console.log('flop')}
    />
  )
}