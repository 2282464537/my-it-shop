import { setTimeout as sleep } from 'node:timers/promises'
import { writeFileSync, mkdirSync } from 'node:fs'

const scenario = process.argv[2]
const prefix = process.argv[3]
const outDir = process.argv[4] ?? 'docs/shots/frames'
const port = Number(process.argv[5] ?? 9222)
const base = process.argv[6] ?? 'http://127.0.0.1:5273'
mkdirSync(outDir, { recursive: true })

const URLS = {
  placement: base + '/?ui=placement&view=stage&hud=0&slow=6&cb=gif-placement',
  repair: base + '/?ui=repair&view=stage&hud=0&rig=ok&cb=gif-repair',
  repairbad: base + '/?ui=repair&view=stage&hud=0&rig=bad&cb=gif-repairbad',
  assembly: base + '/?ui=assembly&view=stage&hud=0&slow=5&cb=gif-assembly',
  settings: base + '/?ui=day&tutorial=0&hud=0&cb=settings',
  dayrepair: base + '/?ui=day&step=repair&hud=0&rig=ok&cb=gif-dayrepair',
  dayrepairbad: base + '/?ui=day&step=repair&hud=0&rig=bad&cb=gif-dayrepairbad',
}

const list = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json()
const page = list.find((t) => t.type === 'page' && t.url.includes('127.0.0.1:5273')) ?? list.find((t) => t.type === 'page')
if (!page) { console.error('no page target'); process.exit(2) }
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
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false })
await send('Page.navigate', { url: URLS[scenario] })
await sleep(5500)

const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  if (r.result?.exceptionDetails) console.error('EVAL ERROR', JSON.stringify(r.result.exceptionDetails).slice(0, 400))
  return r.result?.result?.value
}
const clickText = async (text) => evaluate(`(() => {
  const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes(${JSON.stringify(text)}) && !x.disabled)
  if (!b) return false
  b.click()
  return true
})()`)

let frame = 0
const snap = async () => {
  const s = await send('Page.captureScreenshot', { format: 'png' })
  writeFileSync(`${outDir}/${prefix}-${String(frame++).padStart(3, '0')}.png`, Buffer.from(s.result.data, 'base64'))
}
const shoot = async (count, interval) => {
  for (let i = 0; i < count; i++) { await snap(); await sleep(interval) }
}

if (scenario === 'settings') {
  console.log('open:', await clickText('设置'))
  await sleep(600)
  await shoot(2, 100)
} else if (scenario === 'assembly') {
  console.log('select:', await clickText('ASUS B650M 重炮手'))
  await sleep(300)
  console.log('place:', await clickText('放到这里'))
  await shoot(14, 90)
} else if (scenario === 'placement') {
  await shoot(1, 50)
  console.log('click tray:', await clickText('B650M 主板'))
  await shoot(52, 55)
} else if (scenario === 'repair' || scenario === 'repairbad') {
  console.log('start:', await clickText('开始拆机'))
  await sleep(250)
  await shoot(3, 80)
  for (let layer = 0; layer < 3; layer++) {
    console.log('layer', layer, await clickText('拆这层'))
    await sleep(120)
    await shoot(7, 85)
  }
  console.log('finish:', await clickText('完成维修'))
  await sleep(600)
  await shoot(3, 100)
} else if (scenario === 'dayrepairbad') {
  console.log('pick:', await clickText('接待'))
  await sleep(400)
  console.log('accept:', await clickText('按 ¥'))
  await sleep(400)
  console.log('start:', await clickText('开始拆机'))
  await sleep(300)
  for (let layer = 0; layer < 3; layer++) {
    console.log('layer', layer, await clickText('拆这层'))
    await sleep(450)
  }
  console.log('finish:', await clickText('完成维修'))
  await sleep(700)
  await snap()
  console.log('flops:', await clickText('查看翻车收藏'))
  await sleep(400)
  await shoot(2, 100)
} else if (scenario === 'dayrepair') {
  console.log('pick:', await clickText('接待'))
  await sleep(500)
  await snap()
  console.log('accept:', await clickText('按 ¥'))
  await sleep(500)
  await snap()
  console.log('start:', await clickText('开始拆机'))
  await sleep(250)
  for (let layer = 0; layer < 3; layer++) {
    console.log('layer', layer, await clickText('拆这层'))
    await sleep(500)
    await snap()
  }
  console.log('finish:', await clickText('完成维修'))
  await sleep(700)
  await shoot(2, 120)
}
console.log('frames:', frame)
ws.close()
process.exit(0)