/**
 * 轻序生活 - 核心算法：饮食运动热量缺口计算 + 营养分析
 */

import type { DietRecord, SportRecord, DietTarget, MealType } from '@/types'
import { dietRepo, sportRepo, dietTargetStore } from '@/store/repositories'
import { FOOD_DATABASE, SPORT_TYPE_MAP, DIET_GOAL_MAP } from '@/constants'
import { formatDate, dateToTs } from '@/utils/date'

/** 计算 BMR 基础代谢（Mifflin-St Jeor 公式） */
export function calcBMR(target: DietTarget): number {
  const { weight, height, age, gender } = target
  const base = 10 * weight + 6.25 * height - 5 * age
  return gender === 'male' ? base + 5 : base - 161
}

/** 根据目标计算每日目标热量 */
export function calcTargetCalories(target: Omit<DietTarget, 'targetCalories' | 'macroRatio'>): { calories: number; macroRatio: { carb: number; protein: number; fat: number } } {
  const bmr = calcBMR({ ...target, targetCalories: 0, macroRatio: { carb: 0, protein: 0, fat: 0 } })
  const tdee = bmr * 1.4 // 轻度活动系数
  const ratio = DIET_GOAL_MAP[target.goal].ratio
  let calories = tdee
  if (target.goal === 'lose') calories = tdee - 400
  else if (target.goal === 'gain') calories = tdee + 300
  else if (target.goal === 'sugar') calories = tdee - 100
  return { calories: Math.round(calories), macroRatio: ratio }
}

/** 当日饮食摄入统计 */
export interface DietDailyStat {
  totalCalories: number
  totalCarb: number
  totalProtein: number
  totalFat: number
  byMeal: Record<MealType, { calories: number; count: number }>
  targetCalories: number
  /** 摄入 - 目标 */
  calorieDiff: number
  /** 营养达标评分 0-100 */
  healthScore: number
}

export function dietDailyStat(date: string = formatDate()): DietDailyStat {
  const records = dietRepo.find((r) => r.date === date)
  const target = dietTargetStore.get()
  const targetCalories = target?.targetCalories || 2000
  const macroRatio = target?.macroRatio || DIET_GOAL_MAP.normal.ratio

  const byMeal: Record<MealType, { calories: number; count: number }> = {
    breakfast: { calories: 0, count: 0 },
    lunch: { calories: 0, count: 0 },
    dinner: { calories: 0, count: 0 },
    snack: { calories: 0, count: 0 }
  }
  let totalCalories = 0, totalCarb = 0, totalProtein = 0, totalFat = 0
  records.forEach((r) => {
    totalCalories += r.calories
    totalCarb += r.carb
    totalProtein += r.protein
    totalFat += r.fat
    byMeal[r.meal].calories += r.calories
    byMeal[r.meal].count++
  })

  // 健康评分：热量接近目标 + 营养均衡
  const calorieScore = Math.max(0, 100 - Math.abs(totalCalories - targetCalories) / targetCalories * 100)
  const targetCarb = targetCalories * macroRatio.carb / 4
  const targetProtein = targetCalories * macroRatio.protein / 4
  const targetFat = targetCalories * macroRatio.fat / 9
  const macroScore = (scoreMacro(totalCarb, targetCarb) + scoreMacro(totalProtein, targetProtein) + scoreMacro(totalFat, targetFat)) / 3
  const healthScore = Math.round(calorieScore * 0.5 + macroScore * 0.5)

  return {
    totalCalories: Math.round(totalCalories),
    totalCarb: Math.round(totalCarb * 10) / 10,
    totalProtein: Math.round(totalProtein * 10) / 10,
    totalFat: Math.round(totalFat * 10) / 10,
    byMeal,
    targetCalories,
    calorieDiff: Math.round(totalCalories - targetCalories),
    healthScore
  }
}

function scoreMacro(actual: number, target: number): number {
  if (target === 0) return 100
  const ratio = actual / target
  if (ratio <= 1) return ratio * 100
  return Math.max(0, 100 - (ratio - 1) * 100)
}

/** 当日运动消耗统计 */
export interface SportDailyStat {
  totalCalories: number
  totalDuration: number
  byType: Record<string, { calories: number; duration: number; count: number }>
}

export function sportDailyStat(date: string = formatDate()): SportDailyStat {
  const records = sportRepo.find((r) => r.date === date)
  const byType: Record<string, { calories: number; duration: number; count: number }> = {}
  let totalCalories = 0, totalDuration = 0
  records.forEach((r) => {
    totalCalories += r.calories
    totalDuration += r.duration
    if (!byType[r.type]) byType[r.type] = { calories: 0, duration: 0, count: 0 }
    byType[r.type].calories += r.calories
    byType[r.type].duration += r.duration
    byType[r.type].count++
  })
  return { totalCalories: Math.round(totalCalories), totalDuration: Math.round(totalDuration), byType }
}

/** 热量缺口 = 目标摄入 - 实际摄入 + 运动消耗 */
export interface CalorieGapResult {
  intake: number
  burn: number
  target: number
  /** 缺口 = 目标 - 摄入 + 消耗（正数=缺口，减脂友好） */
  gap: number
  /** 状态描述 */
  status: 'deficit' | 'balance' | 'surplus'
  advice: string
}

