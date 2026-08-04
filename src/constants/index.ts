/**
 * 轻序生活 - 全局常量
 */

import type { FoodItem, SportType } from '@/types'

/* ============ 主题色（与 uni.scss 同步，供 JS 使用） ============ */
export const THEME = {
  primary: '#6E9B8F',
  primaryLight: '#9DBDB3',
  primarySoft: '#E8F0ED',
  cream: '#F7F4EE',
  bg: '#F4F8F8',
  card: '#FFFFFF',
  text: '#3C4A47',
  textSecondary: '#7A8B87',
  success: '#7FB069',
  warning: '#E6A87D',
  danger: '#D98C7F',
  info: '#8DA9C4',
  purple: '#A89BC4'
} as const

/* ============ 心情映射 ============ */
export const MOOD_MAP = {
  great: { label: '很棒', score: 5, color: '#7FB069', emoji: '😊' },
  good: { label: '不错', score: 4, color: '#9DBDB3', emoji: '🙂' },
  normal: { label: '一般', score: 3, color: '#8DA9C4', emoji: '😐' },
  bad: { label: '低落', score: 2, color: '#E6A87D', emoji: '😟' },
  awful: { label: '糟糕', score: 1, color: '#D98C7F', emoji: '😢' }
} as const

/* ============ 优先级映射 ============ */
export const PRIORITY_MAP = {
  1: { label: '低', color: '#9DBDB3' },
  2: { label: '中', color: '#8DA9C4' },
  3: { label: '高', color: '#E6A87D' },
  4: { label: '紧急', color: '#D98C7F' }
} as const

/* ============ 类别映射 ============ */
export const CATEGORY_MAP = {
  work: { label: '工作', icon: '💼', color: '#8DA9C4' },
  study: { label: '学习', icon: '📚', color: '#A89BC4' },
  life: { label: '生活', icon: '🌿', color: '#7FB069' },
  health: { label: '健康', icon: '💧', color: '#6E9B8F' },
  social: { label: '社交', icon: '🤝', color: '#E6A87D' },
  other: { label: '其他', icon: '✨', color: '#B0BFBB' }
} as const

/* ============ 账单类别 ============ */
export const ACCOUNT_CATEGORY_MAP = {
  food: { label: '饮食', icon: '🍱', color: '#E6A87D' },
  transport: { label: '交通', icon: '🚌', color: '#8DA9C4' },
  life: { label: '生活', icon: '🏠', color: '#7FB069' },
  study: { label: '学习', icon: '📖', color: '#A89BC4' },
  health: { label: '健康', icon: '💊', color: '#6E9B8F' },
  fun: { label: '娱乐', icon: '🎮', color: '#D98C7F' },
  other: { label: '其他', icon: '✨', color: '#B0BFBB' }
} as const

/* ============ 运动类型 ============ */
export const SPORT_TYPE_MAP: Record<SportType, { label: string; icon: string; met: number; color: string }> = {
  run: { label: '跑步', icon: '🏃', met: 9.8, color: '#E6A87D' },
  walk: { label: '步行', icon: '🚶', met: 3.5, color: '#7FB069' },
  cycle: { label: '骑行', icon: '🚴', met: 7.5, color: '#8DA9C4' },
  stretch: { label: '拉伸', icon: '🧘', met: 2.5, color: '#A89BC4' },
  home: { label: '居家训练', icon: '💪', met: 5.0, color: '#6E9B8F' },
  commute: { label: '通勤轻运动', icon: '🚶', met: 3.0, color: '#9DBDB3' }
}

/* ============ 通勤方式 ============ */
export const COMMUTE_MODE_MAP = {
  walk: { label: '步行', icon: '🚶' },
  bike: { label: '骑行', icon: '🚴' },
  bus: { label: '公交', icon: '🚌' },
  subway: { label: '地铁', icon: '🚇' },
  car: { label: '驾车', icon: '🚗' },
  mix: { label: '混合', icon: '🔀' }
} as const

/* ============ 饮食目标 ============ */
export const DIET_GOAL_MAP = {
  normal: { label: '日常均衡', ratio: { carb: 0.55, protein: 0.2, fat: 0.25 } },
  lose: { label: '减脂', ratio: { carb: 0.4, protein: 0.35, fat: 0.25 } },
  gain: { label: '增肌', ratio: { carb: 0.5, protein: 0.3, fat: 0.2 } },
  health: { label: '养生', ratio: { carb: 0.5, protein: 0.25, fat: 0.25 } },
  sugar: { label: '控糖', ratio: { carb: 0.35, protein: 0.3, fat: 0.35 } }
} as const

