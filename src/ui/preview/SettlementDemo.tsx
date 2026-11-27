import { SettlementOverlay } from '../panels/SettlementOverlay'

const criteria = [
  { id: 'fps', label: '1080p 游戏帧数', target: '100 帧', actual: '128 帧', passed: true },
  { id: 'budget', label: '整机预算', target: '¥8000', actual: '¥7800', passed: true },
  { id: 'ssd', label: '固态容量', target: '1TB', actual: '500GB', passed: false },
]
const recent = [
  { id: 'o1', customer: '小林同学', amount: 7800, status: 'paid' as const },
  { id: 'o2', customer: '王姐', amount: 5200, status: 'paid' as const },
  { id: 'o3', customer: '阿杰', amount: 0, status: 'failed' as const },
  { id: 'o4', customer: '李老师', amount: 4300, status: 'paid' as const },
  { id: 'o5', customer: '张总', amount: 15800, status: 'paid' as const },
]

export function SettlementDemo({ variant = 'success' }: { variant?: 'success' | 'fail' }) {
  const success = variant === 'success'
  return (
    <SettlementOverlay
      success={success}
      profit={success ? 1280 : -640}
      income={success ? 7800 : 5200}
      cost={success ? 6520 : 5840}
      reputationBefore={52}
      reputationAfter={success ? 55 : 47}
      tip={success ? 120 : 0}
      customerReaction={success ? '“这机器比我想的安静，帧数也够，下次换电脑还找你。”' : '“屏幕有划痕，容量也不够，得返工。”'}
      criteria={success ? criteria : criteria.map((c) => ({ ...c, passed: false, actual: c.id === 'ssd' ? '500GB' : c.actual }))}
      recentOrders={recent}
      onCollect={() => console.log('collect')}
      onBack={() => console.log('back')}
      onViewFlop={() => console.log('flop')}
    />
  )
}
