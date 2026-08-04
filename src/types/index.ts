/**
 * 轻序生活 - 全模块类型定义
 * 覆盖日程、作息、待办、记账、情绪、习惯、饮食、运动、通勤、复盘、备忘、碎片、AI 助手
 */

/* ============ 通用基础 ============ */

/** 日期字符串 YYYY-MM-DD */
export type DateStr = string
/** 时间字符串 HH:mm */
export type TimeStr = string
/** 时间戳 */
export type Ts = number

/** 通用分页 */
export interface PageResult<T> {
  list: T[]
  total: number
}

/* ============ 1. 日程待办 ============ */

/** 事项优先级权重（数值越高越紧急） */
export enum Priority {
  Low = 1,
  Normal = 2,
  High = 3,
  Urgent = 4
}

/** 事项类别 */
export type ScheduleCategory = 'work' | 'study' | 'life' | 'health' | 'social' | 'other'

/** 日程状态 */
export type ScheduleStatus = 'pending' | 'doing' | 'done' | 'skipped' | 'expired'

/** 日程事项 */
export interface ScheduleItem {
  id: string
  title: string
  desc?: string
  date: DateStr
  startTime: TimeStr
  endTime: TimeStr
  category: ScheduleCategory
  priority: Priority
  status: ScheduleStatus
  /** AI 自动归类标记 */
  aiTagged: boolean
  /** 来源模块（联动用）：commute/diet/sport/sleep/manual */
  source: 'manual' | 'commute' | 'diet' | 'sport' | 'sleep'
  /** 关联 ID */
  refId?: string
  /** 提醒偏移（分钟，提前提醒） */
  remindOffset: number
  createdAt: Ts
  updatedAt?: Ts
}

/* ============ 2. 作息睡眠 ============ */

/** 睡眠记录 */
export interface SleepRecord {
  id: string
  date: DateStr
  /** 入睡时间 HH:mm */
  sleepTime: TimeStr
  /** 起床时间 HH:mm */
  wakeTime: TimeStr
  /** 睡眠时长（分钟） */
  duration: number
  /** 睡眠质量 1-5 */
  quality: number
  /** 是否熬夜（入睡晚于 01:00） */
  isLateSleep: boolean
  /** 是否早起（起床早于 06:00） */
  isEarlyWake: boolean
  /** 记录方式 */
  source: 'manual' | 'auto'
  createdAt: Ts
}

/** 作息月度统计 */
export interface SleepMonthlyStat {
  avgDuration: number
  avgSleepTime: TimeStr
  avgWakeTime: TimeStr
  lateSleepCount: number
  earlyWakeCount: number
  avgQuality: number
  trend: { date: DateStr; duration: number }[]
}

/* ============ 3. 待办 ============ */

export type TodoStatus = 'pending' | 'done' | 'expired'

/** 待办事项 */
export interface TodoItem {
  id: string
  title: string
  desc?: string
  category: ScheduleCategory
  priority: Priority
  status: TodoStatus
  /** 截止日期 */
  dueDate?: DateStr
  /** 截止时间 */
  dueTime?: TimeStr
  /** 紧急度评分（AI 计算 0-100） */
  urgencyScore: number
  /** 完成时间 */
  completedAt?: Ts
  createdAt: Ts
  updatedAt?: Ts
}

/* ============ 4. 记账 ============ */

export type AccountType = 'income' | 'expense'
export type AccountCategory = 'food' | 'transport' | 'life' | 'study' | 'health' | 'fun' | 'other'

/** 账单条目 */
export interface AccountRecord {
  id: string
  type: AccountType
  amount: number
  category: AccountCategory
  /** 自定义标签 */
  tag?: string
  desc?: string
  date: DateStr
  /** 来源：manual / commute（通勤自动同步） */
  source: 'manual' | 'commute' | 'diet'
  refId?: string
  createdAt: Ts
}

/** 月度消费复盘 */
export interface AccountMonthlyStat {
  totalIncome: number
  totalExpense: number
  balance: number
  byCategory: Record<AccountCategory, number>
  /** 无效消费（金额大且类别为 fun/other） */
  invalidExpense: number
  trend: { date: DateStr; expense: number }[]
}

/* ============ 5. 情绪 ============ */

export type Mood = 'great' | 'good' | 'normal' | 'bad' | 'awful'

/** 情绪记录 */
export interface EmotionRecord {
  id: string
  date: DateStr
  mood: Mood
  /** 情绪分数 1-5（great=5） */
  score: number
  /** 情绪日记 */
  diary?: string
  /** 触发事件标签 */
  triggers?: string[]
  createdAt: Ts
}

/** AI 疏导对话 */
export interface EmotionChat {
  id: string
  role: 'user' | 'ai'
  content: string
  ts: Ts
}

/* ============ 6. 习惯 ============ */

