import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles/tokens.css'
import { SW_CACHE_NAME, SW_VERSION, swStatusText, updateBannerVisible } from './pwa/swUpdate'

const root = document.getElementById('root')
if (!root) throw new Error('#root not found')

ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    const debug = new URLSearchParams(window.location.search).get('debug') === '1'
    const badge = document.createElement('div')
    badge.id = 'sw-status'
    badge.style.cssText = 'position:fixed;right:18px;bottom:18px;z-index:80;padding:8px 12px;border-radius:8px;background:rgba(22,25,26,0.92);border:1px solid rgba(231,180,106,0.4);color:#e7b46a;font-size:11px;display:none;'
    document.body.appendChild(badge)
    let waitingWorker: ServiceWorker | null = null
    const show = (waiting: boolean, worker?: ServiceWorker | null) => {
      if (worker !== undefined) waitingWorker = worker
      const hasController = Boolean(navigator.serviceWorker.controller)
      badge.textContent = swStatusText(waiting, hasController) + ' · ' + SW_VERSION + ' · ' + SW_CACHE_NAME + ' · ' + (navigator.onLine ? '在线' : '离线')
      badge.style.display = debug ? 'block' : 'none'
      if (updateBannerVisible(waiting, hasController)) showUpdateBanner()
    }
    const showUpdateBanner = () => {
      if (document.getElementById('sw-update-banner')) return
      const bar = document.createElement('div')
      bar.id = 'sw-update-banner'
      bar.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:90;padding:10px 14px;border-radius:10px;background:#2f3a37;border:1px solid #e7b46a;color:#f1e9dd;font-size:13px;box-shadow:0 8px 30px rgba(0,0,0,.5);'
      const text = document.createElement('span')
      text.textContent = '有新版本，点这里刷新 '
      const button = document.createElement('button')
      button.textContent = '刷新'
      button.style.cssText = 'margin-left:8px;padding:5px 10px;border-radius:6px;border:1px solid #e7b46a;background:rgba(231,180,106,.2);color:#f0d6a8;cursor:pointer;font-size:12px;'
      button.onclick = () => {
        // 通知 waiting 的 SW 接管，再让日循环把当前状态写入存档，等一小会刷新
        waitingWorker?.postMessage({ type: 'SKIP_WAITING' })
        window.dispatchEvent(new Event('it-shop:flush-save'))
        window.setTimeout(() => window.location.reload(), 350)
      }
      bar.appendChild(text)
      bar.appendChild(button)
      document.body.appendChild(bar)
    }
    void navigator.serviceWorker.register('./sw.js').then((reg) => {
      show(Boolean(reg.waiting), reg.waiting)
      reg.addEventListener('updatefound', () => {
        const installing = reg.installing
        if (!installing) return
        installing.addEventListener('statechange', () => {
          if (installing.state === 'installed') show(Boolean(reg.waiting) || Boolean(navigator.serviceWorker.controller), reg.waiting ?? installing)
        })
      })
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        const banner = document.getElementById('sw-update-banner')
        if (banner) banner.remove()
        show(false)
      })
    }).catch(() => {
      if (debug) { badge.textContent = 'SW: 注册失败（离线不可用）'; badge.style.display = 'block' }
    })
  })
}
