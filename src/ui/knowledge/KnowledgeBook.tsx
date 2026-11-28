import { useEffect, useState } from 'react'
import { KNOWLEDGE } from '../../data/knowledge'
import { groupCardsByTag, markCardRead } from '../../game/knowledge'
import { createDayState } from '../../game/dayLoop'
import { loadDayState, saveDayState } from '../../game/daySaves'
import styles from './KnowledgeBook.module.css'

/**
 * 知识本（T3b）：13 张卡按标签分组浏览，点开即已读；已读集合存进日存档 readCards。
 */
export function KnowledgeBook({ embedded = false }: { embedded?: boolean } = {}) {
  const [readCards, setReadCards] = useState<string[]>([])
  const [openId, setOpenId] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let alive = true
    void loadDayState().then((saved) => {
      if (!alive) return
      if (saved) setReadCards(saved.readCards ?? [])
      setLoaded(true)
    })
    return () => { alive = false }
  }, [])

  const openCard = (cardId: string) => {
    setOpenId((current) => (current === cardId ? null : cardId))
    if (readCards.includes(cardId)) return
    const next = markCardRead(readCards, cardId)
    setReadCards(next)
    void (async () => {
      const saved = (await loadDayState()) ?? createDayState()
      await saveDayState({ ...saved, readCards: next })
    })()
  }

  const groups = groupCardsByTag()
  const readCount = readCards.length

  return (
    <main className={embedded ? styles.embedded : styles.wrap}>
      <header className={styles.header}>
        <div>
          <h1>知识本</h1>
          <p>{KNOWLEDGE.length} 张卡 · 已读 {readCount}/{KNOWLEDGE.length}</p>
        </div>
        {!embedded && <a className={styles.back} href="?ui=day&tutorial=1">返回游戏</a>}
      </header>
      <p className={styles.intro}>点开一张卡就算读过；已读状态会存进日存档，刷新后仍在。</p>
      {!loaded && <p className={styles.empty}>正在读取存档…</p>}
      {loaded && groups.map((group) => {
        const readInGroup = group.cards.filter((c) => readCards.includes(c.id)).length
        return (
          <section key={group.tag} className={styles.group}>
            <h2>{group.label}<span>{readInGroup}/{group.cards.length}</span></h2>
            <ul>
              {group.cards.map((card) => {
                const isOpen = openId === card.id
                const isRead = readCards.includes(card.id)
                return (
                  <li key={card.id} className={isRead ? styles.read : styles.unread}>
                    <button className={styles.cardHead} onClick={() => openCard(card.id)} aria-expanded={isOpen}>
                      <span className={styles.status}>{isRead ? '✓ 已读' : '● 未读'}</span>
                      <span className={styles.title}>{card.title}</span>
                      <span className={styles.headline}>{card.headline}</span>
                    </button>
                    {isOpen && <p className={styles.body}>{card.body}</p>}
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </main>
  )
}
