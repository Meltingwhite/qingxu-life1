/**
 * 轻序生活 - 数据种子服务
 * 首次启动注入示例数据，让用户立即看到完整闭环效果
 */

import { scheduleRepo, sleepRepo, todoRepo, accountRepo, emotionRepo, habitRepo, dietRepo, sportRepo, commuteRouteRepo, commuteRecordRepo, memoRepo, dietTargetStore, pointRepo } from '@/store/repositories'
import { logCommute } from '@/algorithms/commute'
import { formatDate, addDays, recentDays, timeToMinutes } from '@/utils/date'
import { Priority } from '@/types'

export function seedAll(): void {
  const today = formatDate()
  const hasData = scheduleRepo.all().length > 0
  if (hasData) return

  // 1. 日程示例（今日）
  scheduleRepo.add({
    title: '晨间冥想',
    date: today,
    startTime: '07:30',
    endTime: '07:50',
    category: 'health',
    priority: Priority.Normal,
    status: 'done',
    aiTagged: true,
    source: 'manual',
    remindOffset: 5
  })
  scheduleRepo.add({
    title: '项目周会',
    date: today,
    startTime: '10:00',
    endTime: '11:00',
    category: 'work',
    priority: Priority.High,
    status: 'pending',
    aiTagged: true,
    source: 'manual',
    remindOffset: 15
  })
  scheduleRepo.add({
    title: '阅读《心流》',
    date: today,
    startTime: '20:30',
    endTime: '21:15',
    category: 'study',
    priority: Priority.Normal,
    status: 'pending',
    aiTagged: true,
    source: 'manual',
    remindOffset: 5
  })

  // 2. 睡眠近 7 天
  recentDays(7).forEach((d, i) => {
    const isLate = i % 3 === 0
    sleepRepo.add({
      date: d,
      sleepTime: isLate ? '01:15' : '23:30',
      wakeTime: '07:30',
      duration: isLate ? 6 * 60 + 15 : 8 * 60,
      quality: isLate ? 3 : 4,
      isLateSleep: isLate,
      isEarlyWake: false,
      source: i === 6 ? 'manual' : 'auto'
    })
  })

  // 3. 待办
  todoRepo.add({ title: '完成需求文档', category: 'work', priority: Priority.High, status: 'pending', urgencyScore: 80, dueDate: today, dueTime: '18:00' })
  todoRepo.add({ title: '回复客户邮件', category: 'work', priority: Priority.Normal, status: 'done', urgencyScore: 60, dueDate: today, completedAt: Date.now() })
  todoRepo.add({ title: '买生日礼物', category: 'life', priority: Priority.Urgent, status: 'pending', urgencyScore: 90, dueDate: addDays(today, 2) })

  // 4. 记账近 7 天
  recentDays(7).forEach((d) => {
    accountRepo.add({ type: 'expense', amount: 25, category: 'food', tag: '午餐', date: d, source: 'manual', desc: '工作餐' })
    if (Math.random() > 0.5) accountRepo.add({ type: 'expense', amount: 12, category: 'transport', tag: '地铁', date: d, source: 'manual' })
  })
  accountRepo.add({ type: 'expense', amount: 280, category: 'fun', tag: '电影', date: addDays(today, -1), source: 'manual', desc: '周末观影' })
  accountRepo.add({ type: 'income', amount: 8000, category: 'other', tag: '工资', date: addDays(today, -3), source: 'manual' })

  // 5. 情绪近 7 天
  recentDays(7).forEach((d, i) => {
    const moods = ['great', 'good', 'normal', 'good', 'normal', 'good', 'great'] as const
    const scores = [5, 4, 3, 4, 3, 4, 5]
    emotionRepo.add({ date: d, mood: moods[i], score: scores[i], diary: i === 6 ? '今天完成了一直拖延的事，感觉轻松不少。' : '' })
  })

  // 6. 习惯
  const habit1 = habitRepo.add({ name: '晨起喝水', icon: '💧', type: 'life', targetWeek: 7, records: {}, streak: 5, maxStreak: 8, points: 40 })
  const habit2 = habitRepo.add({ name: '阅读 15 分钟', icon: '📖', type: 'study', targetWeek: 5, records: {}, streak: 3, maxStreak: 5, points: 25 })
  const habit3 = habitRepo.add({ name: '拉伸放松', icon: '🧘', type: 'health', targetWeek: 4, records: {}, streak: 2, maxStreak: 4, points: 15 })
  recentDays(7).forEach((d) => {
    if (Math.random() > 0.2) habitRepo.update(habit1.id, { records: { ...habitRepo.findById(habit1.id)!.records, [d]: true } })
    if (Math.random() > 0.3) habitRepo.update(habit2.id, { records: { ...habitRepo.findById(habit2.id)!.records, [d]: true } })
    if (Math.random() > 0.4) habitRepo.update(habit3.id, { records: { ...habitRepo.findById(habit3.id)!.records, [d]: true } })
  })

  // 7. 饮食目标
  dietTargetStore.set({
    goal: 'lose',
    height: 170,
    weight: 65,
    age: 28,
    gender: 'male',
    targetCalories: 1800,
    macroRatio: { carb: 0.4, protein: 0.35, fat: 0.25 }
  })

  // 8. 饮食今日
  dietRepo.add({ date: today, meal: 'breakfast', foodName: '燕麦牛奶', foodId: 'f_oat', portion: 50, calories: 184, carb: 30.8, protein: 7.5, fat: 3.4, fromPhoto: false })
  dietRepo.add({ date: today, meal: 'breakfast', foodName: '鸡蛋', foodId: 'f_egg', portion: 60, calories: 86, carb: 0.9, protein: 8.0, fat: 5.3, fromPhoto: false })
  dietRepo.add({ date: today, meal: 'lunch', foodName: '鸡胸肉', foodId: 'f_chicken', portion: 120, calories: 160, carb: 0, protein: 37.2, fat: 1.4, fromPhoto: false })
  dietRepo.add({ date: today, meal: 'lunch', foodName: '米饭', foodId: 'f_rice', portion: 150, calories: 174, carb: 38.9, protein: 3.9, fat: 0.5, fromPhoto: false })
  dietRepo.add({ date: today, meal: 'lunch', foodName: '西兰花', foodId: 'f_broccoli', portion: 150, calories: 51, carb: 6.5, protein: 6.2, fat: 0.9, fromPhoto: false })

  // 9. 运动近 3 天
  ;[0, 1, 2].forEach((i) => {
    const d = addDays(today, -i)
    if (i === 0) sportRepo.add({ date: d, type: 'walk', duration: 30, distance: 2000, steps: 3000, calories: 105, intensity: 3, source: 'auto' })
    else if (i === 1) sportRepo.add({ date: d, type: 'home', duration: 25, calories: 125, intensity: 4, source: 'manual' })
    else sportRepo.add({ date: d, type: 'stretch', duration: 15, calories: 37, intensity: 2, source: 'manual' })
  })

  // 10. 通勤路线
  const route = commuteRouteRepo.add({
    name: '家 → 公司',
    mode: 'subway',
    duration: 45,
    distance: 12,
    cost: 6,
    from: '家',
    to: '公司',
    isWorkday: true,
    remindOffset: 30
  })
  commuteRouteRepo.add({
    name: '公司 → 家',
    mode: 'subway',
    duration: 50,
    distance: 12,
    cost: 6,
    from: '公司',
    to: '家',
    isWorkday: true,
    remindOffset: 15
  })
  // 通勤记录近 5 个工作日
  recentDays(7).filter((d) => new Date(d).getDay() >= 1 && new Date(d).getDay() <= 5).slice(-5).forEach((d) => {
    logCommute({ routeId: route.id, date: d })
  })

  // 11. 备忘
  memoRepo.add({ title: '取干洗的衣服', category: 'life', remindAt: Date.now() + 3600 * 1000, status: 'pending' })
  memoRepo.add({ title: '给妈妈打电话', category: 'family', status: 'pending' })
  memoRepo.add({ title: '续费会员', category: 'life', status: 'done', doneAt: Date.now() - 86400000 })
}
