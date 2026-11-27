/** Wave 1 标杆件规格：真实比例 + 可辨识特征清单（画风验收基准） */

export interface BenchmarkFeature {
  id: string
  label: string
}

export interface BenchmarkPartSpec {
  id: string
  label: string
  category: 'gpu' | 'motherboard' | 'case'
  /** 毫米，用于校验真实比例 */
  dimensionsMm: { length: number; height: number; thickness?: number; width?: number; depth?: number }
  /** 每个标杆件 ≥8 项，渲染层 mesh name 用 feature:<id> 对应 */
  features: BenchmarkFeature[]
}

export const BENCHMARK_PARTS: BenchmarkPartSpec[] = [
  {
    id: 'bm-gpu-5090',
    label: 'RTX 5090 级显卡',
    category: 'gpu',
    dimensionsMm: { length: 304, height: 137, thickness: 61 },
    features: [
      { id: 'fan-blades', label: '3×11 片曲面叶片+轮毂螺丝' },
      { id: 'fin-stack', label: '散热鳍片阵列' },
      { id: 'heatpipes', label: '4 根热管' },
      { id: 'backplate', label: '金属背板与螺丝' },
      { id: '12vhpwr', label: '12VHPWR 供电口' },
      { id: 'pcie-goldfinger', label: 'PCIe 金手指' },
      { id: 'io-bracket', label: 'I/O 挡板与 DP/HDMI' },
      { id: 'brand-bar', label: '侧面型号贴纸' },
      { id: 'top-rails', label: '导流罩顶盖（3 孔+倒角）' },
    ],
  },
  {
    id: 'bm-mb-b650m',
    label: 'B650M 主板',
    category: 'motherboard',
    dimensionsMm: { length: 244, height: 244, thickness: 1.6 },
    features: [
      { id: 'cpu-socket', label: 'CPU 插槽/压杆/针脚' },
      { id: 'ddr5-slots', label: '4 条 DDR5 插槽与卡扣' },
      { id: 'm2-slots', label: '双 M.2 与散热片' },
      { id: 'pcie-x16', label: 'PCIe x16 与卡扣' },
      { id: 'vrm-power', label: 'VRM 电感与电容' },
      { id: 'io-shield', label: '后置 I/O 接口' },
      { id: 'atx-24pin', label: '24pin 与 8pin 供电' },
      { id: 'chipset-heatsink', label: '芯片组散热片' },
      { id: 'cmos-battery', label: 'CMOS 电池' },
      { id: 'silkscreen', label: 'PCB 丝印与走线' },
    ],
  },
  {
    id: 'bm-case-mid',
    label: 'ATX 中塔机箱',
    category: 'case',
    dimensionsMm: { length: 450, height: 450, width: 210, depth: 450 },
    features: [
      { id: 'mesh-front', label: '前面板网孔' },
      { id: 'glass-side', label: '钢化玻璃侧透' },
      { id: 'rear-fan', label: '后置 120mm 风扇' },
      { id: 'top-vents', label: '顶部风道' },
      { id: 'cable-grommets', label: '走线孔橡胶圈' },
      { id: 'feet', label: '橡胶脚垫' },
      { id: 'psu-shroud', label: '电源仓' },
      { id: 'standoffs', label: '主板铜柱' },
      { id: 'front-io', label: '前置 I/O 与电源键' },
      { id: 'hdd-cage', label: '硬盘架' },
    ],
  },
]

export const BENCHMARK_FEATURE_TOTAL = BENCHMARK_PARTS.reduce((n, p) => n + p.features.length, 0)
