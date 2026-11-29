import { setTimeout as sleep } from 'node:timers/promises'
import { writeFileSync, mkdirSync } from 'node:fs'

// 第 7 批补拍：用 CDP 驱动真实点击流程，拍便签三态 / 急单弹窗 / 开工中的便签。
// 用法：node scripts/shot-batch7.mjs [urgentBase] [queueBase] [outDir] [port]
const urgentBase = process.argv[2] ?? 'http://127.0.0.1:5182'
const queueBase = process.argv[3] ?? 'http://127.0.0.1:5181'
const outDir = process.argv[4] ?? 'docs/shots'
const port = Number(process.argv[5] ?? 9333)
mkdirSync(outDir, { recursive: true })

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
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
    errors.push('ERROR: ' + m.params.args.map((a) => a.value ?? a.description ?? '').join(' '))
  }
}
await new Promise((resolve) => (ws.onopen = resolve))
await send('Page.enable')
await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false })

const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  if (r.result?.exceptionDetails) errors.push('EVAL: ' + (r.result.exceptionDetails.text ?? 'exception'))
  return r.result?.result?.value
}
const click = async (text, exact = false) => evaluate(`(() => {
  const b = [...document.querySelectorAll('button')].find((x) => {
    const t = (x.textContent ?? '').trim()
    return !x.disabled && ${exact ? 't === ' : 't.includes('}${JSON.stringify(text)}${exact ? '' : ')'}
  })
  if (!b) return false
  b.click()
  return true
})()`)
const has = async (text) => evaluate('document.body.innerText.includes(' + JSON.stringify(text) + ')')
const notesText = async () => evaluate('(document.querySelector(\'[data-tutorial="CommissionNotes"]\')?.innerText ?? "")')
const shot = async (name) => {
  const s = await send('Page.captureScreenshot', { format: 'png' })
  writeFileSync(outDir + '/' + name, Buffer.from(s.result.data, 'base64'))
  console.log('shot', name)
}
const goto = async (url) => {
  await send('Page.navigate', { url })
  await sleep(6000)
}
const clearOrigin = async (origin) => {
  await send('Storage.clearDataForOrigin', { origin, storageTypes: 'all' })
}

const failures = []
const check = async (label, ok) => {
  console.log((ok ? 'OK  ' : 'FAIL') + ' ' + label)
  if (!ok) failures.push(label)
}
const acceptOrders = async (need) => {
  let got = 0
  for (let attempt = 0; attempt < 7 && got < need; attempt++) {
    if (!(await click('接待'))) { console.log('no customer left'); break }
    await sleep(800)
    if (await click('接单')) {
      got += 1
      console.log('accepted ' + got + '/' + need)
      await sleep(800)
    } else {
      console.log('unviable order, reject')
      await click('拒单')
      await sleep(700)
    }
  }
  return got
}

await goto('about:blank')
await clearOrigin(urgentBase)
await clearOrigin(queueBase)

// ── 场景 A：急单弹窗 → 接单 → 开工（报价 +40%） ─────────────────────
await goto(urgentBase + '/?ui=day&tutorial=0&hud=0&step=urgent')
await check('急单弹窗标题', await has('手机急单'))
await check('急单弹窗报酬文案', await has('报酬 +40%'))
await shot('b7-urgent-event.png')

await check('点击接下急单', await click('接下急单'))
await sleep(1200)
const urgentNotes = await notesText()
await check('急单便签出现', urgentNotes.includes('急单') && urgentNotes.includes('报酬 +40%'))
await shot('b7-urgent-note.png')

await check('点击急单开工', await click('开工'))
await sleep(1400)
await check('工作台急单 +40% 角标', await has('急单 +40%'))
await check('工作台急单报价', await has('急单报价'))
await shot('b7-urgent-working.png')

// ── 场景 B：三张委托，做出绿 / 黄 / 灰三态 ─────────────────────────
await goto('about:blank')
await sleep(300)
await clearOrigin(queueBase)
await goto(queueBase + '/?ui=day&tutorial=0&hud=0&step=commissions')

await check('先接 2 单（截图夹具 3 张单）', (await acceptOrders(2)) === 2)
await check('先开第一张便签', await click('开工'))
await sleep(1200)

if (await has('开始拆机')) {
  await check('维修开始拆机', await click('开始拆机'))
  await sleep(700)
  for (let layer = 0; layer < 3; layer++) {
    await check('拆第 ' + (layer + 1) + ' 层', await click('拆这层'))
    await sleep(1200)
  }
  await check('完成维修', await click('完成维修'))
  await sleep(1400)
} else {
  await check('装配完成', await click('装配完成'))
  await sleep(1000)
  await check('交付', await click('交付', true))
  await sleep(1600)
}
await check('收款', await click('收款并进入下一天'))
await sleep(1200)

const doneNotes = await notesText()
await check('便签出现已交付（绿）', doneNotes.includes('已交付'))
await shot('b7-notes-done.png')

// 还剩顾客没接待：再接一单，凑满 3 张委托
await check('再收第 3 单', (await acceptOrders(1)) === 1)
await sleep(500)

// 第二张开工 → 黄；第三张仍灰 → 三态同屏
await check('第二张便签开工', await click('开工'))
await sleep(1400)
const three = await notesText()
await check('便签黄（在修）', three.includes('在修'))
await check('便签绿（已交付）', three.includes('已交付'))
await check('便签灰（待开工）', three.includes('待开工'))
await shot('b7-notes-three-states.png')
await shot('b7-note-working.png')
// 宽屏回归：1440 下工作台让位，便签仍然完整
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false })
await sleep(1200)
await check('1440 宽屏工作台仍在', await has('开始拆机'))
await check('1440 宽屏便签仍在', (await notesText()).includes('在修'))
await shot('b7-notes-1440.png')

console.log('--- notes ---')
console.log(three.replace(/\n+/g, ' | '))
console.log(errors.length ? '--- browser errors ---\n' + errors.slice(0, 10).join('\n') : 'NO BROWSER ERRORS')
ws.close()
if (failures.length) {
  console.error('FAILURES: ' + failures.join(' / '))
  process.exit(1)
}
process.exit(0)
