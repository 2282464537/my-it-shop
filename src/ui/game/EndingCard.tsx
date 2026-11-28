import type { StageReview } from '../../game/story'
import styles from './EndingCard.module.css'

/** 30 天结局卡：只写店、写人、写街坊；不是关卡结算，点「继续开店」回日循环 */
export function EndingCard({ review, onContinue }: { review: StageReview; onContinue: () => void }) {
  return (
    <section className={styles.card} aria-label="三十天结局">
      <p className={styles.eyebrow}>第 31 天 · 小店小结</p>
      <h2>{review.title}</h2>
      <p className={styles.brief}>{review.brief}</p>
      <p className={styles.motto}>店还开着，明天照样九点开门。</p>
      <button className={styles.primary} onClick={onContinue}>继续开店</button>
    </section>
  )
}
