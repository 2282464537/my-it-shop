/**
 * 手机外壳的纯 UI 状态（T23）。
 *
 * 这里只处理「开 / 关 / 当前 App」这类界面状态：
 * - 不入日存档（DAY_STATE_VERSION 不变），刷新即回到关闭；
 * - 不读任何业务状态（现金 / 库存 / 订单），PhoneShell 只是容器。
 */

export type PhoneAppId = 'purchase' | 'flea' | 'knowledge' | 'settings'

export interface PhoneUiState {
  open: boolean
  /** null = 主屏（App 启动器） */
  app: PhoneAppId | null
}

export const PHONE_APPS: Array<{ id: PhoneAppId; label: string; icon: string }> = [
  { id: 'purchase', label: '采购', icon: '🛒' },
  { id: 'flea', label: '闲鱼', icon: '🐟' },
  { id: 'knowledge', label: '知识本', icon: '📚' },
  { id: 'settings', label: '设置', icon: '⚙️' },
]

export const initialPhoneState: PhoneUiState = { open: false, app: null }

export type PhoneAction =
  | { type: 'OPEN' }
  | { type: 'CLOSE' }
  | { type: 'TOGGLE' }
  | { type: 'OPEN_APP'; app: PhoneAppId }
  | { type: 'HOME' }

export function isPhoneAppId(value: string | null | undefined): value is PhoneAppId {
  return value === 'purchase' || value === 'flea' || value === 'knowledge' || value === 'settings'
}

export function phoneReducer(state: PhoneUiState, action: PhoneAction): PhoneUiState {
  switch (action.type) {
    case 'OPEN':
      return { ...state, open: true }
    case 'CLOSE':
      return { open: false, app: null }
    case 'TOGGLE':
      return state.open ? { open: false, app: null } : { open: true, app: null }
    case 'OPEN_APP':
      return { open: true, app: action.app }
    case 'HOME':
      return { ...state, app: null }
    default:
      return state
  }
}

/** 视口 ≤640px 时手机全屏；否则浮在右下角 */
export function phoneViewportMode(width: number): 'full' | 'floating' {
  return width <= 640 ? 'full' : 'floating'
}
