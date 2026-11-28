#!/usr/bin/env node
/** 三套系统 ROI 表：node scripts/roi-systems.mjs [--seeds N] */
import { execFileSync } from 'node:child_process'
const args = process.argv.slice(2)
const i = args.indexOf('--seeds')
const seeds = i >= 0 ? Number(args[i + 1] ?? 20) : 20
execFileSync('pnpm', ['vitest', 'run', 'tests/game/systemsRoi.test.ts', '--reporter', 'verbose'], { stdio: 'inherit', shell: true, env: { ...process.env, SIM_SEEDS: String(seeds) } })
