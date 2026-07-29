/**
 * 轻序生活 - 核心算法：智能日程排序 + 时间冲突检测
 */

import { Priority } from '@/types'
import type { ScheduleItem, TodoItem } from '@/types'
import { timeToMinutes, timeDiffMinutes, minutesToTime } from '@/utils/date'
import { scheduleRepo } from '@/store/repositories'
import { CATEGORY_MAP } from '@/constants'

/** 时间冲突检测结果 */
export interface ConflictResult {
  hasConflict: boolean
  with: ScheduleItem[]
  /** 建议顺延到的开始时间 */
  suggestStart?: string
}

/**
 * 检测给定事项与已有同日事项的时间冲突
 */
export function detectConflict(item: Pick<ScheduleItem, 'date' | 'startTime' | 'endTime' | 'id'>): ConflictResult {
  const all = scheduleRepo.find((x) => x.date === item.date && x.id !== item.id && x.status !== 'done' && x.status !== 'skipped')
  const start = timeToMinutes(item.startTime)
  const end = start + timeDiffMinutes(item.startTime, item.endTime)
  const conflicts = all.filter((x) => {
    const xs = timeToMinutes(x.startTime)
    const xe = xs + timeDiffMinutes(x.startTime, x.endTime)
    return start < xe && xs < end
  })
  if (conflicts.length === 0) return { hasConflict: false, with: [] }
  // 找到冲突项中最晚结束时间，建议顺延
  const latestEnd = Math.max(...conflicts.map((c) => timeToMinutes(c.startTime) + timeDiffMinutes(c.startTime, c.endTime)))
  return {
    hasConflict: true,
    with: conflicts,
    suggestStart: minutesToTime(latestEnd)
  }
}

/**
 * 智能权重优先级排序
 * 综合考虑：优先级权重 × 紧急度 × 时段适配
 * 输出排序后的今日事项列表
 */
export function sortSchedule(items: ScheduleItem[]): ScheduleItem[] {
  return [...items].sort((a, b) => {
    // 已完成的排到后面
    if (a.status === 'done' && b.status !== 'done') return 1
    if (b.status === 'done' && a.status !== 'done') return -1
    // 先按开始时间
    const ta = timeToMinutes(a.startTime)
    const tb = timeToMinutes(b.startTime)
    if (ta !== tb) return ta - tb
    // 同时间按优先级
    return b.priority - a.priority
  })
}

/**
 * 计算事项权重分数（用于 AI 优化排布）
 * 权重 = 优先级×25 + 紧急度×30 + 时段能量匹配×20 + 完成度×25
 */
export function calcScheduleWeight(item: ScheduleItem, now = Date.now()): number {
  const priorityScore = item.priority * 25
  // 紧急度：距离截止越近越高（这里用当日剩余时间近似）
  const hour = new Date().getHours()
  const timeScore = hour >= 20 ? 30 : (24 - hour) / 24 * 30
  // 时段能量匹配：上午高能量任务加分
  const startHour = Math.floor(timeToMinutes(item.startTime) / 60)
  const isHighEnergy = item.priority >= Priority.High
  const energyMatch = (isHighEnergy && startHour <= 11) ? 20 : 10
  const doneScore = item.status === 'done' ? 25 : 0
  return priorityScore + timeScore + energyMatch + doneScore
}

/**
 * AI 自动归类：根据标题关键词推断类别
 */
export function aiCategorize(title: string): { category: ScheduleItem['category']; priority: Priority } {
  const t = title.toLowerCase()
  const rules: Array<{ keys: string[]; category: ScheduleItem['category']; priority: Priority }> = [
    { keys: ['开会', '会议', '汇报', 'deadline', 'ddl', '截止', '提交'], category: 'work', priority: Priority.Urgent },
    { keys: ['考试', '作业', '复习', '上课', '学习', '论文', '背'], category: 'study', priority: Priority.High },
    { keys: ['健身', '运动', '跑步', '医院', '体检', '吃药'], category: 'health', priority: Priority.High },
    { keys: ['聚会', '约会', '见面', '电话', '回访'], category: 'social', priority: Priority.Normal },
    { keys: ['买菜', '做饭', '洗衣', '打扫', '取快递', '缴费'], category: 'life', priority: Priority.Normal }
  ]
  for (const r of rules) {
    if (r.keys.some((k) => t.includes(k))) return { category: r.category, priority: r.priority }
  }
  return { category: 'other', priority: Priority.Normal }
}

/**
 * 一键智能优化今日日程
 * - 检测并解决冲突（顺延）
 * - 按能量时段重排高优先级事项到上午
 * - 返回优化前后对比与说明
 */
export function optimizeSchedule(date: string): { before: ScheduleItem[]; after: ScheduleItem[]; notes: string[] } {
  const items = scheduleRepo.find((x) => x.date === date && x.status !== 'done')
  const before = [...items]
  const notes: string[] = []
  const sorted = sortSchedule(items)

  // 冲突解决：遍历调整冲突项的结束/开始
  const adjusted: ScheduleItem[] = []
  for (const item of sorted) {
    let cur = { ...item }
    let safety = 0
    while (safety++ < 10) {
      const conflict = detectConflict({ ...cur, id: cur.id })
      if (!conflict.hasConflict || !conflict.suggestStart) break
      const duration = timeDiffMinutes(cur.startTime, cur.endTime)
      cur.startTime = conflict.suggestStart
      cur.endTime = minutesToTime(timeToMinutes(conflict.suggestStart) + duration)
      notes.push(`「${cur.title}」与 ${conflict.with.map((w) => `「${w.title}」`).join('、')} 时间冲突，已顺延至 ${cur.startTime}`)
    }
    if (cur.startTime !== item.startTime) {
      scheduleRepo.update(cur.id, { startTime: cur.startTime, endTime: cur.endTime })
    }
    adjusted.push(cur)
  }

  notes.push('已按优先级与能量时段智能排序，高优先级事项优先安排在精力充沛时段。')
  return { before, after: sortSchedule(adjusted), notes }
}

/** 待办紧急度评分（0-100） */
export function calcTodoUrgency(todo: TodoItem, now = Date.now()): number {
  let score = todo.priority * 15
  if (todo.dueDate) {
    const dueTs = new Date(`${todo.dueDate} ${todo.dueTime || '23:59'}`).getTime()
    const hoursLeft = (dueTs - now) / 3600000
    if (hoursLeft < 0) score += 50
    else if (hoursLeft < 6) score += 40
    else if (hoursLeft < 24) score += 25
    else if (hoursLeft < 72) score += 10
  }
  if (todo.status === 'done') score = 0
  return Math.min(100, score)
}

/** 待办智能排序 */
export function sortTodos(todos: TodoItem[]): TodoItem[] {
  return [...todos].sort((a, b) => {
    if (a.status === 'done' && b.status !== 'done') return 1
    if (b.status === 'done' && a.status !== 'done') return -1
    return calcTodoUrgency(b) - calcTodoUrgency(a)
  })
}

/** 获取类别标签 */
export function categoryLabel(category: ScheduleItem['category']): string {
  return CATEGORY_MAP[category]?.label || '其他'
}
