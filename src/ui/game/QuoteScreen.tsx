import { useMemo, useState } from 'react'
import type { Customer, Order } from '../../game/orders'
import { evaluateQuote, suggestQuote } from '../../sim/quote'
import { QuoteDialog } from '../panels/QuoteDialog'
import styles from './QuoteScreen.module.css'

export interface QuoteScreenProps {
  customer: Customer
  order: Order
  partsCost: number
  costLines: { label: string; amount: number }[]
  reputation: number
  onAccept: (quote: number) => void
  onReject: () => void
}

export function QuoteScreen({ customer, order, partsCost, costLines, reputation, onAccept, onReject }: QuoteScreenProps) {
  const suggestion = useMemo(() => suggestQuote({ partsCost, reputation, urgency: order.urgent }), [partsCost, reputation, order.urgent])
  const [quote, setQuote] = useState(Math.min(suggestion.recommended, order.budget))
  const verdict = evaluateQuote(quote, partsCost)
  const overBudget = quote > order.budget
  return (
    <section className={styles.wrap}>
      <div className={styles.customer}>
        <h2>{customer.name}</h2>
        <p className={styles.meta}>{order.requirements[0]} · 预算 ¥{order.budget} · {order.deadlineDays} 天交期{order.urgent ? ' · 急单' : ''}</p>
        {overBudget && <p className={styles.warn}>报价超过客户预算 ¥{quote - order.budget}，可能谈崩</p>}
        {verdict.verdict === 'low' && <p className={styles.warn}>毛利只有 {(verdict.margin * 100).toFixed(0)}%，低于 15% 会亏工钱</p>}
      </div>
      <QuoteDialog
        costLines={costLines}
        partsCost={partsCost}
        suggestedMin={suggestion.min}
        suggestedMax={suggestion.max}
        quote={quote}
        onQuoteChange={setQuote}
        onConfirm={() => onAccept(quote)}
        onCancel={onReject}
      />
    </section>
  )
}
