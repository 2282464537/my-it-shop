import { useMemo, useState } from 'react'
import type { Customer, Order } from '../../game/orders'
import { evaluateQuote, negotiateQuote, suggestQuote } from '../../sim/quote'
import { QuoteDialog } from '../panels/QuoteDialog'
import styles from './QuoteScreen.module.css'

export interface QuoteScreenProps {
  customer: Customer
  order: Order
  partsCost: number
  costLines: { label: string; amount: number }[]
  reputation: number
  onAccept: (quote: number, reputationDelta: number) => void
  onReject: (reputationDelta: number, message: string) => void
}

export function QuoteScreen({ customer, order, partsCost, costLines, reputation, onAccept, onReject }: QuoteScreenProps) {
  const suggestion = useMemo(() => suggestQuote({ partsCost, reputation, urgency: order.urgent }), [partsCost, reputation, order.urgent])
  const [quote, setQuote] = useState(Math.min(suggestion.recommended, order.budget))
  const [counter, setCounter] = useState<number | null>(null)
  const [message, setMessage] = useState('')
  const verdict = evaluateQuote(quote, partsCost)
  const overBudget = quote > order.budget

  const confirm = () => {
    const result = negotiateQuote({ quote, budget: order.budget, partsCost, reputation, roll: Math.random() })
    if (result.outcome === 'accept') {
      onAccept(quote, result.reputationDelta)
      return
    }
    setMessage(result.message)
    if (result.outcome === 'counter' && result.counterPrice) setCounter(result.counterPrice)
    else onReject(result.reputationDelta, result.message)
  }

  return (
    <section className={styles.wrap}>
      <div className={styles.customer}>
        <h2>{customer.name}</h2>
        <p className={styles.meta}>{order.requirements[0]} · 预算 ¥{order.budget} · {order.deadlineDays} 天交期{order.urgent ? ' · 急单' : ''}</p>
        {overBudget && <p className={styles.warn}>报价超过客户预算 ¥{quote - order.budget}，客户会还价或走人</p>}
        {verdict.verdict === 'low' && <p className={styles.warn}>加价率 {(verdict.markupRate * 100).toFixed(0)}%，低于 15% 会亏工钱</p>}
        {counter !== null && (
          <div className={styles.negotiation}>
            <p>客户还价 ¥{counter}</p>
            <div className={styles.row}>
              <button className={styles.ok} onClick={() => onAccept(counter, 0)}>接受还价</button>
              <button className={styles.no} onClick={() => onReject(-1, '客户嫌你不够爽快，走了。')}>坚持原价</button>
            </div>
          </div>
        )}
        {message && counter === null && <p className={styles.warn}>{message}</p>}
      </div>
      <QuoteDialog
        costLines={costLines}
        partsCost={partsCost}
        suggestedMin={suggestion.min}
        suggestedMax={suggestion.max}
        quote={quote}
        markupRate={verdict.markupRate}
        marginRate={verdict.marginRate}
        onQuoteChange={(v) => { setQuote(v); setCounter(null); setMessage('') }}
        onConfirm={confirm}
        onCancel={() => onReject(-1, '你放弃了这一单。')}
      />
    </section>
  )
}
