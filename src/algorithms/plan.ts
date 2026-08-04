/**
 * 青序之旅 - AI 核心大脑：专属生活规划方案生成引擎
 * 接收用户引导填写信息，一次性生成五大板块 + 7 天行动计划
 */

import type { UserProfile, LifePlan, PlanSection, PlanDay, AITone, CoreGoal, CommuteMode } from '@/types'
import { IDENTITY_MAP, AI_TONE_MAP, CORE_GOAL_MAP, COMMUTE_MODE_MAP } from '@/constants'
import { genId } from '@/utils/date'

/** 计算 BMI */
export function calcBMI(heightCm: number, weightKg: number): number {
  if (!heightCm || !weightKg) return 0
  const h = heightCm / 100
  return Math.round((weightKg / (h * h)) * 10) / 10
}

/** BMI 解读（不制造焦虑） */
export function bmiLabel(bmi: number): string {
  if (bmi === 0) return '数据待完善'
  if (bmi < 18.5) return '偏轻盈，可以适当增加营养摄入'
  if (bmi < 24) return '健康范围，保持就好'
  if (bmi < 28) return '略丰满，轻盈调整即可'
  return '可以循序渐进地调整，别着急'
}

/** 根据出生日期计算年龄 */
function calcAge(birthDate?: string): number {
  if (!birthDate) return 25
  const d = new Date(birthDate)
  const now = new Date()
  let age = now.getFullYear() - d.getFullYear()
  const m = now.getMonth() - d.getMonth()
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--
  return Math.max(1, age)
}

/** 根据城市推断气候特征 */
function cityClimate(city?: string): { season: string; tips: string[] } {
  if (!city) return { season: '四季分明', tips: ['根据实时天气灵活调整运动时间'] }
  const c = city.toLowerCase()
  // 北方城市
  const north = ['北京', '天津', '哈尔滨', '长春', '沈阳', '石家庄', '太原', '呼和浩特', '济南', '郑州', '西安', '兰州', '银川', '西宁', '乌鲁木齐']
  // 南方城市
  const south = ['上海', '杭州', '南京', '苏州', '武汉', '长沙', '成都', '重庆', '广州', '深圳', '厦门', '福州', '昆明', '贵阳', '南宁', '海口']
  // 沿海城市
  const coastal = ['上海', '杭州', '广州', '深圳', '厦门', '青岛', '大连', '宁波', '温州', '福州', '海口', '三亚']

  const tips: string[] = []
  let season = '四季分明'

  if (north.some(n => city.includes(n))) {
    season = '北方气候：冬寒夏热'
    tips.push('冬季户外运动建议改为室内，注意保暖')
    tips.push('春秋季是最适合户外活动的时段')
  } else if (south.some(s => city.includes(s))) {
    season = '南方气候：温暖湿润'
    tips.push('夏季运动避开正午高温时段，注意补水')
    tips.push('梅雨季节可增加室内训练比例')
  }
  if (coastal.some(co => city.includes(co))) {
    tips.push('沿海风大，户外运动注意防风')
  }
  return { season, tips }
}

/** 根据语气风格调整文案 */
function tonePrefix(tone?: AITone): { open: string; close: string } {
  switch (tone) {
    case 'concise':
      return { open: '', close: '' }
    case 'humorous':
      return { open: '嘿，', close: '（偷笑）' }
    default:
      return { open: '亲爱的', close: '🌿' }
  }
}

/** 根据入睡/起床时间计算睡眠时长 */
function sleepDuration(wake?: string, sleep?: string): number {
  if (!wake || !sleep) return 8
  const [wh, wm] = wake.split(':').map(Number)
  const [sh, sm] = sleep.split(':').map(Number)
  let mins = (wh * 60 + wm) - (sh * 60 + sm)
  if (mins < 0) mins += 24 * 60
  return Math.round(mins / 60 * 10) / 10
}

