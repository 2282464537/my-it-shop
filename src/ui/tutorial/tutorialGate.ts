/**
 * 首日引导的显隐规则（纯函数，便于单测）。
 * 历史 bug：`?tutorial=1` 会无条件压过「已跳过」，导致玩家点「跳过」后引导立刻回来，像是按钮失灵。
 * 现在的口径：
 * - `tutorial=0`  → 永不显示
 * - `tutorial=force` → 强制显示（调试/演示用）
 * - 其他（含 `tutorial=1` 与不传）→ 只在还没跳过时显示
 */
export function shouldShowTutorial(tutorialParam: string | null, done: boolean): boolean {
  if (tutorialParam === '0') return false
  if (tutorialParam === 'force') return true
  return done !== true
}
