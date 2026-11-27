import { BenchmarkCase } from './BenchmarkCase'
import { BenchmarkGpu } from './BenchmarkGpu'
import { BenchmarkMotherboard } from './BenchmarkMotherboard'

interface Props {
  /** 展示拆掉侧板的机箱（内部特写用） */
  openCase?: boolean
}

/** 标杆件摆位：机箱在左、显卡居中、主板在右，一字排开 */
export function BenchmarkShowcase({ openCase = false }: Props) {
  return (
    <group>
      <BenchmarkCase position={[-0.62, 0.75, -0.64]} rotationY={0.25} openSide={openCase} />
      <BenchmarkGpu position={[-0.02, 0.7842, -0.58]} rotationY={0.3} />
      <BenchmarkMotherboard position={[0.17, 0.7538, -0.56]} rotationY={3.26} />
    </group>
  )
}
