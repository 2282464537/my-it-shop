import type { DayState } from './dayLoop'
import { DAY_STATE_VERSION, migrateDayState, packDaySave } from './dayMigrations'

const DB_NAME = 'my-it-shop'
const STORE = 'day'
const KEY = 'current'
const VERSION = DAY_STATE_VERSION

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
  const blob = packDaySave(state)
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
  const accept = (blob: unknown): DayState | null => migrateDayState(blob)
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
  return JSON.stringify(packDaySave(state))
}

/** 纯函数：反序列化 + 版本迁移（老存档补齐 phase 3 新增字段） */
export function deserializeDayState(text: string): DayState | null {
  try {
    return migrateDayState(JSON.parse(text))
  } catch {
    return null
  }
}
