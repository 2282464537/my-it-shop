import { setTimeout as sleep } from 'node:timers/promises'
const url = 'http://127.0.0.1:5273/?ui=day&tutorial=0&hud=0&step=start'
const list = await (await fetch('http://127.0.0.1:9222/json/list')).json()
const page = list.find((t) => t.type === 'page' && t.url.includes('127.0.0.1:5273')) ?? list.find((t) => t.type === 'page')
if (!page) { console.error('no page'); process.exit(2) }
const ws = new WebSocket(page.webSocketDebuggerUrl)
let id = 0
const pending = new Map()
const send = (method, params = {}) => new Promise((resolve) => { const mid = ++id; pending.set(mid, resolve); ws.send(JSON.stringify({ id: mid, method, params })) })
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) } }
await new Promise((r) => (ws.onopen = r))
await send('Page.bringToFront'); await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable')
await send('Page.navigate', { url })
await sleep(7000)
const evalv = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.result?.value
const sw = await evalv("navigator.serviceWorker.ready.then((r) => r.active ? r.active.state : 'none').catch((e) => 'error:' + e.message)")
console.log('sw:', sw)
await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 })
await send('Page.reload', { ignoreCache: true })
await sleep(5000)
const state = await evalv("JSON.stringify({ title: document.title, root: document.getElementById('root')?.innerHTML.length || 0, canvas: !!document.querySelector('canvas'), text: document.body.innerText.slice(0, 120) })")
console.log('offline:', state)
await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
ws.close(); process.exit(0)
