import styles from './ShopScreen.module.css'

export interface ShopItem {
  id: string
  name: string
  desc: string
  price: number
  owned: boolean
}

export interface ShopScreenProps {
  cash: number
  items: ShopItem[]
  onBuy: (id: string, price: number) => void
  /** 手机 / 电脑里复用时不需要「进入下一天」按钮 */
  onNextDay?: () => void
  message?: string
  compact?: boolean
}

export function ShopScreen({ cash, items, onBuy, onNextDay, message, compact = false }: ShopScreenProps) {
  return (
    <section className={compact ? styles.panel + ' ' + styles.compact : styles.panel} aria-label="采购与升级" data-tutorial="ShopPhase">
      <header className={styles.head}>
        <h2>采购 / 升级</h2>
        <span className={styles.cash}>现金 ¥{cash}</span>
      </header>
      <ul className={styles.list}>
        {items.map((i) => {
          const afford = cash >= i.price
          return (
            <li key={i.id} className={afford ? styles.item : styles.disabled}>
              <div>
                <p className={styles.name}>{i.name}</p>
                <p className={styles.desc}>{i.desc}</p>
              </div>
              {i.owned ? (
                <span className={styles.owned}>已拥有</span>
              ) : (
                <button className={styles.buy} disabled={!afford} onClick={() => onBuy(i.id, i.price)}>
                  ¥{i.price}
                </button>
              )}
            </li>
          )
        })}
      </ul>
      {message && <p className={styles.msg}>{message}</p>}
      {onNextDay && <button className={styles.primary} onClick={onNextDay}>收工，进入下一天</button>}
    </section>
  )
}
