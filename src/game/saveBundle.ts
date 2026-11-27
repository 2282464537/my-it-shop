import { exportSave, importSave, resetSave } from './saves'
import { loadDayState, saveDayState } from './daySaves'
import type { DayState } from './dayLoop'

export const BUNDLE_VERSION = 1

export interface SaveBundle {
  app: 'my-it-shop'
  bundleVersion: number
  exportedAt: string
  game: string
  day: DayState | null
}

/** 校验并拆出游戏档 / 日档；坏数据返回 null */
export function parseBundle(text: string): { game: string; day: DayState | null } | null {
  try {
    const parsed = JSON.parse(text) as Partial<SaveBundle>
    if (parsed.app !== 'my-it-shop' || !parsed.game || typeof parsed.game !== 'string') return null
    if (parsed.bundleVersion !== BUNDLE_VERSION) return null
    const day = parsed.day && typeof parsed.day === 'object' && typeof parsed.day.day === 'number' ? (parsed.day as DayState) : null
    return { game: parsed.game, day }
  } catch {
    return null
  }
}

export async function exportBundle(): Promise<string> {
  const day = await loadDayState()
  const blob: SaveBundle = {
    app: 'my-it-shop',
    bundleVersion: BUNDLE_VERSION,
    exportedAt: new Date().toISOString(),
    game: exportSave(),
    day,
  }
  return JSON.stringify(blob, null, 2)
}

export type ImportResult = 'ok' | 'bad-game' | 'bad-bundle'

export async function importBundle(text: string): Promise<ImportResult> {
  const parsed = parseBundle(text)
  if (!parsed) return 'bad-bundle'
  if (!importSave(parsed.game)) return 'bad-game'
  if (parsed.day) await saveDayState(parsed.day)
  return 'ok'
}

/** 清空本游戏的 localStorage 前缀 + IndexedDB，再复位内存状态 */
export async function resetAllSaves(): Promise<void> {
  try {
    await new Promise<void>((resolve) => {
      const req = indexedDB.deleteDatabase('my-it-shop')
      req.onsuccess = () => resolve()
      req.onerror = () => resolve()
      req.onblocked = () => resolve()
    })
  } catch {
    /* ignore */
  }
  try {
    const keys: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key && (key.startsWith('my-it-shop:') || key.startsWith('it-shop:'))) keys.push(key)
    }
    keys.forEach((key) => localStorage.removeItem(key))
  } catch {
    /* ignore */
  }
  resetSave()
}
