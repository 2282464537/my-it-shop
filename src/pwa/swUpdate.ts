/** PWA 更新提示的纯逻辑（便于单测，不依赖浏览器） */
export const SW_VERSION = 'v3'
export const SW_CACHE_NAME = 'it-shop-v3'
export function isNavigationRequest(mode: string): boolean {
  return mode === 'navigate'
}

/** 导航网络优先；带 hash 的静态资源保持 cache-first */
export function shouldUseCacheFirst(mode: string): boolean {
  return mode !== 'navigate'
}

export function updateBannerVisible(waiting: boolean, hasController: boolean): boolean {
  return waiting && hasController
}

export function swStatusText(waiting: boolean, hasController: boolean): string {
  if (!hasController) return 'SW: 首次安装中 / 离线缓存准备中'
  if (waiting) return 'SW: 有新版本等待刷新'
  return 'SW: 已就绪（离线可用）'
}
