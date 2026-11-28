import { describe, expect, it } from 'vitest'
import { shouldShowTutorial } from '../../src/ui/tutorial/tutorialGate'

describe('首日引导显隐', () => {
  it('tutorial=0 永不显示', () => {
    expect(shouldShowTutorial('0', false)).toBe(false)
    expect(shouldShowTutorial('0', true)).toBe(false)
  })

  it('tutorial=force 强制显示', () => {
    expect(shouldShowTutorial('force', true)).toBe(true)
  })

  it('tutorial=1 在已跳过后不再显示（回归：跳过按钮失灵）', () => {
    expect(shouldShowTutorial('1', false)).toBe(true)
    expect(shouldShowTutorial('1', true)).toBe(false)
  })

  it('不传参数时按是否跳过决定', () => {
    expect(shouldShowTutorial(null, false)).toBe(true)
    expect(shouldShowTutorial(null, true)).toBe(false)
  })
})
