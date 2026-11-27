import { setTimeout as sleep } from 'node:timers/promises'
import { writeFileSync } from 'node:fs'

const url = process.argv[2]
const outPath = process.argv[3]
const waitMs = Number(process.argv[4] ?? 6000)
const port = Number(process.argv[5] ?? 9222)
const width = Number(process.argv[6] ?? 1600)
const height = Number(process.argv[7] ?? 900)

const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
const page = list.find((t) => t.type === 'page' && t.url.includes('127.0.0.1:5273')) ?? list.find((t) => t.type === 'page')
if (!page) { console.error('no page target'); process.exit(2) }

const ws = new WebSocket(page.webSocketDebuggerUrl)
let id = 0
const pending = new Map()
const logs = []
const send = (method, params = {}) =>
  new Promise((resolve) => {
    const msgId = ++id
    pending.set(msgId, resolve)
    ws.send(JSON.stringify({ id: msgId, method, params }))
  })

ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data)
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return }
  if (m.method === 'Runtime.exceptionThrown') {
    const d = m.params.exceptionDetails
    logs.push('EXCEPTION: ' + (d.exception?.description ?? d.text ?? '').slice(0, 1000))
  } else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
    logs.push('ERROR: ' + m.params.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 600))
  }
}

await new Promise((resolve) => (ws.onopen = resolve))
await send('Page.bringToFront')
await send('Runtime.enable')
await send('Page.enable')
await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 700 })
await send('Page.navigate', { url })
await sleep(waitMs)

const evalRes = await send('Runtime.evaluate', {
  expression: `(() => {
    const c = document.querySelector('canvas')
    const fps = document.querySelector('[class*=fpsValue]')
    return JSON.stringify({
      canvas: c ? [c.width, c.height] : null,
      fps: fps ? fps.textContent : null,
      stats: document.querySelector('[class*=fpsStats]')?.textContent ?? null,
      renderer: (() => {
        const c = document.createElement('canvas')
        const gl = c.getContext('webgl2') || c.getContext('webgl')
        if (!gl) return 'no-webgl'
        const ext = gl.getExtension('WEBGL_debug_renderer_info')
        return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'masked'
      })(),
      bodyChildren: document.body.children.length,
      rootHTML: document.getElementById('root')?.innerHTML.slice(0, 120)
    })
  })()`,
  returnByValue: true,
})

const shot = await send('Page.captureScreenshot', { format: 'png' })
if (shot.result?.data) writeFileSync(outPath, Buffer.from(shot.result.data, 'base64'))
console.log('EVAL ' + (evalRes.result?.result?.value ?? 'n/a'))
console.log(logs.length ? logs.slice(0, 15).join('\n---\n') : 'NO ERRORS')
ws.close()
process.exit(0)