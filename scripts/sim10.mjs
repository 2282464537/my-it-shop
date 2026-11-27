#!/usr/bin/env node
/** 运行 10 天难度曲线（内部调用 vitest，保证与测试同一份逻辑） */
import { execFileSync } from 'node:child_process'

execFileSync('pnpm', ['vitest', 'run', 'tests/game/difficultyCurve.test.ts', '--reporter', 'verbose'], {
  stdio: 'inherit',
  shell: true,
})
