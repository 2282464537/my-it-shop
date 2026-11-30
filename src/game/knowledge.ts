/**
 * 知识卡选取逻辑（纯函数）
 *
 * 三处入口：
 * 1. 撞规则时（AssemblyPanel 的 RuleIssue）→ cardByCode
 * 2. 翻车时（FlopDrawer）→ pickCardForFlop（关键词优先、避免重复）
 * 3. 每天开门 → dailyCard（确定性轮换，让玩家每天看到一张新卡）
 */
import { KNOWLEDGE, KNOWLEDGE_TAGS, type KnowledgeCard, type KnowledgeTag } from '../data/knowledge'
import type { DragError } from './dragAssembly'

export type { KnowledgeCard }

/** 全部卡（只读） */
export const ALL_CARDS: readonly KnowledgeCard[] = KNOWLEDGE

const DRAG_ERROR_CARDS: Record<DragError, string | null> = {
  'wrong-slot': 'k-pcie-slot',
  'no-tool': 'k-tool-choice',
  'wrong-tool': 'k-tool-choice',
  'dropped-outside': null,
}

/** T32 拖拽错误 → 知识卡 */
export function cardForDragError(error: DragError): KnowledgeCard | undefined {
  const id = DRAG_ERROR_CARDS[error]
  return id ? KNOWLEDGE.find((c) => c.id === id) : undefined
}

/** 规则码 → 卡（没有对应卡时返回 undefined，调用方自己降级） */
export function cardByCode(code: string): KnowledgeCard | undefined {
  return KNOWLEDGE.find((c) => c.codes?.includes(code))
}

/** 覆盖检查：sim 里有哪些规则码还没有卡在讲 */
export function coverageReport(codes: string[]): { covered: string[]; missing: string[] } {
  const covered: string[] = []
  const missing: string[] = []
  for (const code of codes) {
    if (cardByCode(code)) covered.push(code)
    else missing.push(code)
  }
  return { covered, missing }
}

export interface FlopLike {
  kind: 'pc' | 'repair'
  reason: string
}

/**
 * 翻车 → 知识卡：
 * 1. 先按关键词命中（命中最多的那张）
 * 2. 再看 kind 兜底
 * 3. 尽量避免和"已经看过的卡"重复（都看过就允许重复，教学优先于新鲜感）
 */
export function pickCardForFlop(flop: FlopLike, seen: string[] = []): KnowledgeCard | undefined {
  const scoreOf = (card: KnowledgeCard): number => {
    const hits = (card.keywords ?? []).filter((kw) => flop.reason.includes(kw)).length
    const kindHit = card.flopKinds?.includes(flop.kind) ? 1 : 0
    return hits * 2 + kindHit
  }
  const ranked = KNOWLEDGE
    .map((card) => ({ card, score: scoreOf(card) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
  if (ranked.length === 0) return undefined

  const unseen = ranked.find((x) => !seen.includes(x.card.id))
  const chosen = unseen ?? ranked[0]
  return isRepair(flop) && !chosen.card.flopKinds?.includes('repair')
    ? ranked.find((x) => x.card.flopKinds?.includes('repair'))?.card ?? chosen.card
    : chosen.card
}

function isRepair(flop: FlopLike): boolean {
  return flop.kind === 'repair'
}

/** 今日小知识：按天确定性轮换（同一天刷新页面看到的卡不变） */
export function dailyCard(day: number): KnowledgeCard {
  const n = KNOWLEDGE.length
  const idx = ((Math.trunc(day) - 1) % n + n) % n
  return KNOWLEDGE[idx]
}

/** 按标签取一批卡（给知识本用） */
export function cardsByTag(tag: KnowledgeCard['tag']): KnowledgeCard[] {
  return KNOWLEDGE.filter((c) => c.tag === tag)
}

/** 标记一张卡已读（去重，返回新数组） */
export function markCardRead(readCards: string[], cardId: string): string[] {
  return readCards.includes(cardId) ? readCards : [...readCards, cardId]
}

export interface KnowledgeGroup {
  tag: KnowledgeTag
  label: string
  cards: KnowledgeCard[]
}

const TAG_LABELS: Record<KnowledgeTag, string> = {
  compat: '兼容性',
  power: '供电',
  cooling: '散热',
  storage: '存储',
  clearance: '空间',
  repair: '维修',
  business: '经营',
}

/** 知识本分组：按固定标签顺序，13 张卡全部有归属 */
export function groupCardsByTag(): KnowledgeGroup[] {
  return KNOWLEDGE_TAGS.map((tag) => ({ tag, label: TAG_LABELS[tag], cards: cardsByTag(tag) }))
}
