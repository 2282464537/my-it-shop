import { useState } from 'react'
import { AcceptancePanel } from '../panels/AcceptancePanel'
import { OrderCard } from '../panels/OrderCard'
import { QuoteDialog } from '../panels/QuoteDialog'
import styles from './PanelLab.module.css'

const criteria = [
  { id: 'fps', label: '1080p 游戏帧数', target: '≥ 100' },
  { id: 'budget', label: '整机预算', target: '≤ ¥8000' },
  { id: 'ssd', label: '固态容量', target: '≥ 1TB' },
]

const costLines = [
  { label: 'CPU  Ryzen 5 7600', amount: 1180 },
  { label: 'GPU  RTX 4070 SUPER', amount: 4299 },
  { label: '主板 B650M', amount: 899 },
  { label: '内存 32GB DDR5', amount: 579 },
  { label: 'SSD 1TB PCIe4', amount: 429 },
]

export function PanelLab() {
  const [quote, setQuote] = useState(7800)
  return (
    <main className={styles.lab}>
      <header className={styles.head}>
        <h1>面板预览 · T5</h1>
        <p>mock 数据 · 仅用于布局与视觉验收 · 无业务逻辑</p>
      </header>
      <div className={styles.grid}>
        <OrderCard
          customer="小林同学"
          kind="学生党 · 游戏整机"
          budget={8000}
          deadlineDays={3}
          requirements={['1080p 高帧率打《瓦罗兰特》', '能同时开着直播', '希望安静一点']}
          criteria={criteria}
        />
        <QuoteDialog
          costLines={costLines}
          partsCost={7386}
          suggestedMin={8500}
          suggestedMax={9990}
          quote={quote}
          onQuoteChange={setQuote}
        />
        <AcceptancePanel
          items={[
            { id: 'fps', label: '1080p 帧数 ≥ 100', passed: true, reason: '实测 128 帧，达标' },
            { id: 'budget', label: '报价 ≤ 预算', passed: true, reason: '报价 7800 在 8000 内' },
            { id: 'ssd', label: '容量 ≥ 1TB', passed: false, reason: '只装了 500GB，需加硬盘' },
          ]}
          payout={7800}
        />
      </div>
      <footer className={styles.foot}>教学模拟 · 非官方 · 参数为估算</footer>
    </main>
  )
}
