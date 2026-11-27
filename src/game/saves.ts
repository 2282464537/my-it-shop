import { initialGameState, useGameStore, type GameState } from './store'

const DB_NAME = 'my-it-shop'
const STORE = 'saves'
const KEY = 'current'
const SCHEMA_VERSION = 1

export interface SaveBlob {
  schemaVersion: number
  savedAt: number
  state: Partial<GameState>
}

/** 可持久化字段（函数不存） */
function snapshot(): Partial<GameState> {
  const s = useGameStore.getState()
  return {
    schemaVersion: SCHEMA_VERSION,
    day: s.day,
    cash: s.cash,
    reputation: s.reputation,
    level: s.level,
    upgrades: s.upgrades,
    tutorial: s.tutorial,
    ordersToday: s.ordersToday,
    ordersLimit: s.ordersLimit,
  }
}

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

/** 存档：IndexedDB 主，localStorage 兜底；均不可用时静默失败 */
export async function saveGame(): Promise<'idb' | 'local' | 'none'> {
  const blob: SaveBlob = { schemaVersion: SCHEMA_VERSION, savedAt: Date.now(), state: snapshot() }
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
      localStorage.setItem(DB_NAME + ':' + KEY, JSON.stringify(blob))
      return 'local'
    } catch {
      return 'none'
    }
  }
}

/** 读取存档并迁移到当前 schema；失败返回 null */
export async function loadGame(): Promise<Partial<GameState> | null> {
  const migrate = (blob: unknown): Partial<GameState> | null => {
    if (!blob || typeof blob !== 'object') return null
    const b = blob as SaveBlob
    if (typeof b.schemaVersion !== 'number' || !b.state) return null
    if (b.schemaVersion > SCHEMA_VERSION) return null
    return b.state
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
    const state = migrate(value)
    if (state) return state
  } catch {
    /* fall through to localStorage */
  }
  try {
    const raw = localStorage.getItem(DB_NAME + ':' + KEY)
    if (!raw) return null
    return migrate(JSON.parse(raw))
  } catch {
    return null
  }
}

/** 导出存档为可下载文本 */
export function exportSave(): string {
  return JSON.stringify({ schemaVersion: SCHEMA_VERSION, savedAt: Date.now(), state: snapshot() }, null, 2)
}

/** 导入 JSON 文本，成功返回 true */
export function importSave(text: string): boolean {
  try {
    const parsed = JSON.parse(text)
    const b = parsed as SaveBlob
    if (typeof b.schemaVersion !== 'number' || !b.state) return false
    if (b.schemaVersion > SCHEMA_VERSION) return false
    useGameStore.getState().restore(b.state)
    return true
  } catch {
    return false
  }
}

/** 新档 */
export function resetSave() {
  useGameStore.getState().restore(initialGameState)
}
