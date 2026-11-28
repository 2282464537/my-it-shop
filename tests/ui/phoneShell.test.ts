import { describe, expect, it } from 'vitest'
import {
  PHONE_APPS,
  initialPhoneState,
  isPhoneAppId,
  phoneReducer,
  phoneViewportMode,
  type PhoneUiState,
} from '../../src/ui/phone/phoneState'

describe('手机外壳 UI 状态（T23）', () => {
  it('默认关闭；TOGGLE 打开再点收起', () => {
    expect(initialPhoneState.open).toBe(false)
    const opened = phoneReducer(initialPhoneState, { type: 'TOGGLE' })
    expect(opened).toEqual({ open: true, app: null })
    expect(phoneReducer(opened, { type: 'TOGGLE' })).toEqual({ open: false, app: null })
  })

  it('主屏 4 个 App：采购 / 闲鱼 / 知识本 / 设置', () => {
    expect(PHONE_APPS.map((a) => a.id)).toEqual(['purchase', 'flea', 'knowledge', 'settings'])
    expect(PHONE_APPS.map((a) => a.label)).toEqual(['采购', '闲鱼', '知识本', '设置'])
  })

  it('点图标进入 App，返回主屏后手机仍打开', () => {
    const opened = phoneReducer(initialPhoneState, { type: 'OPEN' })
    const app = phoneReducer(opened, { type: 'OPEN_APP', app: 'flea' })
    expect(app).toEqual({ open: true, app: 'flea' })
    const home = phoneReducer(app, { type: 'HOME' })
    expect(home).toEqual({ open: true, app: null })
  })

  it('Esc / 关闭按钮回到关闭，且清空当前 App', () => {
    const app: PhoneUiState = { open: true, app: 'settings' }
    expect(phoneReducer(app, { type: 'CLOSE' })).toEqual({ open: false, app: null })
  })

  it('≤640px 全屏，>640px 浮窗', () => {
    expect(phoneViewportMode(390)).toBe('full')
    expect(phoneViewportMode(640)).toBe('full')
    expect(phoneViewportMode(641)).toBe('floating')
    expect(phoneViewportMode(1440)).toBe('floating')
  })

  it('URL 里的 phone App 参数只接受合法 id（防止截图参数注入）', () => {
    expect(isPhoneAppId('purchase')).toBe(true)
    expect(isPhoneAppId('flea')).toBe(true)
    expect(isPhoneAppId('knowledge')).toBe(true)
    expect(isPhoneAppId('settings')).toBe(true)
    expect(isPhoneAppId('1')).toBe(false)
    expect(isPhoneAppId('evil')).toBe(false)
    expect(isPhoneAppId(null)).toBe(false)
  })
})
