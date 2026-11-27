import type { Customer, Order } from '../../game/orders'
import styles from './CustomerQueue.module.css'

export interface CustomerQueueProps {
  customers: Customer[]
  /** 与 customers 对齐的真实订单；不传时按 day/reputation 生成（兼容旧演示） */
  orders?: Order[]
  day: number
  reputation: number
  onPick: (id: string) => void
  /** 提前打烊：把剩下的客人留到明天（可选） */
  onCloseShop?: () => void
}

const TYPE_LABEL: Record<string, string> = {
  student: '学生党', regular: '常客', urgent: '急单', weird: '奇葩要求', enterprise: '企业单',
}

const KIND_LABEL: Record<string, string> = {
  office: '办公整机', gaming: '游戏整机', stream: '直播整机', workstation: '工作站', repair: '手机换屏',
}

/** 手机换屏按档位估算报价区间，让玩家在接单前就能判断值不值得做 */
function quoteHint(order: Order): string {
  if (order.kind === 'repair' && order.repair) {
    const price = { genuine: [1299, 1870], pulled: [799, 1200], third: [399, 660] }[order.repair.grade]
    const label = { genuine: '原装', pulled: '拆机', third: '国产' }[order.repair.grade]
    return label + '屏 ¥' + price[0] + '–' + price[1]
  }
  return '整机预算 ¥' + order.budget
}

export function CustomerQueue({ customers, orders: realOrders, day, reputation, onPick, onCloseShop }: CustomerQueueProps) {
  return (
    <section className={styles.panel} data-tutorial="CustomerQueue">
      <div className={styles.head}>
        <h2>顾客排队</h2>
        {onCloseShop && (
          <button className={styles.closeShop} onClick={onCloseShop}>
            提前打烊（{customers.length} 位客人明天再来）
          </button>
        )}
      </div>
      <p className={styles.sub}>按耐心与预算挑单，接不完的会流失。</p>
      <ul>
        {customers.map((c, i) => {
          const order = realOrders?.[i]
          if (!order) return null
          return (
            <li key={c.id} data-kind={order.kind}>
              <div>
                <p className={styles.name}>
                  {c.name}
                  <span className={order.kind === 'repair' ? styles.kindRepair : styles.kindPc}>{KIND_LABEL[order.kind]}</span>
                </p>
                <p className={styles.meta}>{TYPE_LABEL[c.type]} · {quoteHint(order)}</p>
                <div className={styles.patience}>
                  <span className={c.patience < 30 ? styles.low : c.patience < 60 ? styles.mid : styles.high} style={{ width: c.patience + '%' }} />
                </div>
                <p className={styles.meta}>耐心 {c.patience}{c.patience < 30 ? ' · 快流失了' : ''}</p>
                <p className={styles.req}>{order.repair ? '故障：' + order.repair.fault : order.requirements[0]}</p>
              </div>
              <button className={styles.pick} onClick={() => onPick(c.id)}>接待</button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}