/* ============ 碎片任务 ============ */
export const FRAGMENT_TASK_MAP = {
  word: { label: '背单词', icon: '🔤', minMinutes: 5 },
  read: { label: '听书/阅读', icon: '📖', minMinutes: 10 },
  meditate: { label: '冥想', icon: '🧘', minMinutes: 5 },
  stretch: { label: '拉伸', icon: '🤸', minMinutes: 5 },
  review: { label: '复盘', icon: '📝', minMinutes: 10 },
  plan: { label: '规划', icon: '📋', minMinutes: 5 }
} as const

/* ============ 食物营养数据库（每 100g） ============ */
export const FOOD_DATABASE: FoodItem[] = [
  // 主食
  { id: 'f_rice', name: '米饭', calories: 116, carb: 25.9, protein: 2.6, fat: 0.3, defaultPortion: 150, category: 'grain' },
  { id: 'f_noodle', name: '面条', calories: 137, carb: 28.3, protein: 4.5, fat: 0.6, defaultPortion: 200, category: 'grain' },
  { id: 'f_bread', name: '全麦面包', calories: 246, carb: 43.1, protein: 9.0, fat: 3.4, defaultPortion: 80, category: 'grain' },
  { id: 'f_oat', name: '燕麦', calories: 367, carb: 61.6, protein: 15.0, fat: 6.7, defaultPortion: 50, category: 'grain' },
  { id: 'f_corn', name: '玉米', calories: 86, carb: 19.0, protein: 3.2, fat: 1.2, defaultPortion: 200, category: 'grain' },
  { id: 'f_sweet_potato', name: '红薯', calories: 99, carb: 23.1, protein: 1.1, fat: 0.2, defaultPortion: 200, category: 'grain' },
  // 肉蛋
  { id: 'f_chicken', name: '鸡胸肉', calories: 133, carb: 0, protein: 31.0, fat: 1.2, defaultPortion: 120, category: 'meat' },
  { id: 'f_beef', name: '牛肉', calories: 125, carb: 0, protein: 20.0, fat: 4.2, defaultPortion: 120, category: 'meat' },
  { id: 'f_pork', name: '瘦猪肉', calories: 143, carb: 0, protein: 20.3, fat: 6.2, defaultPortion: 100, category: 'meat' },
  { id: 'f_fish', name: '鱼肉', calories: 109, carb: 0, protein: 22.0, fat: 2.5, defaultPortion: 150, category: 'meat' },
  { id: 'f_shrimp', name: '虾', calories: 87, carb: 0, protein: 18.6, fat: 1.2, defaultPortion: 120, category: 'meat' },
  { id: 'f_egg', name: '鸡蛋', calories: 144, carb: 1.5, protein: 13.3, fat: 8.8, defaultPortion: 60, category: 'meat' },
  // 蔬菜
  { id: 'f_broccoli', name: '西兰花', calories: 34, carb: 4.3, protein: 4.1, fat: 0.6, defaultPortion: 150, category: 'veg' },
  { id: 'f_spinach', name: '菠菜', calories: 24, carb: 2.8, protein: 2.6, fat: 0.3, defaultPortion: 150, category: 'veg' },
  { id: 'f_tomato', name: '番茄', calories: 18, carb: 3.9, protein: 0.9, fat: 0.2, defaultPortion: 150, category: 'veg' },
  { id: 'f_cucumber', name: '黄瓜', calories: 15, carb: 2.9, protein: 0.8, fat: 0.2, defaultPortion: 150, category: 'veg' },
  { id: 'f_lettuce', name: '生菜', calories: 13, carb: 2.0, protein: 1.4, fat: 0.2, defaultPortion: 100, category: 'veg' },
  { id: 'f_carrot', name: '胡萝卜', calories: 39, carb: 8.8, protein: 1.0, fat: 0.2, defaultPortion: 100, category: 'veg' },
  { id: 'f_cabbage', name: '白菜', calories: 17, carb: 3.2, protein: 1.5, fat: 0.1, defaultPortion: 150, category: 'veg' },
  // 水果
  { id: 'f_apple', name: '苹果', calories: 53, carb: 13.7, protein: 0.2, fat: 0.2, defaultPortion: 200, category: 'fruit' },
  { id: 'f_banana', name: '香蕉', calories: 93, carb: 22.2, protein: 1.4, fat: 0.2, defaultPortion: 150, category: 'fruit' },
  { id: 'f_orange', name: '橙子', calories: 48, carb: 11.1, protein: 0.8, fat: 0.2, defaultPortion: 200, category: 'fruit' },
  { id: 'f_grape', name: '葡萄', calories: 44, carb: 10.3, protein: 0.5, fat: 0.2, defaultPortion: 150, category: 'fruit' },
  { id: 'f_watermelon', name: '西瓜', calories: 26, carb: 5.8, protein: 0.6, fat: 0.1, defaultPortion: 300, category: 'fruit' },
  // 奶制品/豆
  { id: 'f_milk', name: '牛奶', calories: 54, carb: 3.4, protein: 3.0, fat: 3.2, defaultPortion: 250, category: 'dairy' },
  { id: 'f_yogurt', name: '酸奶', calories: 72, carb: 9.3, protein: 2.5, fat: 2.7, defaultPortion: 200, category: 'dairy' },
  { id: 'f_tofu', name: '豆腐', calories: 81, carb: 4.2, protein: 8.1, fat: 3.7, defaultPortion: 150, category: 'dairy' },
  { id: 'f_soyamilk', name: '豆浆', calories: 31, carb: 3.7, protein: 3.0, fat: 1.6, defaultPortion: 300, category: 'dairy' },
  // 饮品/零食
  { id: 'f_coffee', name: '黑咖啡', calories: 2, carb: 0, protein: 0.2, fat: 0, defaultPortion: 250, category: 'drink' },
  { id: 'f_tea', name: '茶水', calories: 1, carb: 0, protein: 0, fat: 0, defaultPortion: 300, category: 'drink' },
  { id: 'f_juice', name: '果汁', calories: 45, carb: 10.8, protein: 0.3, fat: 0.2, defaultPortion: 250, category: 'drink' },
  { id: 'f_cola', name: '可乐', calories: 43, carb: 10.6, protein: 0, fat: 0, defaultPortion: 330, category: 'drink' },
  { id: 'f_chocolate', name: '巧克力', calories: 546, carb: 59.0, protein: 7.3, fat: 31.0, defaultPortion: 30, category: 'snack' },
  { id: 'f_chips', name: '薯片', calories: 547, carb: 53.0, protein: 6.0, fat: 33.0, defaultPortion: 30, category: 'snack' },
  { id: 'f_cookie', name: '饼干', calories: 433, carb: 67.0, protein: 8.0, fat: 14.0, defaultPortion: 30, category: 'snack' },
  // 其他常见菜
  { id: 'f_dumpling', name: '饺子', calories: 240, carb: 25.0, protein: 9.0, fat: 10.0, defaultPortion: 150, category: 'other' },
  { id: 'f_salad', name: '蔬菜沙拉', calories: 88, carb: 8.0, protein: 3.0, fat: 4.5, defaultPortion: 200, category: 'other' },
  { id: 'f_porridge', name: '白粥', calories: 46, carb: 9.8, protein: 1.1, fat: 0.2, defaultPortion: 250, category: 'grain' }
]

