import { describe, expect, it } from 'vitest'
import { SW_CACHE_NAME, SW_VERSION, isNavigationRequest, shouldUseCacheFirst, swStatusText, updateBannerVisible } from '../../src/pwa/swUpdate'
import { createDayState } from '../../src/game/dayLoop'
import { deserializeDayState, serializeDayState } from '../../src/game/daySaves'

describe('PWA 后台更新提示（T8/T14）', () => {
  it('只有旧页面已有 controller 且新 SW 在 waiting 时才提示刷新', () => {
    expect(updateBannerVisible(true, true)).toBe(true)
    expect(updateBannerVisible(true, false)).toBe(false)
    expect(updateBannerVisible(false, true)).toBe(false)
  })

  it('debug 状态文案能区分首次安装 / 有新版本 / 已就绪', () => {
    expect(swStatusText(false, false)).toContain('首次安装')
    expect(swStatusText(true, true)).toContain('有新版本')
    expect(swStatusText(false, true)).toContain('已就绪')
  })

  it('刷新前后 daySaves 的日状态能完整读回（不丢存档）', () => {
    const state = createDayState(7, 12345, 61, 2)
    state.readCards = ['k-screen']
    state.flops = [{ id: 'f1', day: 6, customer: '王姐', kind: 'pc', reason: '验收未通过', loss: 300, createdAt: 1 }]
    const back = deserializeDayState(serializeDayState(state))
    expect(back).not.toBeNull()
    expect(back!.day).toBe(7)
    expect(back!.cash).toBe(12345)
    expect(back!.readCards).toEqual(['k-screen'])
    expect(back!.flops[0].reason).toBe('验收未通过')
  })

  it('导航请求网络优先，静态资源 cache-first；缓存升到 v3', () => {
    expect(isNavigationRequest('navigate')).toBe(true)
    expect(isNavigationRequest('cors')).toBe(false)
    expect(shouldUseCacheFirst('navigate')).toBe(false)
    expect(shouldUseCacheFirst('script')).toBe(true)
    expect(SW_VERSION).toBe('v3')
    expect(SW_CACHE_NAME).toBe('it-shop-v3')
  })
})
