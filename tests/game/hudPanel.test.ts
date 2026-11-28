import { describe, expect, it } from 'vitest'
import { shouldShowBenchmarkPanel } from '../../src/ui/layout/hudVisibility'

describe('Hud 画风基准面板显隐（T0）', () => {
  it('默认玩家界面（debug=false）不显示开发面板', () => {
    expect(shouldShowBenchmarkPanel(false)).toBe(false)
  })

  it('只有 ?debug=1（debug=true）才显示画风基准清单', () => {
    expect(shouldShowBenchmarkPanel(true)).toBe(true)
  })
})