/** 生成 ① 用户概况简易档案 */
function genProfileSection(p: UserProfile, bmi: number): PlanSection {
  const age = calcAge(p.birthDate)
  const gender = p.gender === 'male' ? '男生' : p.gender === 'female' ? '女生' : '朋友'
  const identity = p.identityTag ? IDENTITY_MAP[p.identityTag].label : '未填写'
  const tone = tonePrefix(p.aiTone)

  const lines: string[] = []
  lines.push(`${tone.open}${p.nickname}，欢迎开启青序之旅${tone.close}`)
  lines.push('')
  lines.push(`【基本信息】${gender} · ${age}岁 · ${p.city || '未知城市'}`)
  lines.push(`【身份标签】${identity}`)
  lines.push(`【身高体重】${p.height || '-'}cm / ${p.weight || '-'}kg`)
  lines.push(`【BMI 参考】${bmi} — ${bmiLabel(bmi)}`)
  if (p.bodyIssues) lines.push(`【身体困扰】${p.bodyIssues}`)

  return {
    title: '用户概况简易档案',
    icon: '📋',
    content: lines.join('\n')
  }
}

/** 生成 ② 作息优化建议 */
function genSleepSection(p: UserProfile): PlanSection {
  const climate = cityClimate(p.city)
  const sleepHrs = sleepDuration(p.wakeTime, p.sleepTime)
  const tone = tonePrefix(p.aiTone)
  const commuteMode = p.commuteMode ? COMMUTE_MODE_MAP[p.commuteMode] : null

  const lines: string[] = []
  lines.push(`当前作息：${p.sleepTime || '23:00'} 入睡 → ${p.wakeTime || '07:00'} 起床，约 ${sleepHrs} 小时`)
  lines.push('')

  if (sleepHrs < 7) {
    lines.push('睡眠时长略短，建议每天保证 7-8 小时。可以尝试每晚提前 15 分钟入睡，循序渐进。')
  } else if (sleepHrs > 9) {
    lines.push('睡眠充足，状态不错。注意保持规律，避免周末报复性补觉。')
  } else {
    lines.push('睡眠时长适宜，保持这个节奏就很好。')
  }
  lines.push('')

  // 通勤相关建议
  if (commuteMode && p.identityTag === 'worker') {
    if (['bus', 'subway', 'mix'].includes(p.commuteMode!)) {
      lines.push(`通勤方式为${commuteMode.label}，建议提前 10 分钟出门，减少早高峰压力。`)
    } else if (p.commuteMode === 'walk' || p.commuteMode === 'bike') {
      lines.push(`通勤方式为${commuteMode.label}，本身也是很好的日常运动，一举两得。`)
    }
    lines.push('')
  }

  // 城市气候建议
  lines.push(`所在城市气候：${climate.season}`)
  climate.tips.forEach(t => lines.push(`· ${t}`))
  lines.push('')

  // 休息日建议
  if (p.restDaysPerWeek && p.restDaysPerWeek >= 2) {
    lines.push(`每周有 ${p.restDaysPerWeek} 天休息日，建议其中一天彻底放松，另一天安排轻度活动。`)
  } else {
    lines.push('休息日较少，更要注意碎片化休息，哪怕 10 分钟闭目养神也有帮助。')
  }

  return {
    title: '作息优化建议',
    icon: '🌙',
    content: lines.join('\n')
  }
}

