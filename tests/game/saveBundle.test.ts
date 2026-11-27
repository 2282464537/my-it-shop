import { describe, expect, it } from 'vitest'
import { parseBundle } from '../../src/game/saveBundle'

const ok = JSON.stringify({
  app: 'my-it-shop',
  bundleVersion: 1,
  exportedAt: '2026-11-27T00:00:00.000Z',
  game: '{"schemaVersion":1}',
  day: { day: 2, phase: 'DayStart' },
})

describe('存档包格式', () => {
  it('合法包能拆出游戏档与日档', () => {
    const parsed = parseBundle(ok)
    expect(parsed?.game).toContain('schemaVersion')
    expect(parsed?.day?.day).toBe(2)
  })

  it('坏 JSON / 错误 app / 高版本拒绝', () => {
    expect(parseBundle('nope')).toBeNull()
    expect(parseBundle(JSON.stringify({ app: 'other', game: 'x', bundleVersion: 1 }))).toBeNull()
    expect(parseBundle(JSON.stringify({ app: 'my-it-shop', game: 'x', bundleVersion: 99 }))).toBeNull()
  })
})
