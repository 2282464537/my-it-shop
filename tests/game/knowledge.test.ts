import { describe, expect, it } from 'vitest'
import { KNOWLEDGE, KNOWLEDGE_TAGS, type KnowledgeCard } from '../../src/data/knowledge'
import { cardByCode, cardsByTag, coverageReport, dailyCard, groupCardsByTag, markCardRead, pickCardForFlop } from '../../src/game/knowledge'

/** sim 目录里真实存在的规则码（17 个） */
const RULE_CODES = [
  'SOCKET_MISMATCH', 'PCIE_ADAPTER_REQUIRED', 'PCIE_CONNECTOR_MISSING', 'PCIE_8PIN_INSUFFICIENT',
  'PSU_UNDERPOWER', 'PSU_TIGHT', 'COOLER_TOO_TALL', 'COOLER_TIGHT', 'GPU_TOO_LONG', 'GPU_TIGHT',
  'MEM_DDR_MISMATCH', 'MEM_OVERCLOCK_LIMIT', 'M2_SLOTS_INSUFFICIENT', 'PCIE_DOWNGRADE',
  'FORM_FACTOR_MISMATCH', 'COOLER_TDP_INSUFFICIENT', 'COOLER_TDP_TIGHT',
]

const allText = (c: KnowledgeCard) => c.title + c.headline + c.body

describe('知识卡', () => {
  it('卡池自洽：id 与标题唯一、标签合法、正文够讲清楚', () => {
    expect(KNOWLEDGE.length).toBeGreaterThanOrEqual(10)
    expect(new Set(KNOWLEDGE.map((c) => c.id)).size).toBe(KNOWLEDGE.length)
    expect(new Set(KNOWLEDGE.map((c) => c.title)).size).toBe(KNOWLEDGE.length)
    for (const card of KNOWLEDGE) {
      expect(KNOWLEDGE_TAGS.includes(card.tag)).toBe(true)
      expect(card.headline.length).toBeGreaterThanOrEqual(8)
      expect(card.body.length).toBeGreaterThanOrEqual(30)
    }
  })

  it('sim 里的 17 个规则码全部有卡在讲，没有漏网', () => {
    const { covered, missing } = coverageReport(RULE_CODES)
    expect(missing).toEqual([])
    expect(covered.length).toBe(RULE_CODES.length)
    // 反过来：卡里 tie 的 code 必须真实存在（防止写错码）
    for (const card of KNOWLEDGE) {
      for (const code of card.codes ?? []) expect(RULE_CODES).toContain(code)
    }
  })

  it('查码：认识的码能查到卡，不认识的码返回 undefined', () => {
    expect(cardByCode('SOCKET_MISMATCH')?.id).toBe('k-socket')
    expect(cardByCode('PCIE_ADAPTER_REQUIRED')?.id).toBe('k-12vhpwr')
    expect(cardByCode('NOT_A_REAL_CODE')).toBeUndefined()
  })

  it('翻车挑卡：关键词优先，看的卡不重复，repair 优先给换屏卡', () => {
    const screen = pickCardForFlop({ kind: 'repair', reason: '换屏事故：屏幕排线拉断' })
    expect(screen?.id).toBe('k-screen')

    const acceptance = pickCardForFlop({ kind: 'pc', reason: '整机验收未通过，返工' })
    expect(acceptance?.id).toBe('k-acceptance')

    // 已看过换屏卡时，repair 翻车仍然给换屏卡（教学优先于新鲜感）
    const again = pickCardForFlop({ kind: 'repair', reason: '换屏返工' }, ['k-screen'])
    expect(again?.id).toBe('k-screen')

    // 没有关键词但 kind 是 pc：兜底给「验收标准」这张
    const fallback = pickCardForFlop({ kind: 'pc', reason: '客户不满意' })
    expect(fallback?.id).toBe('k-acceptance')
  })

  it('今日小知识按天确定性轮换：同一天刷新不变，连续天数不重复到卡池边界', () => {
    expect(dailyCard(3).id).toBe(dailyCard(3).id)
    const ids = new Set<string>()
    for (let d = 1; d <= KNOWLEDGE.length; d++) ids.add(dailyCard(d).id)
    expect(ids.size).toBe(KNOWLEDGE.length)
    // 第 0 天、负数天也不崩
    expect(dailyCard(0)).toBeDefined()
    expect(dailyCard(-1)).toBeDefined()
  })

  it('知识本按标签分组：13 张卡全部有归属，顺序固定', () => {
    const groups = groupCardsByTag()
    expect(groups.map((g) => g.tag)).toEqual(KNOWLEDGE_TAGS)
    expect(groups.reduce((n, g) => n + g.cards.length, 0)).toBe(KNOWLEDGE.length)
    expect(KNOWLEDGE.length).toBe(15) // T33 新增 k-pcie-slot / k-tool-choice
    for (const group of groups) {
      expect(group.cards.length).toBeGreaterThan(0)
      expect(group.cards.every((c) => c.tag === group.tag)).toBe(true)
    }
  })

  it('已读标记去重：重复点同一张卡不会重复计数', () => {
    const once = markCardRead([], 'k-screen')
    expect(once).toEqual(['k-screen'])
    expect(markCardRead(once, 'k-screen')).toEqual(['k-screen'])
    expect(markCardRead(once, 'k-acceptance')).toEqual(['k-screen', 'k-acceptance'])
  })

  it('换屏翻车后能取到换屏知识卡（T3a）', () => {
    const card = pickCardForFlop({ kind: 'repair', reason: '换屏事故：排线撕裂' })
    expect(card?.id).toBe('k-screen')
    expect(card?.flopKinds).toContain('repair')
  })

  it('按标签取卡', () => {
    expect(cardsByTag('power').length).toBeGreaterThanOrEqual(2)
    for (const c of cardsByTag('cooling')) expect(c.tag).toBe('cooling')
  })

  it('文案守边界：不写真实漏洞利用/固件下载/绕过锁，也不出现关卡/通关', () => {
    const banned = ['漏洞利用', '固件下载', '绕过锁', 'CVE-', '通关', '关卡']
    for (const card of KNOWLEDGE) {
      for (const word of banned) expect(allText(card)).not.toContain(word)
    }
  })
})
