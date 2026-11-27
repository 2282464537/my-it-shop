import { describe, expect, it } from 'vitest'
import { addFlop, deserializeFlops, makeFlop, serializeFlops } from '../../src/game/flops'

describe('翻车收藏', () => {
  it('新记录在前且最多 20 条', () => {
    let list = [] as ReturnType<typeof makeFlop>[]
    for (let i = 0; i < 25; i++) {
      list = addFlop(list, makeFlop({ day: i + 1, customer: '顾客' + i, kind: 'repair', reason: '屏碎', loss: 100 + i, createdAt: 1000 + i }))
    }
    expect(list).toHaveLength(20)
    expect(list[0].day).toBe(25)
    expect(list[19].day).toBe(6)
  })

  it('损失取整且不为负', () => {
    const f = makeFlop({ day: 1, customer: 'A', kind: 'pc', reason: '退货', loss: -50 })
    expect(f.loss).toBe(0)
  })

  it('序列化往返一致，坏数据返回空', () => {
    const one = makeFlop({ day: 2, customer: 'B', kind: 'repair', reason: '排线撕裂', loss: 120, createdAt: 123 })
    const text = serializeFlops([one])
    expect(deserializeFlops(text)).toEqual([one])
    expect(deserializeFlops('oops')).toEqual([])
  })
})
