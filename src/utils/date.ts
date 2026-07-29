/**
 * 轻序生活 - 日期时间工具
 */

import type { DateStr, TimeStr } from '@/types'

/** 补零 */
const pad = (n: number): string => (n < 10 ? '0' + n : '' + n)

/** Date -> YYYY-MM-DD */
export function formatDate(d: Date | number = Date.now()): DateStr {
  const date = typeof d === 'number' ? new Date(d) : d
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Date -> HH:mm */
export function formatTime(d: Date | number = Date.now()): TimeStr {
  const date = typeof d === 'number' ? new Date(d) : d
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** 时间戳 -> YYYY-MM-DD HH:mm */
export function formatDateTime(ts: number): string {
  return `${formatDate(ts)} ${formatTime(ts)}`
}

/** 当前月份 YYYY-MM */
export function currentMonth(): string {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
}

/** 月份字符串 -> 该月起止时间戳 */
export function monthRange(month: string): { start: number; end: number } {
  const [y, m] = month.split('-').map(Number)
  const start = new Date(y, m - 1, 1).getTime()
  const end = new Date(y, m, 1).getTime() - 1
  return { start, end }
}

/** 把 YYYY-MM-DD 转为时间戳（当天 00:00） */
export function dateToTs(date: DateStr): number {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y, m - 1, d).getTime()
}

/** HH:mm 转当日分钟数 */
export function timeToMinutes(t: TimeStr): number {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

/** 分钟数转 HH:mm */
export function minutesToTime(min: number): TimeStr {
  const h = Math.floor(min / 60) % 24
  const m = min % 60
  return `${pad(h)}:${pad(m)}`
}

/** 计算 HH:mm-HH:mm 之间的分钟数（支持跨天） */
export function timeDiffMinutes(start: TimeStr, end: TimeStr): number {
  let diff = timeToMinutes(end) - timeToMinutes(start)
  if (diff < 0) diff += 24 * 60
  return diff
}

/** 分钟数 -> "X小时Y分钟" */
export function formatDuration(min: number): string {
  if (min < 60) return `${min}分钟`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m === 0 ? `${h}小时` : `${h}小时${m}分钟`
}

/** 获取某天的前后 N 天日期 */
export function addDays(date: DateStr, n: number): DateStr {
  const ts = dateToTs(date)
  return formatDate(ts + n * 24 * 3600 * 1000)
}

/** 周几（0=周日） */
export function dayOfWeek(date: DateStr): number {
  return new Date(dateToTs(date)).getDay()
}

/** 是否工作日 */
export function isWorkday(date: DateStr): boolean {
  const w = dayOfWeek(date)
  return w >= 1 && w <= 5
}

/** 友好时间显示（刚刚/X分钟前/X小时前） */
export function friendlyTime(ts: number): string {
  const diff = Date.now() - ts
  if (diff < 60 * 1000) return '刚刚'
  if (diff < 60 * 60 * 1000) return `${Math.floor(diff / 60000)}分钟前`
  if (diff < 24 * 3600 * 1000) return `${Math.floor(diff / 3600000)}小时前`
  if (diff < 7 * 24 * 3600 * 1000) return `${Math.floor(diff / 86400000)}天前`
  return formatDate(ts)
}

/** 生成唯一 ID */
export function genId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

/** 生成日期范围内的所有日期 */
export function dateRangeList(start: DateStr, end: DateStr): DateStr[] {
  const list: DateStr[] = []
  let cur = start
  while (cur <= end) {
    list.push(cur)
    cur = addDays(cur, 1)
  }
  return list
}

/** 最近 N 天日期列表 */
export function recentDays(n: number, endDate: DateStr = formatDate()): DateStr[] {
  const list: DateStr[] = []
  for (let i = n - 1; i >= 0; i--) list.push(addDays(endDate, -i))
  return list
}
