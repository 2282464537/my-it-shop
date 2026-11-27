import { setTimeout as sleep } from 'node:timers/promises'
import { writeFileSync, mkdirSync } from 'node:fs'

const port = Number(process.argv[2] ?? 9222)
const outDir = process.argv[3] ?? 'docs/shots/play'
mkdirSync(outDir, { recursive: true })

const list = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json()
const page = list.find((t) => t.type === 'page' && t.url.includes('127.0.0.1:5273')) ?? list.find((t) => t.type === 'page')
if (!page) { console.error('no page'); process.exit(2) }
const ws = new WebSocket(page.webSocketDebuggerUrl)
let id = 0
const pending = new Map()
const send = (method, params = {}) => new Promise((resolve) => { const mid = ++id; pending.set(mid, resolve); ws.send(JSON.stringify({ id: mid, method, params })) })
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) } }
await new Promise((r) => (ws.onopen = r))
await send('Page.bringToFront')
await send('Runtime.enable')
await send('Page.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 900, deviceScaleFactor: 1, mobile: false })
await send('Storage.clearDataForOrigin', { origin: 'http://127.0.0.1:5273', storageTypes: 'indexeddb,local_storage,cache_storage' })
await send('Page.navigate', { url: 'http://127.0.0.1:5273/?ui=day&tutorial=0&hud=0&cb=play3v3' })
await sleep(6000)

const evalv = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  if (r.result?.exceptionDetails) console.error('EVAL ERR', JSON.stringify(r.result.exceptionDetails).slice(0, 300))
  return r.result?.result?.value
}
const scopeText = async (scope) => String(await evalv(`(() => { const el = document.querySelector('[data-tutorial="${scope}"]'); return el ? el.innerText : '' })()`) || '')
const clickIn = async (scope, needle) => evalv(`(() => {
  const root = document.querySelector('[data-tutorial="${scope}"]')
  if (!root) return 'no-scope'
  const b = [...root.querySelectorAll('button')].find((x) => !x.disabled && x.textContent.includes(${JSON.stringify(needle)}))
  if (!b) return 'no-button'
  b.click()
  return b.textContent.slice(0, 40)
})()`)
const shot = async (name) => {
  const s = await send('Page.captureScreenshot', { format: 'png' })
  writeFileSync(outDir + '/' + name + '.png', Buffer.from(s.result.data, 'base64'))
}
const log = []
const settlements = []
const num = (text, re) => { const m = text.match(re); return m ? Number(String(m[1]).replace(/[^0-9-]/g, '')) : null }

const readSettlement = async (label) => {
  const t = await scopeText('OrderSettlement')
  const rec = {
    label,
    ok: /交付成功/.test(t),
    profit: num(t, /本次利润\s*([+-]?¥[\d,]+)/),
    cost: num(t, /配件成本\s*¥([\d,]+)/),
    income: num(t, /客户付款\s*¥([\d,]+)/),
    tip: num(t, /小费\s*¥([\d,]+)/),
    repAfter: num(t, /结算后\s*(\d+)/),
    repDelta: num(t, /结算后\s*\d+（([+-]\d+)）/),
  }
  settlements.push(rec)
  return rec
}

