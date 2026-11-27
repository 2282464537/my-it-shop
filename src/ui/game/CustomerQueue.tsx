import type { Customer } from '../../game/orders'
import { generateOrders } from '../../game/orders'
import styles from './CustomerQueue.module.css'

export interface CustomerQueueProps {
  customers: Customer[]
  day: number
  reputation: number
  onPick: (id: string) => void
}

const TYPE_LABEL: Record<string, string> = {
  student: '学生党', regular: '常客', urgent: '急单', weird: '奇葩要求', enterprise: '企业单',
}

export function CustomerQueue({ customers, day, reputation, onPick }: CustomerQueueProps) {
  const orders = generateOrders({ day, reputation })
  return (
    <section className={styles.panel}>
      <h2>顾客排队</h2>
      <p className={styles.sub}>按耐心与预算挑单，接不完的会流失。</p>
      <ul>
        {customers.map((c, i) => {
          const order = orders[i % orders.length]
          return (
            <li key={c.id}>
              <div>
                <p className={styles.name}>{c.name}</p>
                <p className={styles.meta}>{TYPE_LABEL[c.type]} · 耐心 {c.patience} · 预算 ¥{order.budget}</p>
                <p className={styles.req}>{order.requirements[0]}</p>
              </div>
              <button className={styles.pick} onClick={() => onPick(c.id)}>接待</button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
