/**
 * 开发/验收面板显隐规则。
 * 画风基准 / 可辨识特征清单只服务于美术验收，默认玩家界面不出现；
 * 只有 URL 带 ?debug=1 时才显示。
 */
export function shouldShowBenchmarkPanel(debug: boolean): boolean {
  return debug === true
}