/** 生成 ③ 个性化运动方案 */
function genSportSection(p: UserProfile): PlanSection {
  const weeklyMin = p.weeklySportMinutes || 150
  const tone = tonePrefix(p.aiTone)
  const goals = p.coreGoals || []

  const lines: string[] = []
  lines.push(`每周可运动时长：${weeklyMin} 分钟`)

  // 根据时长分配
  const perDay = Math.floor(weeklyMin / 7)
  if (perDay < 20) {
    lines.push('时间比较紧张，建议采用碎片化运动模式，每次 10-15 分钟。')
  } else if (perDay < 40) {
    lines.push(`平均每天可运动约 ${perDay} 分钟，适合中等强度训练。`)
  } else {
    lines.push(`平均每天可运动约 ${perDay} 分钟，可以安排较系统的训练计划。`)
  }
  lines.push('')

  // 根据目标推荐运动
  const sports: string[] = []
  if (goals.includes('lose_weight')) {
    sports.push('有氧运动：快走 / 慢跑 / 骑行，每次 20-30 分钟，心率维持在 120-140')
  }
  if (goals.includes('build_muscle') || goals.includes('fitness')) {
    sports.push('力量训练：居家徒手训练（深蹲 / 俯卧撑 / 平板支撑），每周 3 次')
  }
  if (goals.includes('reduce_stress') || goals.includes('mood_balance')) {
    sports.push('舒缓运动：瑜伽 / 拉伸 / 冥想行走，专注呼吸与放松')
  }
  if (goals.includes('improve_sleep')) {
    sports.push('助眠运动：睡前 1 小时做轻柔拉伸，避免剧烈运动')
  }
  if (sports.length === 0) {
    sports.push('日常活动：每天步行 6000-8000 步，保持基础活动量')
    sports.push('拉伸放松：每次 10 分钟，缓解久坐疲劳')
  }

  // 运动喜好
  if (p.sportPreference) {
    lines.push(`你的运动喜好：${p.sportPreference}`)
  }
  lines.push('')
  lines.push('【推荐方案】')
  sports.forEach(s => lines.push(`· ${s}`))
  lines.push('')
  lines.push('注意：运动强度循序渐进，不追求超负荷。累了就休息，倾听身体的声音。')

  return {
    title: '个性化运动方案',
    icon: '🏃',
    content: lines.join('\n')
  }
}

/** 生成 ④ 饮食参考方案 */
function genDietSection(p: UserProfile): PlanSection {
  const goals = p.coreGoals || []
  const tone = tonePrefix(p.aiTone)

  const lines: string[] = []

  // 过敏原与禁忌（优先提示）
  const avoid: string[] = []
  if (p.allergies) avoid.push(`过敏原：${p.allergies}（严格规避）`)
  if (p.dietRestrictions) avoid.push(`饮食禁忌：${p.dietRestrictions}（自动过滤）`)
  if (avoid.length > 0) {
    lines.push('【安全提醒】')
    avoid.forEach(a => lines.push(`· ${a}`))
    lines.push('')
  }

  // 热量目标
  const bmi = calcBMI(p.height || 0, p.weight || 0)
  let targetCal = 2000
  if (p.gender === 'male') targetCal = 2200
  if (p.gender === 'female') targetCal = 1800
  if (goals.includes('lose_weight')) targetCal -= 300
  if (goals.includes('build_muscle')) targetCal += 200

  lines.push(`每日参考热量：约 ${targetCal} kcal`)
  lines.push('')

  // 三餐分配
  lines.push('【三餐分配建议】')
  if (goals.includes('lose_weight')) {
    lines.push('· 早餐：高蛋白 + 粗粮（如鸡蛋 + 全麦面包 + 牛奶）')
    lines.push('· 午餐：均衡搭配，蔬菜占一半（如杂粮饭 + 鸡胸肉 + 西兰花）')
    lines.push('· 晚餐：减量轻食，少油少盐（如蔬菜沙拉 + 鱼肉 / 豆腐）')
  } else if (goals.includes('build_muscle')) {
    lines.push('· 早餐：碳水 + 双份蛋白（如燕麦 + 2 个鸡蛋 + 牛奶）')
    lines.push('· 午餐：高碳水高蛋白（如米饭 + 牛肉 + 蔬菜）')
    lines.push('· 晚餐：蛋白补充 + 蔬菜（如鸡胸肉 + 豆腐 + 菠菜）')
  } else {
    lines.push('· 早餐：营养均衡（主食 + 蛋白 + 水果）')
    lines.push('· 午餐：吃饱吃好（主食 + 肉/蛋 + 蔬菜）')
    lines.push('· 晚餐：清淡适量（粥/面 + 蔬菜 + 少量蛋白）')
  }
  lines.push('')

  // 口味偏好
  if (p.tastePreference) {
    lines.push(`口味偏好：${p.tastePreference}`)
    if (p.tastePreference.includes('辣') || p.tastePreference.includes('重')) {
      lines.push('建议逐步降低口味浓度，每周减少一点调味料，味蕾会慢慢适应。')
    }
    lines.push('')
  }

  // 饮水
  lines.push('每日饮水量：1500-2000ml，少量多次，不要等到口渴才喝。')

  return {
    title: '饮食参考方案',
    icon: '🥗',
    content: lines.join('\n')
  }
}