export type HabitType = 'life' | 'study' | 'work' | 'health'

/** 习惯项 */
export interface Habit {
  id: string
  name: string
  icon: string
  type: HabitType
  /** 目标频率（次/周） */
  targetWeek: number
  /** 打卡记录：日期 -> 是否完成 */
  records: Record<DateStr, boolean>
  /** 当前连续天数 */
  streak: number
  /** 历史最长连续 */
  maxStreak: number
  /** 累计积分 */
  points: number
  createdAt: Ts
}

/** 每日成长小结 */
export interface DailyGrowth {
  date: DateStr
  habitsDone: number
  habitsTotal: number
  pointsGain: number
  tasksDone: number
  note: string
}

/* ============ 7. 饮食 ============ */

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack'
export type DietGoal = 'normal' | 'lose' | 'gain' | 'health' | 'sugar'

/** 食物营养数据 */
export interface FoodItem {
  id: string
  name: string
  /** 每 100g 热量 kcal */
  calories: number
  /** 碳水 g */
  carb: number
  /** 蛋白质 g */
  protein: number
  /** 脂肪 g */
  fat: number
  /** 默认份量 g */
  defaultPortion: number
  /** 分类 */
  category: 'grain' | 'meat' | 'veg' | 'fruit' | 'dairy' | 'drink' | 'snack' | 'other'
}

/** 饮食记录 */
export interface DietRecord {
  id: string
  date: DateStr
  meal: MealType
  foodName: string
  foodId?: string
  /** 份量 g */
  portion: number
  calories: number
  carb: number
  protein: number
  fat: number
  /** 是否拍照识别 */
  fromPhoto: boolean
  /** 图片临时路径 */
  photoPath?: string
  createdAt: Ts
}

/** 饮食目标 */
export interface DietTarget {
  goal: DietGoal
  height: number
  weight: number
  age: number
  gender: 'male' | 'female'
  /** 每日目标热量 */
  targetCalories: number
  /** 三大营养比例 */
  macroRatio: { carb: number; protein: number; fat: number }
}

/** 饮水记录 */
export interface WaterRecord {
  date: DateStr
  /** 毫升 */
  amount: number
  target: number
}

/* ============ 8. 运动 ============ */

export type SportType = 'run' | 'walk' | 'cycle' | 'stretch' | 'home' | 'commute'

/** 运动记录 */
export interface SportRecord {
  id: string
  date: DateStr
  type: SportType
  /** 时长 分钟 */
  duration: number
  /** 距离 米（步行/跑步/骑行） */
  distance?: number
  /** 步数 */
  steps?: number
  /** 消耗热量 kcal */
  calories: number
  /** 强度 1-5 */
  intensity: number
  /** 来源 */
  source: 'manual' | 'auto' | 'commute'
  createdAt: Ts
}

/** 运动计划 */
export interface SportPlan {
  id: string
  date: DateStr
  type: SportType
  duration: number
  /** 建议时段 */
  suggestTime: TimeStr
  reason: string
  done: boolean
}

/* ============ 9. 通勤 ============ */

export type CommuteMode = 'walk' | 'bike' | 'bus' | 'subway' | 'car' | 'mix'

/** 通勤路线 */
export interface CommuteRoute {
  id: string
  name: string
  mode: CommuteMode
  /** 时长 分钟 */
  duration: number
  /** 距离 km */
  distance: number
  /** 单程花费 */
  cost: number
  /** 出发地 */
  from: string
  /** 目的地 */
  to: string
  /** 是否工作日固定 */
  isWorkday: boolean
  /** 提醒偏移分钟 */
  remindOffset: number
}

/** 通勤记录 */
export interface CommuteRecord {
  id: string
  date: DateStr
  routeId: string
  routeName: string
  mode: CommuteMode
  duration: number
  cost: number
  /** 是否延误 */
  delayed: boolean
  /** 是否天气调整 */
  weatherAdjusted: boolean
  createdAt: Ts
}

/* ============ 10. 备忘录 ============ */

export type MemoStatus = 'pending' | 'done' | 'expired' | 'archived'

/** 备忘事项 */
export interface MemoItem {
  id: string
  title: string
  desc?: string
  category: 'life' | 'work' | 'family' | 'other'
  remindAt?: Ts
  status: MemoStatus
  createdAt: Ts
  doneAt?: Ts
}

/* ============ 11. 碎片时间 ============ */

export type FragmentTask = 'word' | 'read' | 'meditate' | 'stretch' | 'review' | 'plan'

/** 空闲时段 */
export interface FreeSlot {
  date: DateStr
  start: TimeStr
  end: TimeStr
  /** 分钟 */
  duration: number
  /** 推荐任务 */
  suggestedTask: FragmentTask
  reason: string
}

/* ============ 12. 月度复盘 ============ */

