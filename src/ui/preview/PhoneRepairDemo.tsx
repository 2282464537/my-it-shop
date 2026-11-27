import { useState } from 'react'
import type { RepairOrderInfo, RepairOutcome } from '../../game/phoneRepair'
import { PhoneRepairScreen } from '../game/PhoneRepairScreen'
import styles from './PhoneRepairDemo.module.css'

const DEMO_INFO: RepairOrderInfo = { phoneId: 'phone-x1', grade: 'third', fault: '外屏碎裂' }

export function PhoneRepairDemo() {
  const [result, setResult] = useState<RepairOutcome | null>(null)
  const [runId, setRunId] = useState(0)

  return (
    <div className={styles.wrap}>
      <section className={styles.info}>
        <h2>1B 手机换屏演示</h2>
        <p>三层拆机：后盖 → 排线 → 屏幕。四件工具与四类风险都已接入真实规则。</p>
        <ol>
          <li>右侧选屏幕档位（原装 / 拆机 / 国产），查看报价与利润。</li>
          <li>点「开始拆机」，按顺序逐层拆；每层会按风险掷骰。</li>
          <li>三层完成 → 进入结算；出事故会进翻车收藏。</li>
        </ol>
        <button className={styles.reset} onClick={() => { setResult(null); setRunId((n) => n + 1) }}>重新演示</button>
        {result && (
          <div className={result.success ? styles.okCard : styles.failCard}>
            <h3>{result.success ? '维修成功' : '维修翻车'}</h3>
            <p>收入 ¥{result.income} · 成本 ¥{result.cost} · 利润 <b>{result.profit >= 0 ? '+' : '-'}¥{Math.abs(result.profit)}</b></p>
            <p>耗时 {result.minutes} 分钟 · 评分 {result.score} · 口碑 {result.reputationDelta >= 0 ? '+' : ''}{result.reputationDelta}</p>
          </div>
        )}
      </section>
      <PhoneRepairScreen key={runId} orderId="demo-repair" info={DEMO_INFO} customer="演示顾客" onComplete={(outcome) => setResult(outcome)} />
    </div>
  )
}
