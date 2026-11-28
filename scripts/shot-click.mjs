import { setTimeout as sleep } from 'node:timers/promises'
import { writeFileSync } from 'node:fs'

// 用法：node scripts/shot-click.mjs <url> <out.png> [waitMs] [port] [width] [height] [要点的按钮文案...]
const [url, outPath, waitMsArg, portArg, widthArg, heightArg, ...clicks] = process.argv.slice(2)
const waitMs = Number(waitMsArg ?? 5000)
const port = Number(portArg ?? 9222)
const width = Number(widthArg ?? 1440)
const height = Number(heightArg ?? 900)

const list = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json()
const page = list.find((t) => t.type === 'page' && t.url.includes('127.0.0.1:5273')) ?? list.find((t) => t.type === 'page')
if (!page) { console.error('no page target'); process.exit(2) }
const ws = new WebSocket(page.webSocketDebuggerUrl)
let id = 0
const pending = new Map()
const logs = []
const send = (method, params = {}) => new Promise((resolve) => {
  const msgId = ++id
  pending.set(msgId, resolve)
  ws.send(JSON.stringify({ id: msgId, method, params }))
})
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data)
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return }
  if (m.method === 'Runtime.exceptionThrown') logs.push('EXCEPTION: ' + (m.params.exceptionDetails?.text ?? ''))
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') logs.push('ERROR: ' + m.params.args.map((a) => a.value ?? a.description ?? '').join(' '))
}
await new Promise((resolve) => (ws.onopen = resolve))
await send('Page.bringToFront')
await send('Runtime.enable')
await send('Page.enable')
await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 700 })
await send('Page.navigate', { url })
await sleep(waitMs)

const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  if (r.result?.exceptionDetails) console.error('EVAL ERROR', JSON.stringify(r.result.exceptionDetails).slice(0, 300))
  return r.result?.result?.value
}

for (const text of clicks) {
  const ok = await evaluate(`(() => {
    const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes(${JSON.stringify(text)}) && !x.disabled)
    if (!b) return false
    b.click()
    return true
  })()`)
  console.log('click ' + text + ': ' + ok)
  await sleep(450)
}

const shot = await send('Page.captureScreenshot', { format: 'png' })
writeFileSync(outPath, Buffer.from(shot.result.data, 'base64'))
console.log(logs.length ? logs.slice(0, 10).join('\n---\n') : 'NO ERRORS')
ws.close()
process.exit(0)
