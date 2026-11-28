/* 我的IT小铺：离线壳 + 同源运行时缓存（无第三方依赖） */
const CACHE = 'it-shop-v3'
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => {
      // 首次安装直接接管；已有旧版本时进入 waiting，等用户点「刷新」
      if (!self.registration.active) return self.skipWaiting()
    }).catch(() => {
      if (!self.registration.active) return self.skipWaiting()
    }),
  )
})

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return

  // 导航请求：网络优先。html 一旦 cache-first，会永远喂旧版 → 发版对老玩家隐形。
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone()
            caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {})
          }
          return res
        })
        .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html'))),
    )
    return
  }

  // 带 hash 的静态资源继续 cache-first（文件名变则内容变，安全）
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached
      return fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone()
            caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {})
          }
          return res
        })
        .catch(() => new Response('offline', { status: 503, statusText: 'offline' }))
    }),
  )
})
