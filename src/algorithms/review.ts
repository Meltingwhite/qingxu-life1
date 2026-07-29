/**
 * 轻序生活 - 核心算法：全域月度智能复盘
 * 汇总作息、任务、消费、情绪、习惯、饮食、运动、通勤八大维度
 */

import type { MonthlyReview } from '@/types'
import { reviewRepo, sleepRepo, scheduleRepo, todoRepo, accountRepo, emotionRepo, habitRepo, dietRepo, sportRepo, commuteRecordRepo, pointRepo } from '@/store/repositories'
import { monthRange, formatDate, dateToTs, recentDays } from '@/utils/date'
import { dietDailyStat, sportDailyStat, calorieGap } from './calorie'
import { commuteMonthlyStat, commuteEfficiencyGrade } from './commute'

/** 计算单维度得分 0-100 */
function clamp(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)))
}

/** 生成月度复盘 */
export function generateMonthlyReview(month: string): MonthlyReview {
  const { start, end } = monthRange(month)
  const inMonth = <T extends { date: string }>(list: T[]) => list.filter((x) => {
    const ts = dateToTs(x.date)
    return ts >= start && ts <= end
  })
  /** 通用月份内过滤（支持自定义日期字段） */
  const inMonthBy = <T>(list: T[], getDate: (x: T) => string) => list.filter((x) => {
    const ts = dateToTs(getDate(x))
    return ts >= start && ts <= end
  })

  /* 1. 作息维度 */
  const sleeps = inMonth(sleepRepo.all())
  const sleepDurations = sleeps.map((s) => s.duration)
  const avgSleep = sleepDurations.length ? sleepDurations.reduce((a, b) => a + b, 0) / sleepDurations.length : 0
  const lateCount = sleeps.filter((s) => s.isLateSleep).length
  const avgQuality = sleeps.length ? sleeps.reduce((a, b) => a + b.quality, 0) / sleeps.length : 0
  const sleepScore = clamp((avgSleep / (8 * 60)) * 50 + (avgQuality / 5) * 30 + (1 - lateCount / Math.max(sleeps.length, 1)) * 20)

  /* 2. 日程维度 */
  const schedules = inMonth(scheduleRepo.all())
  const scheduleDone = schedules.filter((s) => s.status === 'done').length
  const scheduleScore = clamp(schedules.length ? (scheduleDone / schedules.length) * 100 : 60)

  /* 3. 待办维度（TodoItem 无 date 字段，使用 dueDate 或 createdAt 兜底） */
  const todos = inMonthBy(todoRepo.all(), (t) => t.dueDate || formatDate(t.createdAt))
  const todoDone = todos.filter((t) => t.status === 'done').length
  const todoScore = clamp(todos.length ? (todoDone / todos.length) * 100 : 60)

  /* 4. 消费维度 */
  const accounts = inMonth(accountRepo.all())
  const expense = accounts.filter((a) => a.type === 'expense').reduce((s, a) => s + a.amount, 0)
  const invalidExpense = accounts.filter((a) => a.type === 'expense' && (a.category === 'fun' || a.category === 'other') && a.amount > 200).reduce((s, a) => s + a.amount, 0)
  const invalidRate = expense > 0 ? invalidExpense / expense : 0
  const accountScore = clamp(100 - invalidRate * 200)

  /* 5. 情绪维度 */
  const emotions = inMonth(emotionRepo.all())
  const avgMood = emotions.length ? emotions.reduce((s, e) => s + e.score, 0) / emotions.length : 3
  const emotionScore = clamp((avgMood / 5) * 100)

  /* 6. 习惯维度 */
  const habits = habitRepo.all()
  const habitDays = recentDays(30)
  let habitDoneTotal = 0, habitTargetTotal = 0
  habits.forEach((h) => {
    habitDays.forEach((d) => {
      if (d >= formatDate(start) && d <= formatDate(end)) {
        habitTargetTotal++
        if (h.records[d]) habitDoneTotal++
      }
    })
  })
  const habitScore = clamp(habitTargetTotal ? (habitDoneTotal / habitTargetTotal) * 100 : 60)

  /* 7. 饮食维度 */
  const dietRecords = inMonth(dietRepo.all())
  const dietDays = new Set(dietRecords.map((r) => r.date))
  let dietScoreSum = 0
  dietDays.forEach((d) => { dietScoreSum += dietDailyStat(d).healthScore })
  const dietScore = clamp(dietDays.size ? dietScoreSum / dietDays.size : 60)

  /* 8. 运动维度 */
  const sports = inMonth(sportRepo.all())
  const sportDays = new Set(sports.map((s) => s.date)).size
  const sportTotalMin = sports.reduce((s, x) => s + x.duration, 0)
  const sportScore = clamp((sportDays / 22) * 50 + Math.min(sportTotalMin / (22 * 30), 1) * 50)

  /* 9. 通勤维度 */
  const commuteStat = commuteMonthlyStat(month)
  const { grade: commuteGrade } = commuteEfficiencyGrade(commuteStat)
  const commuteGradeMap: Record<string, number> = { S: 100, A: 85, B: 70, C: 55, D: 40 }
  const commuteScore = clamp(commuteGradeMap[commuteGrade] || 60)

  const dimensions = {
    sleep: sleepScore,
    schedule: scheduleScore,
    todo: todoScore,
    account: accountScore,
    emotion: emotionScore,
    habit: habitScore,
    diet: dietScore,
    sport: sportScore,
    commute: commuteScore
  }

  const score = Math.round(
    dimensions.sleep * 0.12 + dimensions.schedule * 0.12 + dimensions.todo * 0.1 +
    dimensions.account * 0.1 + dimensions.emotion * 0.12 + dimensions.habit * 0.12 +
    dimensions.diet * 0.12 + dimensions.sport * 0.12 + dimensions.commute * 0.08
  )

  let grade = 'C'
  if (score >= 90) grade = 'S'
  else if (score >= 80) grade = 'A'
  else if (score >= 70) grade = 'B'
  else if (score >= 60) grade = 'C'
  else grade = 'D'

  /* 亮点 & 问题 */
  const highlights: string[] = []
  const problems: string[] = []
  const sortedDims = Object.entries(dimensions).sort((a, b) => b[1] - a[1])
  const dimLabel: Record<string, string> = {
    sleep: '作息', schedule: '日程', todo: '待办', account: '消费',
    emotion: '情绪', habit: '习惯', diet: '饮食', sport: '运动', commute: '通勤'
  }
  sortedDims.slice(0, 3).forEach(([k, v]) => {
    if (v >= 75) highlights.push(`${dimLabel[k]}管理表现出色（${v} 分）`)
  })
  sortedDims.slice(-3).forEach(([k, v]) => {
    if (v < 60) problems.push(`${dimLabel[k]}维度有待提升（仅 ${v} 分）`)
  })
  if (lateCount > 10) problems.push(`本月熬夜 ${lateCount} 次，作息不规律`)
  if (invalidRate > 0.2) problems.push(`无效消费占比 ${(invalidRate * 100).toFixed(0)}%，消费需更有规划`)

  /* 优化建议 */
  const suggestions: string[] = []
  if (dimensions.sleep < 70) suggestions.push('建议固定入睡时间，提前 30 分钟放下手机，逐步改善作息。')
  if (dimensions.sport < 70) suggestions.push('每周增加 2 次轻运动，从步行或拉伸开始，避免久坐。')
  if (dimensions.diet < 70) suggestions.push('记录三餐热量，控制高糖零食，蛋白质摄入需提升。')
  if (dimensions.account < 70) suggestions.push('设定月度消费预算，娱乐类支出优先规划再消费。')
  if (dimensions.emotion < 70) suggestions.push('每天 1 分钟情绪记录，配合 AI 疏导释放压力。')
  if (suggestions.length === 0) suggestions.push('整体状态良好，保持当前节奏，向更高综合评级迈进。')

  /* 下月优化方案 */
  const nextPlan: string[] = []
  const lowest = sortedDims[sortedDims.length - 1]
  nextPlan.push(`重点突破：${dimLabel[lowest[0]]}（目标提升至 75 分）`)
  nextPlan.push(`保持优势：${dimLabel[sortedDims[0][0]]}（维持 ${sortedDims[0][1]} 分）`)
  nextPlan.push(`每日积分目标：30 分，养成稳定自律节奏`)
  if (dimensions.diet < 75 && dimensions.sport < 75) {
    nextPlan.push('建立饮食-运动热量缺口闭环：每周 3 次轻运动 + 三餐均衡记录')
  }
  if (commuteScore < 75) {
    nextPlan.push('优化通勤：错峰出门 + 通勤碎片任务，把通勤时间变成成长时间')
  }

  const review: Omit<MonthlyReview, 'id'> = {
    month,
    grade,
    score,
    dimensions,
    highlights,
    problems,
    suggestions,
    nextPlan,
    generatedAt: Date.now()
  }
  const saved = reviewRepo.add(review)
  return saved
}

/** 获取某月复盘（不存在则生成） */
export function getOrCreateMonthlyReview(month: string): MonthlyReview {
  const exist = reviewRepo.findOne((r) => r.month === month)
  if (exist) return exist
  return generateMonthlyReview(month)
}

/** 当月实时复盘预览（不落库） */
export function previewCurrentMonth(): MonthlyReview {
  const month = formatDate().slice(0, 7)
  return generateMonthlyReview(month)
}

/** 综合生活状态评级文案 */
export function lifeGradeText(grade: string): { title: string; desc: string } {
  const map: Record<string, { title: string; desc: string }> = {
    S: { title: '自律大师', desc: '你的生活秩序感拉满，继续保持这份从容。' },
    A: { title: '稳步向上', desc: '状态良好，再优化几个细节就能更上一层。' },
    B: { title: '渐入佳境', desc: '基础不错，针对薄弱项稍加用力即可。' },
    C: { title: '需要关注', desc: '生活有些松散，让我们一起把它理顺。' },
    D: { title: '重新出发', desc: '别担心，从一件小事开始，慢慢找回节奏。' }
  }
  return map[grade] || map.C
}