for (let day = 1; day <= 3; day++) {
  log.push({ step: 'day' + day + ':open', res: await clickIn('DayStart', '开门营业') })
  await sleep(800)

  for (let guard = 0; guard < 3; guard++) {
    const t = await scopeText('RandomEvent')
    if (!t) break
    const title = (t.match(/今日事件\s*\n?([^\n]+)/) || [])[1] ?? ''
    if (day === 1 && guard === 0) await shot('day1-event')
    const choice = await evalv(`(() => {
      const root = document.querySelector('[data-tutorial="RandomEvent"]')
      const bs = [...root.querySelectorAll('button')].filter((b) => !b.disabled)
      if (!bs.length) return 'none'
      const pick = bs[0]
      pick.click()
      return pick.textContent.slice(0, 50)
    })()`)
    log.push({ step: 'day' + day + ':event', title, choice })
    await sleep(700)
  }

  const queueText = await scopeText('CustomerQueue')
  if (day === 1) await shot('day1-queue')
  log.push({ step: 'day' + day + ':queue', text: queueText.split(String.fromCharCode(10)).filter(Boolean).join(' | ').slice(0, 400) })

  for (let guard = 0; guard < 6; guard++) {
    if (!(await scopeText('CustomerQueue'))) break
    const picked = await evalv(`(() => {
      const root = document.querySelector('[data-tutorial="CustomerQueue"]')
      const lis = [...root.querySelectorAll('li')]
      if (!lis.length) return 'empty'
      const repair = lis.find((li) => li.dataset.kind === 'repair')
      const el = repair || lis[0]
      const b = el.querySelector('button')
      if (!b) return 'no-button'
      const label = el.innerText.split(String.fromCharCode(10))[0]
      b.click()
      return (repair ? 'repair:' : 'pc:') + el.dataset.kind + ':' + label
    })()`)
    if (picked === 'empty' || picked === 'no-button') break
    await sleep(800)
    const isRepair = String(picked).startsWith('repair:')
    log.push({ step: 'day' + day + ':pick', picked })

    const quoteText = await scopeText('OrderQuote')
    let quote = null
    let accepted = false
    if (isRepair) {
      // 优先选客户预算内最贵的一档（真人也会这么选）
      const fit = await evalv(`(() => {
        const root = document.querySelector('[data-tutorial="OrderQuote"]')
        const budget = Number((root.innerText.match(/客户预算 ¥(\\d+)/) || [])[1] || 0)
        const cards = [...root.querySelectorAll('button')].filter((b) => /原装屏|拆机屏|国产屏/.test(b.textContent))
        const withPrice = cards.map((b) => ({ b, price: Number((b.textContent.match(/报 ¥(\\d+)/) || [])[1] || 0) }))
        const fits = withPrice.filter((c) => c.price > 0 && c.price <= budget).sort((a, b) => b.price - a.price)
        if (!fits.length) return 'none'
        fits[0].b.click()
        return fits[0].price
      })()`)
      await sleep(300)
      const q2 = await scopeText('OrderQuote')
      quote = num(q2, /建议报价\s*¥(\d+)/)
      const acceptRes = await clickIn('OrderQuote', '接单')
      accepted = acceptRes === 'button-clicked' || String(acceptRes).includes('按 ¥')
      log.push({ step: 'day' + day + ':quote', kind: 'repair', quote, fit, acceptRes })
      if (!accepted) { await clickIn('OrderQuote', '拒单') }
    } else {
      quote = num(quoteText, /建议报价\s*¥(\d+)/)
      const res = await clickIn('OrderQuote', '接单')
      accepted = res !== 'no-button' && res !== 'no-scope'
      log.push({ step: 'day' + day + ':quote', kind: 'pc', quote, res })
    }
    if (!accepted) { log.push({ step: 'day' + day + ':rejected' }); break }
    await sleep(700)

    if (isRepair) {
      await clickIn('Workbench', '开始拆机')
      await sleep(500)
      for (let layer = 0; layer < 3; layer++) {
        const r = await clickIn('Workbench', '拆这层')
        if (r === 'no-button') break
        await sleep(750)
      }
      await clickIn('Workbench', '完成维修')
      await sleep(900)
    } else {
      await clickIn('Workbench', '装配完成')
      await sleep(700)
      await clickIn('Delivery', '交付')
      await sleep(900)
    }

    if (await scopeText('OrderSettlement')) {
      const rec = await readSettlement('day' + day + '-' + (isRepair ? 'repair' : 'pc'))
      rec.quote = quote
      if (day === 1) await shot('day1-settle')
      await clickIn('OrderSettlement', '收款')
      await sleep(900)
    } else {
      log.push({ step: 'day' + day + ':noSettlement', text: (await evalv('document.body.innerText')).slice(0, 160) })
      break
    }
  }

  // 队列空了 → 日报
  if (!(await scopeText('DayEndReport'))) {
    await evalv(`(() => { const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('打烊')); if(b) b.click(); return !!b })()`)
    await sleep(700)
  }
  const reportText = await scopeText('DayEndReport')
  if (reportText) {
    log.push({ step: 'day' + day + ':report', text: reportText.split(String.fromCharCode(10)).filter(Boolean).join(' | ').slice(0, 200) })
    if (day === 1) await shot('day1-report')
    await clickIn('DayEndReport', '去采购')
    await sleep(700)
    await clickIn('ShopPhase', '下一天')
    await sleep(900)
  } else {
    log.push({ step: 'day' + day + ':reportMissing', text: (await evalv('document.body.innerText')).slice(0, 200) })
    break
  }
}

const finalText = await evalv('document.body.innerText')
writeFileSync(outDir + '/playlog.json', JSON.stringify({ settlements, log, final: String(finalText).slice(0, 500) }, null, 2))
console.log(JSON.stringify({ settlements, log }, null, 2))
ws.close()
process.exit(0)