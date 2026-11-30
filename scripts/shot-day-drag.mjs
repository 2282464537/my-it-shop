import { setTimeout as sleep } from 'node:timers/promises'
import { writeFileSync } from 'node:fs'

const base = process.argv[2] ?? 'http://127.0.0.1:5180'
const outDir = process.argv[3] ?? 'docs/shots'
const port = Number(process.argv[4] ?? 9333)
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
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false })
const evalv = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  if (r.result?.exceptionDetails) errors.push('EVAL: ' + (r.result.exceptionDetails.text ?? 'exception'))
  return r.result?.result?.value
}
const has = async (t) => evalv('document.body.innerText.includes(' + JSON.stringify(t) + ')')
const clickText = async (t) => evalv(`(() => { const b = [...document.querySelectorAll('button')].find((x) => (x.textContent ?? '').includes(${JSON.stringify(t)}) && !x.disabled); if (!b) return false; b.click(); return true })()`)
const finishDisabled = async () => evalv(`(() => { const b = [...document.querySelectorAll('button')].find((x) => (x.textContent ?? '').includes('装配完成，进入交付')); return b ? b.disabled : null })()`)
const shot = async (name) => {
  const s = await send('Page.captureScreenshot', { format: 'png' })
  writeFileSync(outDir + '/' + name, Buffer.from(s.result.data, 'base64'))
  console.log('shot', name)
}
const mouse = async (type, x, y, buttons = 0) => send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', buttons, clickCount: type === 'mousePressed' ? 1 : 0 })
const drag = async (from, to) => {
  await mouse('mouseMoved', from[0], from[1])
  await mouse('mousePressed', from[0], from[1], 1)
  await sleep(220)
  for (let i = 1; i <= 14; i++) {
    await mouse('mouseMoved', from[0] + (to[0] - from[0]) * i / 14, from[1] + (to[1] - from[1]) * i / 14, 1)
    await sleep(35)
  }
  await mouse('mouseReleased', to[0], to[1], 0)
  await sleep(700)
}
const origin = new URL(base).origin
await send('Page.navigate', { url: 'about:blank' })
await sleep(300)
await send('Storage.clearDataForOrigin', { origin, storageTypes: 'all' })
await send('Page.navigate', { url: base + '/?ui=day&tutorial=0&hud=0&step=workbench' })
await sleep(6500)
console.log('gate disabled:', await finishDisabled())
await shot('b8-day-gate.png')

// day 视图坐标：右墙托盘 → 机箱金色 PCIe 槽
await drag([1170, 460], [640, 495])
console.log('snapped:', await has('显卡已到位'))
console.log('select tool:', await clickText('十字螺丝刀'))
await sleep(200)
console.log('screw:', await clickText('拧螺丝'))
await sleep(900)
console.log('ready:', await has('显卡已装好'))
console.log('done button disabled:', await finishDisabled())
await shot('b8-day-done.png')
console.log(errors.length ? '--- errors ---\n' + errors.slice(0, 8).join('\n') : 'NO BROWSER ERRORS')
ws.close()
process.exit(0)
