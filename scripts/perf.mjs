import { setTimeout as sleep } from 'node:timers/promises'

const url = process.argv[2]
const port = Number(process.argv[3] ?? 9222)
const warmMs = Number(process.argv[4] ?? 5000)
const samples = Number(process.argv[5] ?? 10)

const list = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json()
const page = list.find((t) => t.type === 'page' && t.url.includes('127.0.0.1:5273')) ?? list.find((t) => t.type === 'page')
if (!page) { console.error('no page'); process.exit(2) }
const ws = new WebSocket(page.webSocketDebuggerUrl)
let id = 0
const pending = new Map()
const send = (method, params = {}) => new Promise((resolve) => {
  const msgId = ++id
  pending.set(msgId, resolve)
  ws.send(JSON.stringify({ id: msgId, method, params }))
})
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data)
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) }
}
await new Promise((resolve) => (ws.onopen = resolve))
await send('Page.bringToFront')
await send('Runtime.enable')
await send('Page.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 900, deviceScaleFactor: 1, mobile: false })
await send('Page.navigate', { url })
await sleep(warmMs)

const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  return r.result?.result?.value
}
const renderer = await evaluate("(() => { const c=document.createElement('canvas'); const gl=c.getContext('webgl2')||c.getContext('webgl'); if(!gl) return 'no-webgl'; const e=gl.getExtension('WEBGL_debug_renderer_info'); return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'masked' })()")
const rows = []
for (let i = 0; i < samples; i++) {
  const v = await evaluate("(() => { const f=document.querySelector('[class*=fpsValue]')?.textContent; const s=document.querySelector('[class*=fpsStats]')?.textContent; return f+'|'+(s||'') })()")
  const [fps, stats] = String(v || '').split('|')
  rows.push({ fps: Number(fps), stats })
  await sleep(1000)
}
const values = rows.map((r) => r.fps).filter((n) => Number.isFinite(n) && n > 0)
const min = Math.min(...values)
const max = Math.max(...values)
const avg = Math.round(values.reduce((a, b) => a + b, 0) / values.length)
console.log(JSON.stringify({ url, renderer, samples: values.length, min, avg, max, stats: rows.at(-1)?.stats, rows }, null, 2))
ws.close()
process.exit(0)
