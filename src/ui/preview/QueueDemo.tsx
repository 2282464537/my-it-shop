import { useEffect, useMemo, useState } from 'react'
import type { Customer } from '../../game/orders'
import { generateOrders } from '../../game/orders'
import { CustomerQueue } from '../game/CustomerQueue'
import styles from './QueueDemo.module.css'

export function QueueDemo() {
  const initial = useMemo(() => generateOrders({ day: 2, reputation: 52, seed: 9 }).map((o) => o.customer), [])
  const [queue, setQueue] = useState<Customer[]>(initial)
  const [toast, setToast] = useState('')
  useEffect(() => {
    const timer = setInterval(() => {
      setQueue((q) => {
        const next = q.map((c) => ({ ...c, patience: Math.max(0, c.patience - 4) }))
        const left = next.find((c) => c.patience <= 0)
        if (left) setToast(left.name + ' 等不及离开了')
        return next.filter((c) => c.patience > 0)
      })
    }, 2200)
    return () => clearInterval(timer)
  }, [])
  return (
    <div className={styles.wrap}>
      <CustomerQueue customers={queue} day={2} reputation={52} onPick={() => {}} />
      {toast && <div className={styles.toast}>{toast}</div>}
    </div>
  )
}
