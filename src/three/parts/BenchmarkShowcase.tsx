import { BenchmarkCase } from './BenchmarkCase'
import { BenchmarkGpu } from './BenchmarkGpu'
import { BenchmarkMotherboard } from './BenchmarkMotherboard'

/** 标杆件摆位：机箱在左（玻璃侧朝相机），显卡居中，主板在右，一字排开 */
export function BenchmarkShowcase() {
  return (
    <group>
      <BenchmarkCase position={[-0.6, 0.75, -0.62]} rotationY={0.18} />
      <BenchmarkGpu position={[-0.05, 0.7842, -0.6]} rotationY={0.3} />
      <BenchmarkMotherboard position={[0.16, 0.7538, -0.56]} rotationY={3.28} />
    </group>
  )
}