export interface MonthlyReview {
  id: string
  month: string
  /** 综合评级 S/A/B/C/D */
  grade: string
  score: number
  dimensions: {
    sleep: number
    schedule: number
    todo: number
    account: number
    emotion: number
    habit: number
    diet: number
    sport: number
    commute: number
  }
  highlights: string[]
  problems: string[]
  suggestions: string[]
  /** 下月优化方案 */
  nextPlan: string[]
  generatedAt: Ts
  createdAt?: Ts
}

/* ============ 13. AI 助手 ============ */

export interface AIChatMessage {
  id: string
  role: 'user' | 'ai'
  content: string
  /** 关联动作 */
  action?: {
    type: 'modify_schedule' | 'optimize_plan' | 'add_record' | 'query'
    payload?: any
  }
  ts: Ts
}

export interface AIIntent {
  intent: 'chat' | 'schedule_modify' | 'plan_optimize' | 'emotion_soothe' | 'data_query' | 'error_correct'
  confidence: number
  entities?: Record<string, any>
}

/* ============ 用户设置 ============ */

/** 身份标签 */
export type IdentityTag = 'student' | 'worker' | 'freelancer' | 'home' | 'other'

/** AI 对话语气风格 */
export type AITone = 'gentle' | 'concise' | 'humorous'

/** 数据报告周期 */
export type ReportCycle = 'daily' | 'weekly' | 'monthly'

/** 用户核心生活目标选项 */
export type CoreGoal =
  | 'lose_weight' | 'build_muscle' | 'improve_sleep' | 'reduce_stress'
  | 'better_diet' | 'regular_routine' | 'time_management' | 'save_money'
  | 'mood_balance' | 'habit_formation' | 'fitness' | 'self_growth'

export interface UserProfile {
  nickname: string
  avatar: string
  birthDate?: DateStr
  gender?: 'male' | 'female'
  /** 每日目标积分 */
  dailyPointTarget: number
  /** 是否开启熬夜预警 */
  lateSleepWarn: boolean
  /** 是否开启通勤提醒 */
  commuteRemind: boolean
  /** 主题 */
  theme: 'morandi' | 'warm'
  createdAt: Ts

  /* ===== 首次引导填写扩展字段 ===== */
  /** 常住城市 */
  city?: string
  /** 身高 cm */
  height?: number
  /** 体重 kg */
  weight?: number
  /** 身份标签 */
  identityTag?: IdentityTag
  /** 日常起床时间 */
  wakeTime?: TimeStr
  /** 日常入睡时间 */
  sleepTime?: TimeStr
  /** 每周休息天数 */
  restDaysPerWeek?: number
  /** 通勤方式 */
  commuteMode?: CommuteMode
  /** 核心生活目标（最多 3 项） */
  coreGoals?: CoreGoal[]
  /** 自定义补充目标 */
  customGoal?: string
  /** 过敏信息 */
  allergies?: string
  /** 饮食禁忌 */
  dietRestrictions?: string
  /** 身体困扰 */
  bodyIssues?: string
  /** 运动喜好 */
  sportPreference?: string
  /** 每周可运动时长（分钟） */
  weeklySportMinutes?: number
  /** 口味偏好 */
  tastePreference?: string
  /** 预算（月度，元） */
  budget?: number
  /** 个人爱好 */
  hobbies?: string
  /** AI 对话语气风格 */
  aiTone?: AITone
  /** 消息推送设置 */
  pushNotification?: boolean
  /** 数据报告周期 */
  reportCycle?: ReportCycle
  /** 是否已完成引导填写 */
  onboarded?: boolean
}

/* ============ 专属生活规划方案 ============ */

/** 规划方案板块 */
export interface PlanSection {
  title: string
  icon: string
  content: string
}

/** 7 天行动计划单日 */
export interface PlanDay {
  day: number
  title: string
  tasks: string[]
}

/** 完整专属规划方案 */
export interface LifePlan {
  id: string
  /** 关联用户昵称 */
  nickname: string
  /** BMI 值 */
  bmi: number
  /** BMI 解读 */
  bmiLabel: string
  /** 五大板块 */
  sections: PlanSection[]
  /** 7 天行动计划 */
  actionPlan: PlanDay[]
  /** 结尾提示 */
  closingNote: string
  /** 生成时间 */
  generatedAt: Ts
  createdAt: Ts
}

/* ============ 积分 ============ */

export interface PointRecord {
  id: string
  date: DateStr
  source: 'habit' | 'sport' | 'diet' | 'sleep' | 'todo' | 'schedule'
  refId?: string
  desc: string
  points: number
  ts: Ts
}

/* ============ 提醒 ============ */

export interface Reminder {
  id: string
  title: string
  desc?: string
  triggerAt: Ts
  source: string
  refId?: string
  fired: boolean
}