/** 生成 ⑤ 阶段性行动计划（7 天） */
function genActionPlan(p: UserProfile): PlanDay[] {
  const identity = p.identityTag || 'other'
  const goals = p.coreGoals || []
  const days: PlanDay[] = []

  const plan: PlanDay[] = [
    {
      day: 1,
      title: '轻装出发',
      tasks: [
        '记录今日起床和入睡时间',
        '喝够 6 杯水（约 1500ml）',
        '完成 10 分钟拉伸或散步'
      ]
    },
    {
      day: 2,
      title: '建立节奏',
      tasks: [
        '按时吃早餐，记录午餐内容',
        '步行或通勤路上多走 500 步',
        '睡前 30 分钟放下手机'
      ]
    },
    {
      day: 3,
      title: '小步前进',
      tasks: [
        '完成 15 分钟运动（自选类型）',
        '记录今日心情，写一句话感受',
        '检查饮水是否达标'
      ]
    },
    {
      day: 4,
      title: '稳住节奏',
      tasks: [
        '回顾前三天，做一个小总结',
        '尝试一种新的健康食物',
        '保持 10 分钟拉伸习惯'
      ]
    },
    {
      day: 5,
      title: '渐入佳境',
      tasks: [
        '完成 20 分钟运动',
        '记录今日消费，关注合理支出',
        '给情绪打个分，感受变化'
      ]
    },
    {
      day: 6,
      title: '轻松一下',
      tasks: [
        '休息日：睡到自然醒，不设闹钟',
        '做一件让自己开心的事',
        '散步 15 分钟，感受周围环境'
      ]
    },
    {
      day: 7,
      title: '第一周回顾',
      tasks: [
        '查看本周数据总览',
        '写下本周最大的收获',
        '为下周设定一个小目标'
      ]
    }
  ]

  // 根据身份微调
  if (identity === 'student') {
    plan[2].tasks.push('课间休息时站起来活动一下')
  } else if (identity === 'worker') {
    plan[1].tasks.push('每工作 1 小时起身活动 2 分钟')
  } else if (identity === 'freelancer') {
    plan[0].tasks.push('设定一个固定的午休时间')
  }

  // 根据目标微调
  if (goals.includes('lose_weight')) {
    plan[2].tasks.push('今日晚餐减少主食份量')
  }
  if (goals.includes('improve_sleep')) {
    plan[1].tasks.push('今晚尝试比平时早睡 15 分钟')
  }
  if (goals.includes('mood_balance')) {
    plan[3].tasks.push('记录三件感恩的小事')
  }

  return plan
}

/** 主入口：生成完整专属规划方案 */
export function generateLifePlan(profile: UserProfile): LifePlan {
  const bmi = calcBMI(profile.height || 0, profile.weight || 0)
  const now = Date.now()

  const sections: PlanSection[] = [
    genProfileSection(profile, bmi),
    genSleepSection(profile),
    genSportSection(profile),
    genDietSection(profile)
  ]

  const actionPlan = genActionPlan(profile)

  // 结尾提示
  const tone = tonePrefix(profile.aiTone)
  const closingNote = `${tone.open}以上就是你专属的初始生活规划方案${tone.close}\n\n后续每日记录生活数据后，方案会持续动态迭代优化，越用越懂你。\n慢慢来，每一步都算数。`

  return {
    id: genId('plan'),
    nickname: profile.nickname,
    bmi,
    bmiLabel: bmiLabel(bmi),
    sections,
    actionPlan,
    closingNote,
    generatedAt: now,
    createdAt: now
  }
}