/* ============ AI 话术库 ============ */
export const AI_PHRASES = {
  greeting: [
    '今天的你也很棒，慢慢来，我们一起把生活理顺。',
    '不急不躁，先深呼吸，看看今天想从哪件小事开始？',
    '生活不必完美，重要的是你愿意照顾自己。'
  ],
  soothe: [
    '我懂你的感受，允许自己有低落的时刻，这不代表你不够好。',
    '疲惫的时候，先放下那些「应该」，给自己一点温柔。',
    '情绪只是过路的客人，你才是这间屋子的主人。'
  ],
  encourage: [
    '已经坚持这么多天了，这份韧性本身就是了不起的成就。',
    '哪怕只完成一件小事，今天也算没有虚度。',
    '进步不是直线，弯曲的过程同样在向前。'
  ],
  optimize: [
    '我把你今天的事项按紧急度和能量匹配重新排了一遍，要不要试试？',
    '这个时段你的精力通常偏低，建议放轻任务，把难的事挪到上午。',
    '检测到两件事时间重叠了，我帮你把其中一件顺延到下午。'
  ]
} as const

/* ============ 身份标签 ============ */
export const IDENTITY_MAP = {
  student: { label: '学生', icon: '📚' },
  worker: { label: '职场上班族', icon: '💼' },
  freelancer: { label: '自由职业', icon: '🎨' },
  home: { label: '居家', icon: '🏠' },
  other: { label: '其他', icon: '✨' }
} as const

