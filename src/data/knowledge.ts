/**
 * 知识卡（纯数据）
 *
 * 作用：把 sim 里那些"拦下你的规则码"翻译成人话。玩家撞一次墙，就该看懂一堵墙。
 * 边界（用户硬要求 7）：只讲原理与游戏内操作，不写真实漏洞利用、固件下载、绕过锁的步骤。
 */

export type KnowledgeTag = 'compat' | 'power' | 'cooling' | 'storage' | 'clearance' | 'repair' | 'business'

export interface KnowledgeCard {
  id: string
  title: string
  tag: KnowledgeTag
  /** 一句话结论（UI 用大字显示） */
  headline: string
  /** 2–4 句白话解释 */
  body: string
  /** 关联的规则码（必须与 sim 里真实存在的 code 一致） */
  codes?: string[]
  /** 关联的翻车类型 */
  flopKinds?: Array<'pc' | 'repair'>
  /** 翻车原因文本的关键词，用于挑卡 */
  keywords?: string[]
}

export const KNOWLEDGE: KnowledgeCard[] = [
  {
    id: 'k-socket',
    title: 'CPU 插槽：AM5 和 LGA1700 不通用',
    tag: 'compat',
    headline: '接口不对，CPU 就是装不进去，别硬按。',
    body: 'AMD 用 AM5（针脚在主板上），Intel 用 LGA1700（触点在主板上、针脚在插座里）。两者针脚定义完全不同，硬装会直接弯针。选配置时先定平台，再挑 CPU 和主板。',
    codes: ['SOCKET_MISMATCH'],
  },
  {
    id: 'k-ddr',
    title: '内存代数：DDR4 与 DDR5 不能混插',
    tag: 'compat',
    headline: '主板写 DDR5 就只能插 DDR5，DDR4 插不进缺口。',
    body: '两代内存的金手指缺口位置不一样，防呆设计让你插不进去。就算强改也点不亮。频率也别盲目拉：主板标称的 6400/7600 是"能开到"，不是"每根条都保证"。',
    codes: ['MEM_DDR_MISMATCH', 'MEM_OVERCLOCK_LIMIT'],
  },
  {
    id: 'k-formfactor',
    title: '板型：ATX / MATX / ITX',
    tag: 'compat',
    headline: '机箱支持哪种板型，主板就得是哪种。',
    body: 'ATX 最大、MATX 居中、ITX 最小，螺柱孔位不同。小机箱塞大板会顶到侧板和电源位；反过来大机箱装小板只是浪费空间，但要注意显卡支撑和走线。',
    codes: ['FORM_FACTOR_MISMATCH'],
  },
  {
    id: 'k-psu-watts',
    title: '电源瓦数：留 20% 余量',
    tag: 'power',
    headline: '整机峰值功耗 × 1.25，才是该买的瓦数。',
    body: '显卡标称 TDP 只是平均功耗，瞬时峰值会高出一截。电源长期满载会保护性关机，也可能带崩硬盘。算瓦数时把 CPU、显卡、主板风扇全加上，再留两成。',
    codes: ['PSU_UNDERPOWER', 'PSU_TIGHT'],
  },
  {
    id: 'k-12vhpwr',
    title: '12VHPWR 与 8pin：接口不能硬转',
    tag: 'power',
    headline: '新卡要 12+4pin，老电源只有 8pin 就得用官方转接线。',
    body: '12VHPWR 是为高功耗显卡设计的单接口标准，转接线必须插满、插到底，接触不良会烧接口。没有原生接口也没有转接线时，这块电源就别硬上了。',
    codes: ['PCIE_CONNECTOR_MISSING', 'PCIE_ADAPTER_REQUIRED', 'PCIE_8PIN_INSUFFICIENT'],
  },
  {
    id: 'k-cooler-height',
    title: '风冷限高：机箱侧板盖不盖得上',
    tag: 'cooling',
    headline: '散热器高度要 ≤ 机箱限高，差 10mm 都算顶侧板。',
    body: '塔式风冷的高度差异很大（155mm 和 160mm 就是两个世界）。装机前先查机箱的 CPU 散热限高，再看散热器参数。水冷看的是冷排位和厚度，不是风扇尺寸。',
    codes: ['COOLER_TOO_TALL', 'COOLER_TIGHT'],
  },
  {
    id: 'k-cooler-tdp',
    title: '散热能力：压不住的 TDP 会掉帧',
    tag: 'cooling',
    headline: '散热器的标称 TDP 要盖住 CPU 的 TDP，别只看风扇大小。',
    body: 'CPU 满载时散热跟不上会降频，表现为"跑分正常、游戏掉帧"。i5/R5 用单塔够，i7/R7 建议双塔起步，发烧级才上 240/360 水冷。',
    codes: ['COOLER_TDP_INSUFFICIENT', 'COOLER_TDP_TIGHT'],
  },
  {
    id: 'k-gpu-length',
    title: '显卡限长：三风扇卡是真的大',
    tag: 'clearance',
    headline: '机箱标的显卡限长要按毫米算，不是"支持大卡"。',
    body: 'RTX 5090 这类卡长 304mm 且厚 61mm，紧凑机箱塞进去会顶住前面板风扇或压到电源线。预留 10–20mm 走线空间，否则装得进去、热得出来、线走不了。',
    codes: ['GPU_TOO_LONG', 'GPU_TIGHT'],
  },
  {
    id: 'k-m2',
    title: 'M.2 插槽：数量决定能插几块硬盘',
    tag: 'storage',
    headline: '主板只有 1 个 M.2，就插不了两块 NVMe。',
    body: 'M.2 是直插式固态，不用走线，但插槽数量由主板决定。第二块盘可以用 SATA 或换更大的单盘。要双 M.2 就选 B650 以上或 X 系列。',
    codes: ['M2_SLOTS_INSUFFICIENT'],
  },
  {
    id: 'k-pcie-gen',
    title: 'PCIe 代际：5.0 卡插 4.0 槽能用，但降速',
    tag: 'storage',
    headline: '代际向下兼容，速度按最低那一头算。',
    body: 'PCIe 是向下兼容的：5.0 的硬盘插 4.0 的槽能跑，但只能跑 4.0 的带宽。日常开机、游戏感知不大，但大文件拷贝和剪素材会明显慢。',
    codes: ['PCIE_DOWNGRADE'],
  },
  {
    id: 'k-pcie-slot',
    title: 'PCIe 槽位：显卡只认最长的 x16',
    tag: 'compat',
    headline: '显卡要插最长的 PCIe x16 槽，短槽是 x1/x4，插不进去。',
    body: 'PCIe 插槽长度不同：x16 最长，给显卡用；x1/x4 短槽通常插网卡、声卡或扩展卡。防呆缺口位置也不同，硬插会顶坏金手指。装显卡前先看主板丝印上的 PCIE_X16 标识。',
    keywords: ['显卡', 'PCIe', 'x16', '插槽'],
  },
  {
    id: 'k-tool-choice',
    title: '拧显卡螺丝：十字螺丝刀',
    tag: 'repair',
    headline: '固定显卡用十字螺丝刀；镊子 / 撬片只能拆排线，不能拧螺丝。',
    body: '显卡挡板螺丝是十字槽，要用对应批头；用镊子或撬片硬拧会把螺丝拧花，拆装都变难。拆排线才用镊子/撬片，工具选错不是手劲问题。',
    keywords: ['螺丝刀', '镊子', '拧螺丝', '工具'],
  },
  {
    id: 'k-screen',
    title: '换屏：屏总成、排线、贴合',
    tag: 'repair',
    headline: '先断电，再拆排线——带电操作最容易烧屏。',
    body: '换屏分「只换外屏玻璃」和「换屏幕总成」两种，后者成功率高但成本高。拆的时候先取电池排线，再动显示排线；后压屏要检查原彩/触控是否正常，压歪了会有灰边。',
    flopKinds: ['repair'],
    keywords: ['换屏', '屏', '排线', '贴合'],
  },
  {
    id: 'k-acceptance',
    title: '验收标准：为什么这单会翻车',
    tag: 'business',
    headline: '客户开出的每一条指标，都是交付时要逐条对的东西。',
    body: '帧率、存储、板型、预算都是硬指标，差一条就是返工。方案页的「验收」列表是模拟客户自己的验收单：全绿才叫交付成功。翻车不是运气，是漏了某一项。',
    flopKinds: ['pc'],
    keywords: ['验收', '返工', '翻车', '未通过'],
  },
  {
    id: 'k-margin',
    title: '毛利 vs 加价率：两个数不能混',
    tag: 'business',
    headline: '毛利率 = 利润 ÷ 报价；加价率 = 利润 ÷ 成本。',
    body: '成本 6000 报 8000，加价率 33%，但毛利率只有 25%。报价页会同时告诉你两个数：加价太低工钱都赚不回，太高客户直接走人。',
    keywords: ['报价', '利润', '毛利', '加价'],
  },
]

export const KNOWLEDGE_TAGS: KnowledgeTag[] = ['compat', 'power', 'cooling', 'storage', 'clearance', 'repair', 'business']
