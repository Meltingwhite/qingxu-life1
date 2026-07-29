/**
 * 轻序生活 - 核心算法：通勤智能预判 + 通勤记账同步
 */

import type { CommuteRoute, CommuteRecord, CommuteMode } from '@/types'
import { commuteRouteRepo, commuteRecordRepo, accountRepo } from '@/store/repositories'
import { formatDate, isWorkday, timeToMinutes, minutesToTime, dayOfWeek } from '@/utils/date'
import { COMMUTE_MODE_MAP } from '@/constants'

/** 通勤预判结果 */
export interface CommutePredictResult {
  needCommute: boolean
  route?: CommuteRoute
  /** 建议出门时间 HH:mm */
  suggestLeaveTime?: string
  /** 预计到达时间 HH:mm */
  expectedArrive?: string
  /** 提前提醒分钟数 */
  remindOffset: number
  /** 天气/路况调整建议 */
  weatherAdvice?: string
  /** 通勤花费预估 */
  estimatedCost: number
}

/**
 * 根据日期预判当日通勤
 * - 工作日取固定路线
 * - 根据历史数据微调出门时间
 */
export function predictCommute(date: string = formatDate()): CommutePredictResult {
  const routes = commuteRouteRepo.find((r) => r.isWorkday)
  if (routes.length === 0 || !isWorkday(date)) {
    return { needCommute: false, remindOffset: 0, estimatedCost: 0 }
  }
  const route = routes[0]
  // 历史同期均值
  const history = commuteRecordRepo.find((r) => r.routeId === route.id).slice(-10)
  const avgDuration = history.length > 0
    ? history.reduce((s, r) => s + r.duration, 0) / history.length
    : route.duration

  // 目标到达时间假设 09:00（可扩展为用户自定义）
  const targetArrive = 9 * 60
  const leaveMin = targetArrive - avgDuration - 15 // 预留 15 分钟缓冲
  const suggestLeaveTime = minutesToTime(Math.max(leaveMin, 6 * 60))
  const expectedArrive = minutesToTime(leaveMin + avgDuration)

  // 天气/路况建议（基于星期规律，简化模拟）
  const w = dayOfWeek(date)
  let weatherAdvice: string | undefined
  if (w === 1) weatherAdvice = '周一早高峰通常拥堵，建议比平时再提前 10 分钟出门。'
  else if (w === 5) weatherAdvice = '周五晚高峰可能提前，下班通勤预留多 10 分钟。'

  return {
    needCommute: true,
    route,
    suggestLeaveTime,
    expectedArrive,
    remindOffset: route.remindOffset,
    weatherAdvice,
    estimatedCost: route.cost
  }
}

/**
 * 记录一次通勤，并自动同步到记账模块
 * 这是「通勤 → 记账」核心联动的入口
 */
export function logCommute(params: {
  routeId: string
  date?: string
  duration?: number
  cost?: number
  delayed?: boolean
  weatherAdjusted?: boolean
}): CommuteRecord {
  const route = commuteRouteRepo.findById(params.routeId)
  if (!route) throw new Error('路线不存在')
  const date = params.date || formatDate()
  const record = commuteRecordRepo.add({
    date,
    routeId: route.id,
    routeName: route.name,
    mode: route.mode,
    duration: params.duration ?? route.duration,
    cost: params.cost ?? route.cost,
    delayed: params.delayed ?? false,
    weatherAdjusted: params.weatherAdjusted ?? false
  })

  // 自动同步记账（仅当有花费）
  if (record.cost > 0) {
    accountRepo.add({
      type: 'expense',
      amount: record.cost,
      category: 'transport',
      tag: route.name,
      desc: `通勤：${route.name}（${COMMUTE_MODE_MAP[route.mode].label}）`,
      date,
      source: 'commute',
      refId: record.id
    })
  }

  // 联动碎片时间：通勤时长可作为碎片任务推荐依据
  return record
}

/** 通勤月度统计 */
export interface CommuteMonthlyStat {
  totalTimes: number
  totalDuration: number
  totalCost: number
  avgDuration: number
  delayedTimes: number
  byMode: Record<CommuteMode, { count: number; duration: number; cost: number }>
}

export function commuteMonthlyStat(month: string): CommuteMonthlyStat {
  const [y, m] = month.split('-').map(Number)
  const start = new Date(y, m - 1, 1).getTime()
  const end = new Date(y, m, 1).getTime() - 1
  const records = commuteRecordRepo.find((r) => {
    const ts = new Date(r.date).getTime()
    return ts >= start && ts <= end
  })
  const byMode: Record<CommuteMode, { count: number; duration: number; cost: number }> = {
    walk: { count: 0, duration: 0, cost: 0 },
    bike: { count: 0, duration: 0, cost: 0 },
    bus: { count: 0, duration: 0, cost: 0 },
    subway: { count: 0, duration: 0, cost: 0 },
    car: { count: 0, duration: 0, cost: 0 },
    mix: { count: 0, duration: 0, cost: 0 }
  }
  let totalDuration = 0, totalCost = 0, delayedTimes = 0
  records.forEach((r) => {
    totalDuration += r.duration
    totalCost += r.cost
    if (r.delayed) delayedTimes++
    byMode[r.mode].count++
    byMode[r.mode].duration += r.duration
    byMode[r.mode].cost += r.cost
  })
  return {
    totalTimes: records.length,
    totalDuration,
    totalCost,
    avgDuration: records.length ? Math.round(totalDuration / records.length) : 0,
    delayedTimes,
    byMode
  }
}

/** 通勤碎片任务推荐（基于通勤时长） */
export function commuteFragmentTask(durationMin: number): { task: string; reason: string } {
  if (durationMin <= 10) return { task: '冥想', reason: '短途通勤，5 分钟冥想帮助放松心情开启一天。' }
  if (durationMin <= 25) return { task: '背单词', reason: '中等时长通勤，适合背 10-15 个单词，碎片化高效学习。' }
  if (durationMin <= 45) return { task: '听书/阅读', reason: '较长通勤，听一段有声书或播客，把路途变成充电时间。' }
  return { task: '规划/复盘', reason: '长通勤，适合做今日规划或昨日复盘，把通勤变成思考时间。' }
}

/** 通勤效率评级 */
export function commuteEfficiencyGrade(stat: CommuteMonthlyStat): { grade: string; advice: string } {
  const avg = stat.avgDuration
  const delayedRate = stat.totalTimes ? stat.delayedTimes / stat.totalTimes : 0
  let grade = 'B'
  if (avg <= 30 && delayedRate < 0.1) grade = 'S'
  else if (avg <= 45 && delayedRate < 0.2) grade = 'A'
  else if (avg <= 60 && delayedRate < 0.3) grade = 'B'
  else if (avg <= 90) grade = 'C'
  else grade = 'D'
  const advice = delayedRate > 0.3
    ? '本月延误较多，建议错峰通勤或更换交通方式。'
    : avg > 60
      ? '通勤时长偏长，可考虑调整路线或利用碎片时间。'
      : '通勤节奏稳定，继续保持。'
  return { grade, advice }
}
