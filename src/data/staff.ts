/** 员工数据（纯数据，不 import 任何逻辑或组件） */
export type StaffRole = 'technician' | 'frontdesk'

export interface StaffCandidate {
  id: string
  name: string
  role: StaffRole
  /** 0–100 */
  skill: number
  dailyWage: number
  note: string
}

export interface Staff extends StaffCandidate {
  hiredDay: number
}

/** 人才市场：技师管工时，前台管口碑 */
export const STAFF_POOL: StaffCandidate[] = [
  { id: 'tech-xiaozhou', name: '小周（装机学徒）', role: 'technician', skill: 45, dailyWage: 160, note: '会装机，走线一般，但比你一个人快。' },
  { id: 'tech-laohe', name: '老何（十年老法师）', role: 'technician', skill: 85, dailyWage: 300, note: '水冷、走线、刷 BIOS 都熟；工资顶你两天房租。' },
  { id: 'desk-amei', name: '阿梅（前台）', role: 'frontdesk', skill: 60, dailyWage: 140, note: '会招呼客人，报价不容易把人说走。' },
  { id: 'desk-ayan', name: '阿燕（前台，销售出身）', role: 'frontdesk', skill: 82, dailyWage: 220, note: '嘴甜，能留住排队的人。' },
]
