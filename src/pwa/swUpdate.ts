/** PWA 更新提示的纯逻辑（便于单测，不依赖浏览器） */
export function updateBannerVisible(waiting: boolean, hasController: boolean): boolean {
  return waiting && hasController
}

export function swStatusText(waiting: boolean, hasController: boolean): string {
  if (!hasController) return 'SW: 首次安装中 / 离线缓存准备中'
  if (waiting) return 'SW: 有新版本等待刷新'
  return 'SW: 已就绪（离线可用）'
}
