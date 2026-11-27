const list = await (await fetch('http://127.0.0.1:9222/json/list')).json()
const page = list.find((t) => t.type === 'page' && t.url.includes('127.0.0.1:5273'))
if (!page) { console.log('no 5273 page; targets:', list.filter(t=>t.type==='page').map(t=>t.url)); process.exit(0) }
console.log('URL:', page.url)
const ws = new WebSocket(page.webSocketDebuggerUrl)
let id = 0
const pend = new Map()
const send = (m, p = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p })) })
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) } }
await new Promise((r) => (ws.onopen = r))
const r = await send('Runtime.evaluate', { expression: 'document.body.innerText.slice(0,700)', returnByValue: true })
console.log('TEXT:\n' + (r.result?.result?.value ?? 'n/a'))
const btns = await send('Runtime.evaluate', { expression: 'JSON.stringify([...document.querySelectorAll("button")].map(b=>b.textContent.trim()+(b.disabled?"(disabled)":"")).slice(0,20))', returnByValue: true })
console.log('BUTTONS:', btns.result?.result?.value)
ws.close()
process.exit(0)
