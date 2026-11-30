import { setTimeout as sleep } from 'node:timers/promises'
import { writeFileSync } from 'node:fs'

// 用法：node scripts/shot-url.mjs <url> <out.png> [width] [height] [waitMs] [port]
const [url, out, widthArg, heightArg, waitArg, portArg] = process.argv.slice(2)
const width = Number(widthArg ?? 1280)
const height = Number(heightArg ?? 900)
const waitMs = Number(waitArg ?? 6000)
const port = Number(portArg ?? 9333)

const target = await (await fetch('http://127.0.0.1:' + port + '/json/new?' + encodeURIComponent('about:blank'), { method: 'PUT' })).json()
const ws = new WebSocket(target.webSocketDebuggerUrl)
let id = 0
const pending = new Map()
const errors = []
const send = (method, params = {}) => new Promise((resolve) => {
  const msgId = ++id
  pending.set(msgId, resolve)
  ws.send(JSON.stringify({ id: msgId, method, params }))
})
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data)
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return }
  if (m.method === 'Runtime.exceptionThrown') errors.push('EXCEPTION: ' + (m.params.exceptionDetails?.text ?? ''))
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push('ERROR: ' + m.params.args.map((a) => a.value ?? a.description ?? '').join(' '))
}
await new Promise((resolve) => (ws.onopen = resolve))
await send('Page.enable')
await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
await send('Page.navigate', { url })
await sleep(waitMs)
const evalv = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  if (r.result?.exceptionDetails) errors.push('EVAL: ' + (r.result.exceptionDetails.text ?? 'exception'))
  return r.result?.result?.value
}
const text = await evalv('document.body.innerText.slice(0, 1600)')
const shot = await send('Page.captureScreenshot', { format: 'png' })
writeFileSync(out, Buffer.from(shot.result.data, 'base64'))
console.log('shot ' + out)
console.log('--- body ---')
console.log(text)
console.log(errors.length ? '--- errors ---\n' + errors.slice(0, 8).join('\n') : 'NO BROWSER ERRORS')
ws.close()
process.exit(0)
