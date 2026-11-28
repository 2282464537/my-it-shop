/**
 * 员工系统（纯函数）：雇人 → 装配更快 / 前台留客 → 每天发工资
 *
 * 设计取舍：
 * - 员工只影响"工时"和"接待"，不改报价公式，避免把已经校准好的 EV 模型再动一遍
 * - 工资进每日固定成本（与房租同一条结算链路），欠薪同样记欠款
 * - 解雇要赔 3 天工资，防止"高峰期雇、打烊前炒"的套利
 */
import { STAFF_POOL } from '../data/staff'
import type { Staff, StaffCandidate, StaffRole } from '../data/staff'

export type { Staff, StaffCandidate, StaffRole }
export { STAFF_POOL }

export const BASE_ASSEMBLY_MINUTES = 60
export const BASE_REPAIR_MINUTES = 30
export const MIN_ASSEMBLY_MINUTES = 40
export const MIN_REPAIR_MINUTES = 22
/** 解雇赔偿：3 天工资 */
export const SEVERANCE_DAYS = 3
/** 签约（工服 + 培训）一次性费用：半天工资 */
export const SIGNING_RATE = 0.5
/** 前台在无翻车日给的额外口碑 */
export const FRONTDESK_CLEAN_DAY_REP = 1

export function candidateById(id: string): StaffCandidate | undefined {
  return STAFF_POOL.find((c) => c.id === id)
}

export function bestSkill(roster: Staff[], role: StaffRole): number {
  return roster.filter((m) => m.role === role).reduce((best, m) => Math.max(best, m.skill), 0)
}

/** 装配一台整机的工时：技师技能越高越快，最低 40 分钟 */
export function assemblyMinutes(roster: Staff[]): number {
  const skill = bestSkill(roster, 'technician')
  if (skill <= 0) return BASE_ASSEMBLY_MINUTES
  return Math.max(MIN_ASSEMBLY_MINUTES, BASE_ASSEMBLY_MINUTES - Math.floor(skill / 4))
}

/** 换屏工时：技师同样加速，最低 22 分钟 */
export function repairMinutes(roster: Staff[]): number {
  const skill = bestSkill(roster, 'technician')
  if (skill <= 0) return BASE_REPAIR_MINUTES
  return Math.max(MIN_REPAIR_MINUTES, BASE_REPAIR_MINUTES - Math.floor(skill / 12))
}

/** 前台带来的报价接受度加成（0–5%） */
export function frontdeskAcceptanceBonus(roster: Staff[]): number {
  const skill = bestSkill(roster, 'frontdesk')
  if (skill <= 0) return 0
  return Math.round((skill / 100) * 0.05 * 1000) / 1000
}

/**
 * 员工带来的每日额外客源：前台负责招客，技师并行处理（一天能同时处两单）。
 * 每名员工 +1 位顾客；没有员工时为 0。
 */
export function staffExtraOrders(roster: Staff[]): number {
  return Math.min(3, roster.length)
}

/** 每日工资合计 */
export function dailyPayroll(roster: Staff[]): number {
  return roster.reduce((sum, m) => sum + m.dailyWage, 0)
}

export function severanceFor(member: Staff): number {
  return member.dailyWage * SEVERANCE_DAYS
}

export function signingFeeFor(candidate: StaffCandidate): number {
  return Math.round(candidate.dailyWage * SIGNING_RATE)
}

/** 录用：同一个人不能重复雇 */
export function hireStaff(roster: Staff[], candidateId: string, day: number): Staff[] {
  const candidate = candidateById(candidateId)
  if (!candidate) return roster
  if (roster.some((m) => m.id === candidate.id)) return roster
  return [...roster, { ...candidate, hiredDay: day }]
}

export function fireStaff(roster: Staff[], staffId: string): Staff[] {
  return roster.filter((m) => m.id !== staffId)
}
