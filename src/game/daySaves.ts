import type { DayState } from './dayLoop'

const DB_NAME = 'my-it-shop'
const STORE = 'day'
const KEY = 'current'
const VERSION = 1

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE)
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

/** 保存日循环状态（含 clock/queue/history/purchases） */
export async function saveDayState(state: DayState): Promise<'idb' | 'local' | 'none'> {
  const blob = { version: VERSION, savedAt: Date.now(), state }
  try {
    const db = await openDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite')
      tx.objectStore(STORE).put(blob, KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
    db.close()
    return 'idb'
  } catch {
    try {
      localStorage.setItem(DB_NAME + ':day', JSON.stringify(blob))
      return 'local'
    } catch {
      return 'none'
    }
  }
}

/** 读取并做版本校验；失败返回 null */
export async function loadDayState(): Promise<DayState | null> {
  const accept = (blob: unknown): DayState | null => {
    if (!blob || typeof blob !== 'object') return null
    const b = blob as { version: number; state: DayState }
    if (b.version !== VERSION || !b.state || typeof b.state.day !== 'number') return null
    return { ...b.state, flops: Array.isArray(b.state.flops) ? b.state.flops : [], queueOrders: Array.isArray(b.state.queueOrders) ? b.state.queueOrders : [], recentEventIds: Array.isArray(b.state.recentEventIds) ? b.state.recentEventIds : [] }
  }
  try {
    const db = await openDb()
    const value = await new Promise<unknown>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly')
      const req = tx.objectStore(STORE).get(KEY)
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
    db.close()
    const state = accept(value)
    if (state) return state
  } catch {}
  try {
    const raw = localStorage.getItem(DB_NAME + ':day')
    return raw ? accept(JSON.parse(raw)) : null
  } catch {
    return null
  }
}
/** 纯函数：日状态序列化（Vitest 可用，不依赖 IndexedDB） */
export function serializeDayState(state: DayState): string {
  return JSON.stringify({ version: VERSION, savedAt: Date.now(), state })
}

/** 纯函数：反序列化 + 版本校验 */
export function deserializeDayState(text: string): DayState | null {
  try {
    const blob = JSON.parse(text) as { version: number; state: DayState }
    if (blob.version !== VERSION || !blob.state || typeof blob.state.day !== 'number') return null
    return { ...blob.state, flops: Array.isArray(blob.state.flops) ? blob.state.flops : [], queueOrders: Array.isArray(blob.state.queueOrders) ? blob.state.queueOrders : [], recentEventIds: Array.isArray(blob.state.recentEventIds) ? blob.state.recentEventIds : [] }
  } catch {
    return null
  }
}
