import type { ShopEvent } from '../../data/events'
import styles from './EventModal.module.css'

export interface EventModalProps {
  event: ShopEvent
  onChoose: (choiceId: string) => void
}

export function EventModal({ event, onChoose }: EventModalProps) {
  return (
    <section className={styles.card} role="dialog" aria-label={event.title} data-tutorial="RandomEvent">
      <span className={styles.tag}>今日事件</span>
      <h2>{event.title}</h2>
      <p>{event.description}</p>
      <div className={styles.choices}>
        {event.choices.map((c) => (
          <button key={c.id} className={styles.choice} onClick={() => onChoose(c.id)}>
            {c.label}
          </button>
        ))}
      </div>
    </section>
  )
}
