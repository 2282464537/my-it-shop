import { setTimeout as sleep } from 'node:timers/promises'

const url = process.argv[2] ?? 'http://127.0.0.1:5273/'
const port = Number(process.argv[3] ?? 9222)
const waitMs = Number(process.argv[4] ?? 9000)

const logs = []
const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
const page = list.find((t) => t.type === 'page')
if (!page) { console.error('no page target'); process.exit(2) }
const ws = new WebSocket(page.webSocketDebuggerUrl)
let id = 0
const pending = new Map()
const send = (method, params = {}) => {
  const msgId = ++id
  ws.send(JSON.stringify({ id: msgId, method, params }))
  return new Promise((resolve) => pending.set(msgId, resolve))
}

ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data)
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return }
  if (m.method === 'Runtime.exceptionThrown') {
    const d = m.params.exceptionDetails
    logs.push('EXCEPTION: ' + (d.exception?.description ?? d.text ?? '').slice(0, 900))
  } else if (m.method === 'Runtime.consoleAPICalled') {
    const text = m.params.args.map((a) => a.value ?? a.description ?? a.type).join(' ')
    logs.push(m.params.type.toUpperCase() + ': ' + String(text).slice(0, 700))
  } else if (m.method === 'Log.entryAdded') {
    logs.push('LOG[' + m.params.entry.level + ']: ' + String(m.params.entry.text).slice(0, 500))
  }
}

await new Promise((resolve) => (ws.onopen = resolve))
await send('Runtime.enable')
await send('Log.enable')
await send('Page.enable')
await send('Page.navigate', { url })
await sleep(waitMs)
console.log(logs.length ? logs.slice(0, 40).join('\n---\n') : 'NO CONSOLE OUTPUT')
ws.close()
process.exit(0)
