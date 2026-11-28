#!/usr/bin/env node
/**
 * 一键试玩：node scripts/play.mjs（或 corepack pnpm play）
 * 若 dist/ 不存在先提示 build；然后起静态服务（默认 5178）并打印试玩地址。
 */
import { createServer } from 'node:http'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'

const root = resolve('dist')
if (!existsSync(join(root, 'index.html'))) {
  console.error('未找到 dist/：请先运行 corepack pnpm build，再运行 corepack pnpm play。')
  process.exit(1)
}

const port = Number(process.env.PORT ?? 5178)
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
}

const server = createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url ?? '/').split('?')[0])
  let file = join(root, urlPath === '/' ? 'index.html' : urlPath)
  if (!file.startsWith(root)) {
    res.writeHead(403)
    res.end('Forbidden')
    return
  }
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
  // SPA 兜底：未知路径回 index.html（?ui=... 路由在客户端解析）
  if (!existsSync(file)) file = join(root, 'index.html')
  res.writeHead(200, { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream' })
  res.end(readFileSync(file))
})

server.listen(port, '127.0.0.1', () => {
  console.log('试玩地址：http://127.0.0.1:' + port + '/?ui=day&tutorial=1')
  console.log('按 Ctrl+C 停止服务。')
})
