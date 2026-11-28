#!/usr/bin/env node
/**
 * 有系统 vs 无系统 10 天对比：node scripts/sim-systems.mjs [--seeds N]
 * 输出 A/B 两套逐日表与中位累计利润（只出数，不调参）。
 */
import { execFileSync } from 'node:child_process'

const args = process.argv.slice(2)
const seedIdx = args.indexOf('--seeds')
const seeds = seedIdx >= 0 ? Number(args[seedIdx + 1] ?? 20) : 20
const scenariosIdx = args.indexOf('--scenarios')
const scenarios = scenariosIdx >= 0 ? Number(args[scenariosIdx + 1] ?? 5) : 5
const testFile = scenarios >= 5 ? 'tests/game/systemsRevenue.test.ts' : 'tests/game/simSystems.test.ts'

execFileSync('pnpm', ['vitest', 'run', testFile, '--reporter', 'verbose'], {
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, SIM_SEEDS: String(seeds), SIM_SCENARIOS: String(scenarios) },
})
