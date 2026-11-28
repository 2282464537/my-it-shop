import { describe, expect, it } from 'vitest'
import { createDayState, dayReducer } from '../../src/game/dayLoop'
import { stageReviewFor } from '../../src/game/story'

const BANNED = ['通关', '关卡', '第 X 关', '解锁下一章']

describe('30 天结局卡（T11）', () => {
  it('三档都能构造，且文案不含关卡化字样', () => {
    const rows = [
      stageReviewFor({ day: 31, totalProfit: 0, reputation: 50 }),
      stageReviewFor({ day: 31, totalProfit: 60000, reputation: 65 }),
      stageReviewFor({ day: 31, totalProfit: 120000, reputation: 85 }),
    ]
    expect(rows.map((r) => r?.tier)).toEqual(['survive', 'known', 'peak'])
    for (const row of rows) {
      expect(row).toBeDefined()
      for (const word of BANNED) {
        expect(row!.title + row!.brief).not.toContain(word)
      }
    }
  })

  it('继续开店：ACK_ENDING 写入 lastEnding 并留在日循环', () => {
    const s = { ...createDayState(31, 12000, 85, 1), totalProfit: 120000 }
    const after = dayReducer(s, { type: 'ACK_ENDING' })
    expect(after.lastEnding?.tier).toBe('peak')
    expect(after.lastEnding?.day).toBe(31)
    expect(after.phase).toBe('DayStart')
  })
})
