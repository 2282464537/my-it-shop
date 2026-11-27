#!/usr/bin/env node
/**
 * 10 天难度曲线（多种子）：node scripts/sim10.mjs [--seeds N]
 * 输出每天的中位数 / 第 10 百分位 / 最差，以及第 3–5 天 vs 第 6–10 天的对比。
 */
import { execFileSync } from 'node:child_process'

const args = process.argv.slice(2)
const seedIdx = args.indexOf('--seeds')
const seeds = seedIdx >= 0 ? Number(args[seedIdx + 1] ?? 20) : 20

execFileSync('pnpm', ['vitest', 'run', 'tests/game/difficultyCurve.test.ts', '--reporter', 'verbose'], {
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, SIM_SEEDS: String(seeds) },
})
