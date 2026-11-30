import { describe, expect, it } from 'vitest'
import { cardForDragError } from '../../src/game/knowledge'

describe('T33 拖拽失误 → 知识卡', () => {
  it('装错槽位映射到 PCIe x16 知识卡', () => {
    const card = cardForDragError('wrong-slot')
    expect(card?.id).toBe('k-pcie-slot')
    expect(card?.headline).toContain('PCIe x16')
  })

  it('没拿工具 / 拿错工具映射到工具选择知识卡', () => {
    expect(cardForDragError('no-tool')?.id).toBe('k-tool-choice')
    expect(cardForDragError('wrong-tool')?.id).toBe('k-tool-choice')
  })

  it('掉在桌面外不弹知识卡（只回原位）', () => {
    expect(cardForDragError('dropped-outside')).toBeUndefined()
  })

  it('新卡有唯一 id 和标题，能进知识本', () => {
    const ids = ['k-pcie-slot', 'k-tool-choice']
    for (const id of ids) {
      const card = cardForDragError(id === 'k-pcie-slot' ? 'wrong-slot' : 'wrong-tool')
      expect(card?.id).toBe(id)
      expect(card?.body.length).toBeGreaterThan(20)
    }
  })
})