/* ============ AI 对话语气 ============ */
export const AI_TONE_MAP = {
  gentle: { label: '温柔治愈', desc: '像朋友一样轻声细语，给你温暖的陪伴' },
  concise: { label: '简洁高效', desc: '直击要点，不废话，高效解决' },
  humorous: { label: '轻松幽默', desc: '带点小幽默，让生活多一点乐趣' }
} as const

/* ============ 核心生活目标 ============ */
export const CORE_GOAL_MAP = {
  lose_weight: { label: '减脂塑形', icon: '🔥' },
  build_muscle: { label: '增肌健体', icon: '💪' },
  improve_sleep: { label: '改善睡眠', icon: '🌙' },
  reduce_stress: { label: '缓解压力', icon: '🌿' },
  better_diet: { label: '健康饮食', icon: '🥗' },
  regular_routine: { label: '规律作息', icon: '⏰' },
  time_management: { label: '时间管理', icon: '📋' },
  save_money: { label: '合理消费', icon: '💰' },
  mood_balance: { label: '情绪平衡', icon: '💫' },
  habit_formation: { label: '习惯养成', icon: '🌱' },
  fitness: { label: '提升体能', icon: '🏃' },
  self_growth: { label: '自我成长', icon: '📖' }
} as const

/* ============ 数据报告周期 ============ */
export const REPORT_CYCLE_MAP = {
  daily: { label: '每日', icon: '📅' },
  weekly: { label: '每周', icon: '🗓️' },
  monthly: { label: '每月', icon: '📊' }
} as const

/* ============ 存储 Key ============ */
export const STORAGE_KEYS = {
  SCHEDULE: 'qx_schedule',
  SLEEP: 'qx_sleep',
  TODO: 'qx_todo',
  ACCOUNT: 'qx_account',
  EMOTION: 'qx_emotion',
  EMOTION_CHAT: 'qx_emotion_chat',
  HABIT: 'qx_habit',
  DIET: 'qx_diet',
  DIET_TARGET: 'qx_diet_target',
  WATER: 'qx_water',
  SPORT: 'qx_sport',
  SPORT_PLAN: 'qx_sport_plan',
  COMMUTE_ROUTE: 'qx_commute_route',
  COMMUTE_RECORD: 'qx_commute_record',
  MEMO: 'qx_memo',
  REVIEW: 'qx_review',
  POINT: 'qx_point',
  REMINDER: 'qx_reminder',
  AI_CHAT: 'qx_ai_chat',
  PROFILE: 'qx_profile',
  INIT_FLAG: 'qx_init_flag',
  LIFE_PLAN: 'qx_life_plan',
  ONBOARDED: 'qx_onboarded'
} as const

/* ============ 事件总线事件名 ============ */
export const EVENTS = {
  SCHEDULE_CHANGE: 'schedule:change',
  SLEEP_CHANGE: 'sleep:change',
  TODO_CHANGE: 'todo:change',
  ACCOUNT_CHANGE: 'account:change',
  EMOTION_CHANGE: 'emotion:change',
  HABIT_CHANGE: 'habit:change',
  DIET_CHANGE: 'diet:change',
  WATER_CHANGE: 'water:change',
  SPORT_CHANGE: 'sport:change',
  COMMUTE_CHANGE: 'commute:change',
  COMMUTE_RECORD_CHANGE: 'commute:record:change',
  MEMO_CHANGE: 'memo:change',
  REVIEW_CHANGE: 'review:change',
  POINT_CHANGE: 'point:change',
  REMINDER_FIRE: 'reminder:fire',
  AI_ACTION: 'ai:action',
  PROFILE_CHANGE: 'profile:change',
  PLAN_CHANGE: 'plan:change',
  HOME_REFRESH: 'home:refresh'
} as const
