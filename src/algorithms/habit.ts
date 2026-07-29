/**
 * 轻序生活 - 核心算法：7 天习惯自适应 + 积分激励
 */

import type { Habit, PointRecord, DateStr } from '@/types'
import { habitRepo, pointRepo } from '@/store/repositories'
import { recentDays, dayOfWeek, formatDate } from '@/utils/date'

/**
 * 分析最近 7 天习惯完成规律
 * - 完成率
 * - 高频完成时段（按星期统计）
 * - 连续性
 * - 推荐提醒强度
 */
export interface HabitAdaptiveResult {
  completionRate: number
  bestWeekdays: number[]
  worstWeekdays: number[]
  streakTrend: 'up' | 'stable' | 'down'
  suggestRemind: 'strong' | 'normal' | 'gentle'
  advice: string
}

export function analyzeHabit7Days(habit: Habit): HabitAdaptiveResult {
  const days = recentDays(7)
  const records = habit.records
  const done = days.filter((d) => records[d])
  const completionRate = done.length / 7

  // 按星期统计完成率
  const weekdayCount: number[] = new Array(7).fill(0)
  const weekdayDone: number[] = new Array(7).fill(0)
  days.forEach((d) => {
    const w = dayOfWeek(d)
    weekdayCount[w]++
    if (records[d]) weekdayDone[w]++
  })
  const weekdayRate = weekdayCount.map((c, i) => (c > 0 ? weekdayDone[i] / c : 0))
  const sorted = weekdayRate.map((r, i) => ({ r, i })).filter((x) => weekdayCount[x.i] > 0)
  const bestWeekdays = sorted.filter((x) => x.r >= 0.6).map((x) => x.i)
  const worstWeekdays = sorted.filter((x) => x.r < 0.4).map((x) => x.i)

  // 连续性趋势：最近3天 vs 之前4天
  const recent3 = days.slice(-3).filter((d) => records[d]).length / 3
  const prev4 = days.slice(0, 4).filter((d) => records[d]).length / 4
  let streakTrend: HabitAdaptiveResult['streakTrend'] = 'stable'
  if (recent3 - prev4 > 0.2) streakTrend = 'up'
  else if (prev4 - recent3 > 0.2) streakTrend = 'down'

  // 提醒强度自适应
  let suggestRemind: HabitAdaptiveResult['suggestRemind'] = 'normal'
  if (completionRate < 0.4) suggestRemind = 'strong'
  else if (completionRate >= 0.8) suggestRemind = 'gentle'

  // 建议文案
  let advice = '保持当前节奏，稳步前行。'
  if (completionRate >= 0.8) advice = '近期完成率很高，习惯已基本养成，可以适当放松提醒强度，享受自律本身。'
  else if (completionRate >= 0.5) advice = '完成率稳步提升，建议在完成率较低的星期加强提醒，把弱项补齐。'
  else advice = '最近完成有些吃力，不必苛责自己。建议降低单次目标，先确保连续性，再逐步提升强度。'

  return { completionRate, bestWeekdays, worstWeekdays, streakTrend, suggestRemind, advice }
}

/**
 * 根据全习惯 7 天数据，自适应优化习惯养成策略
 * 返回每个习惯的策略建议
 */
export function optimizeHabitStrategy(): Array<{ habit: Habit; result: HabitAdaptiveResult }> {
  return habitRepo.all().map((h) => ({ habit: h, result: analyzeHabit7Days(h) }))
}

/* ============ 积分激励核算 ============ */

/** 不同行为的基础积分 */
const POINT_RULES = {
  habit_done: 5,
  sport_record: (calories: number) => Math.round(calories / 20) + 3,
  diet_logged: 2,
  diet_healthy_bonus: 5,
  sleep_good: 8,
  sleep_late_penalty: -3,
  todo_done: 4,
  schedule_done: 3,
  habit_streak_bonus: (streak: number) => Math.min(streak, 7) * 2
} as const

/** 记录积分 */
export function awardPoints(
  source: PointRecord['source'],
  desc: string,
  points: number,
  refId?: string,
  date: DateStr = formatDate()
): void {
  pointRepo.add({ date, source, desc, points, refId, ts: Date.now() })
}

/** 习惯打卡积分（含连续奖励） */
export function habitCheckinPoints(habit: Habit): number {
  const base = POINT_RULES.habit_done
  const bonus = POINT_RULES.habit_streak_bonus(habit.streak + 1)
  return base + bonus
}

/** 运动积分 */
export function sportPoints(calories: number): number {
  return POINT_RULES.sport_record(calories)
}

/** 饮食积分（健康饮食额外奖励） */
export function dietPoints(calories: number, targetCalories: number): number {
  let base = POINT_RULES.diet_logged
  // 在目标热量±15% 内算健康
  const ratio = calories / targetCalories
  if (ratio >= 0.85 && ratio <= 1.15) base += POINT_RULES.diet_healthy_bonus
  return base
}

/** 睡眠积分 */
export function sleepPoints(durationMin: number, quality: number, isLate: boolean): number {
  let p = POINT_RULES.sleep_good
  if (isLate) p += POINT_RULES.sleep_late_penalty
  if (durationMin < 6 * 60) p -= 2
  if (quality >= 4 && !isLate) p += 2
  return p
}

/** 当日总积分 */
export function todayPoints(date: DateStr = formatDate()): number {
  return pointRepo.find((p) => p.date === date).reduce((s, p) => s + p.points, 0)
}

/** 指定日期段总积分 */
export function rangePoints(start: DateStr, end: DateStr): number {
  return pointRepo.find((p) => p.date >= start && p.date <= end).reduce((s, p) => s + p.points, 0)
}

/** 最近 N 天积分趋势 */
export function pointsTrend(n: number): { date: DateStr; points: number }[] {
  return recentDays(n).map((d) => ({ date: d, points: todayPoints(d) }))
}

export { POINT_RULES }
