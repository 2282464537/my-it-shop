/** 翻车收藏：纯数据 + 上限 + 序列化（可直接塞进日存档） */

export type FlopKind = 'pc' | 'repair'

export interface FlopRecord {
  id: string
  day: number
  customer: string
  kind: FlopKind
  reason: string
  /** 本次损失（正数） */
  loss: number
  createdAt: number
}

export interface MakeFlopInput {
  day: number
  customer: string
  kind: FlopKind
  reason: string
  loss: number
  createdAt?: number
}

export function makeFlop(input: MakeFlopInput): FlopRecord {
  const createdAt = input.createdAt ?? Date.now()
  return {
    id: 'flop-' + input.day + '-' + createdAt.toString(36),
    day: input.day,
    customer: input.customer,
    kind: input.kind,
    reason: input.reason,
    loss: Math.max(0, Math.round(input.loss)),
    createdAt,
  }
}

/** 新的在前，最多 20 条 */
export function addFlop(list: FlopRecord[], record: FlopRecord, limit = 20): FlopRecord[] {
  return [record, ...list].slice(0, limit)
}

export function serializeFlops(list: FlopRecord[]): string {
  return JSON.stringify({ version: 1, flops: list })
}

export function deserializeFlops(text: string): FlopRecord[] {
  try {
    const blob = JSON.parse(text) as { version: number; flops: FlopRecord[] }
    if (blob.version !== 1 || !Array.isArray(blob.flops)) return []
    return blob.flops.filter((f) => f && typeof f.id === 'string' && typeof f.loss === 'number')
  } catch {
    return []
  }
}