export function calorieGap(date: string = formatDate()): CalorieGapResult {
  const diet = dietDailyStat(date)
  const sport = sportDailyStat(date)
  const intake = diet.totalCalories
  const burn = sport.totalCalories
  const target = diet.targetCalories
  // 减脂场景：缺口 = 目标 - 摄入 + 消耗（希望为正）
  // 增肌场景：希望为负（盈余）
  const gap = target - intake + burn
  let status: CalorieGapResult['status'] = 'balance'
  if (gap > 200) status = 'deficit'
  else if (gap < -200) status = 'surplus'

  const targetGoal = dietTargetStore.get()?.goal || 'normal'
  let advice = '今日能量收支平衡，保持节奏。'
  if (targetGoal === 'lose') {
    if (status === 'deficit') advice = `今日热量缺口 ${gap} kcal，减脂节奏良好，注意补充蛋白质防止肌肉流失。`
    else if (status === 'surplus') advice = `今日热量盈余 ${-gap} kcal，建议增加 ${-gap} kcal 的运动消耗，或减少高糖零食。`
    else advice = '热量基本平衡，可适当增加运动量制造缺口。'
  } else if (targetGoal === 'gain') {
    if (status === 'surplus') advice = `今日热量盈余 ${-gap} kcal，增肌窗口良好，配合训练更佳。`
    else advice = '热量缺口偏大，建议增加优质碳水与蛋白摄入。'
  }

  return { intake, burn, target, gap: Math.round(gap), status, advice }
}

/** 按食物名查营养（支持模糊匹配） */
export function findFood(name: string): DietRecord['foodId'] | undefined {
  const food = FOOD_DATABASE.find((f) => f.name === name) || FOOD_DATABASE.find((f) => f.name.includes(name) || name.includes(f.name))
  return food?.id
}

/** 根据食物 id + 份量计算营养 */
export function calcFoodNutrition(foodId: string, portion: number) {
  const food = FOOD_DATABASE.find((f) => f.id === foodId)
  if (!food) return null
  const ratio = portion / 100
  return {
    foodName: food.name,
    portion,
    calories: Math.round(food.calories * ratio),
    carb: Math.round(food.carb * ratio * 10) / 10,
    protein: Math.round(food.protein * ratio * 10) / 10,
    fat: Math.round(food.fat * ratio * 10) / 10
  }
}

/** 计算运动消耗（基于 MET） */
export function calcSportCalories(type: keyof typeof SPORT_TYPE_MAP, durationMin: number, weightKg: number = 60, intensity: number = 3): number {
  const met = SPORT_TYPE_MAP[type].met * (0.8 + intensity * 0.13)
  return Math.round((met * weightKg * durationMin) / 60)
}

/** AI 推荐食谱（基于目标 + 当前营养缺口） */
export function recommendRecipe(date: string = formatDate()): string[] {
  const stat = dietDailyStat(date)
  const target = dietTargetStore.get()
  const goal = target?.goal || 'normal'
  const recs: string[] = []
  const remaining = stat.targetCalories - stat.totalCalories

  if (remaining > 300) {
    if (goal === 'lose') recs.push('鸡胸肉 + 西兰花 + 糙米饭（约 450 kcal，高蛋白低脂）')
    else if (goal === 'gain') recs.push('牛肉意面 + 鸡蛋 + 全麦面包（约 600 kcal，碳蛋充足）')
    else recs.push('清蒸鱼 + 时蔬 + 杂粮饭（约 400 kcal，均衡轻负担）')
  } else if (remaining > 100) {
    recs.push('蔬菜沙拉 + 水煮蛋（约 200 kcal，轻量补充）')
    recs.push('一杯无糖酸奶 + 一份水果（约 150 kcal）')
  } else {
    recs.push('今日摄入已达标，建议以饮水或低卡蔬菜为主，避免额外热量。')
  }

  if (stat.totalProtein < (target?.targetCalories || 2000) * 0.2 / 4) {
    recs.push('今日蛋白质摄入偏低，建议补充鸡蛋、鸡胸肉或豆腐。')
  }
  if (stat.totalFat > (target?.targetCalories || 2000) * 0.3 / 9) {
    recs.push('今日脂肪摄入偏高，下顿选择清淡烹调方式。')
  }
  return recs
}

/** 饮食避雷清单（基于目标） */
export function dietAvoidList(): string[] {
  const target = dietTargetStore.get()
  const goal = target?.goal || 'normal'
  const list: Record<string, string[]> = {
    lose: ['油炸食品', '含糖饮料', '糕点甜食', '高热量零食', '夜宵'],
    gain: ['空腹有氧', '过度节食', '单一蛋白来源'],
    health: ['过咸腌制', '加工肉类', '反式脂肪'],
    sugar: ['白砂糖', '含糖饮料', '精制糕点', '高糖水果罐头'],
    normal: []
  }
  return list[goal] || []
}

/** 周饮食统计 */
export function dietWeeklyStat(endDate: string = formatDate()) {
  const days: string[] = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date(dateToTs(endDate) - i * 86400000)
    days.push(formatDate(d))
  }
  return days.map((d) => ({ date: d, ...dietDailyStat(d) }))
}

/** 周运动统计 */
export function sportWeeklyStat(endDate: string = formatDate()) {
  const days: string[] = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date(dateToTs(endDate) - i * 86400000)
    days.push(formatDate(d))
  }
  return days.map((d) => ({ date: d, ...sportDailyStat(d) }))
}
