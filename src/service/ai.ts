/**
 * 轻序生活 - AI 助手服务
 * 本地规则引擎模拟 AI 智能应答，支持意图识别、日程修改、规划优化、情绪疏导、数据咨询
 */

import { aiChatRepo, scheduleRepo, todoRepo, sleepRepo, accountRepo, emotionRepo, habitRepo, dietRepo, sportRepo, commuteRouteRepo, memoRepo } from '@/store/repositories'
import { bus, EVENTS } from '@/utils/bus'
import { AI_PHRASES } from '@/constants'
import { optimizeSchedule, sortTodos, calcTodoUrgency } from '@/algorithms/schedule'
import { calorieGap, dietDailyStat, sportDailyStat } from '@/algorithms/calorie'
import { pointsTrend, todayPoints, rangePoints } from '@/algorithms/habit'
import { previewCurrentMonth, lifeGradeText } from '@/algorithms/review'
import { predictCommute } from '@/algorithms/commute'
import { formatDate, recentDays, friendlyTime } from '@/utils/date'
import type { AIChatMessage, AIIntent } from '@/types'

class AIService {
  /** 识别用户意图 */
  detectIntent(text: string): AIIntent {
    const t = text.toLowerCase()
    if (/(改|修改|调整|换成|移到|推迟|提前).*(日程|事项|任务|时间)/.test(t) || /改.*日程/.test(t)) {
      return { intent: 'schedule_modify', confidence: 0.85 }
    }
    if (/(优化|重排|智能排|帮我排|规划).*(日程|计划|今天|明天)/.test(t)) {
      return { intent: 'plan_optimize', confidence: 0.85 }
    }
    if (/(难过|焦虑|累|压力|烦|emo|崩溃|伤心|低落|丧).*(.)*/.test(t) || /(我好|我有点).*(难过|累|烦|焦虑)/.test(t)) {
      return { intent: 'emotion_soothe', confidence: 0.8 }
    }
    if (/(多少|统计|情况|怎么样|查询|看看|告诉我).*(积分|睡眠|消费|情绪|习惯|饮食|运动|通勤|待办|日程|复盘)/.test(t) || /(今天|本月|这周).*(怎么样|如何)/.test(t)) {
      return { intent: 'data_query', confidence: 0.8 }
    }
    if (/(错了|不对|修正|纠错|重新).*(.)*/.test(t)) {
      return { intent: 'error_correct', confidence: 0.7 }
    }
    return { intent: 'chat', confidence: 0.5 }
  }

  /** 处理用户消息，返回 AI 回复 */
  reply(text: string): { content: string; action?: AIChatMessage['action'] } {
    const intent = this.detectIntent(text)
    switch (intent.intent) {
      case 'schedule_modify':
        return this.handleScheduleModify(text)
      case 'plan_optimize':
        return this.handlePlanOptimize(text)
      case 'emotion_soothe':
        return this.handleEmotionSoothe(text)
      case 'data_query':
        return this.handleDataQuery(text)
      case 'error_correct':
        return { content: '好的，我帮你重新核对一下，请告诉我具体是哪条数据需要修正？' }
      default:
        return this.handleChat(text)
    }
  }

  /** 日程修改 */
  private handleScheduleModify(text: string): { content: string; action?: AIChatMessage['action'] } {
    const today = formatDate()
    const items = scheduleRepo.find((s) => s.date === today && s.status !== 'done')
    if (items.length === 0) {
      return { content: '今天还没有可调整的日程哦，要不要先添加一些事项？' }
    }
    // 简单规则：检测时间关键词
    const timeMatch = text.match(/(\d{1,2})[:：点](\d{0,2})/) || text.match(/(\d{1,2})点/)
    if (timeMatch) {
      const h = parseInt(timeMatch[1])
      const m = timeMatch[2] ? parseInt(timeMatch[2]) : 0
      const newTime = `${h < 10 ? '0' + h : h}:${m < 10 ? '0' + m : m}`
      // 找到标题最接近的事项修改
      const target = items.find((i) => text.includes(i.title.slice(0, 2))) || items[0]
      return {
        content: `好的，已把「${target.title}」调整到 ${newTime} 开始。需要的话可以再微调。`,
        action: { type: 'modify_schedule', payload: { id: target.id, patch: { startTime: newTime } } }
      }
    }
    return { content: `今天共有 ${items.length} 项日程，你想调整哪一项到几点？例如「把晨跑改到 7 点」。` }
  }

  /** 规划优化 */
  private handlePlanOptimize(text: string): { content: string; action?: AIChatMessage['action'] } {
    const today = formatDate()
    const result = optimizeSchedule(today)
    let content = AI_PHRASES.optimize[0] + '\n\n'
    if (result.notes.length > 0) {
      content += result.notes.slice(0, 3).join('\n') + '\n\n'
    }
    content += `优化后今日共 ${result.after.length} 项安排，已按紧急度和能量时段重新排布。`
    return { content }
  }

  /** 情绪疏导 */
  private handleEmotionSoothe(text: string): { content: string } {
    const phrase = AI_PHRASES.soothe[Math.floor(Math.random() * AI_PHRASES.soothe.length)]
    let followUp = ''
    if (/(累|疲惫|撑不住)/.test(text)) {
      followUp = '听起来你最近消耗很大。要不要先放下手头的事，给自己 10 分钟喘息？我可以帮你把接下来不紧急的事项顺延。'
    } else if (/(焦虑|紧张|担心)/.test(text)) {
      followUp = '焦虑常常来自对未来的不确定。我们可以把它拆成具体的小事，一件一件来。你愿意说说最担心的是什么吗？'
    } else if (/(难过|伤心|emo|丧)/.test(text)) {
      followUp = '允许难过存在，它不是软弱。今天就对自己温柔一点，少做一点也没关系。'
    } else {
      followUp = '我都在这里陪你。要不要做几个深呼吸，或者记录一下此刻的感受？'
    }
    return { content: `${phrase}\n\n${followUp}` }
  }

  /** 数据咨询 */
  private handleDataQuery(text: string): { content: string } {
    const today = formatDate()
    const lines: string[] = []

    if (/(积分)/.test(text)) {
      const tp = todayPoints(today)
      const trend = pointsTrend(7)
      const weekTotal = trend.reduce((s, x) => s + x.points, 0)
      lines.push(`今日积分：${tp} 分`)
      lines.push(`近 7 天累计：${weekTotal} 分`)
      lines.push(`趋势：${trend.map((t) => t.points).join(' / ')}`)
    } else if (/(睡眠|作息)/.test(text)) {
      const sleeps = sleepRepo.find((s) => s.date === today)
      if (sleeps.length > 0) {
        const s = sleeps[0]
        lines.push(`今日睡眠：${s.sleepTime} - ${s.wakeTime}，时长 ${Math.floor(s.duration / 60)}h${s.duration % 60}min`)
        lines.push(`睡眠质量：${s.quality}/5`)
        if (s.isLateSleep) lines.push('注意：今晚入睡较晚哦。')
      } else {
        lines.push('今天还没有睡眠记录，记得睡前记录一下。')
      }
    } else if (/(消费|记账|花了|开销)/.test(text)) {
      const accounts = accountRepo.find((a) => a.date === today)
      const expense = accounts.filter((a) => a.type === 'expense').reduce((s, a) => s + a.amount, 0)
      const income = accounts.filter((a) => a.type === 'income').reduce((s, a) => s + a.amount, 0)
      lines.push(`今日支出：¥${expense.toFixed(2)}`)
      lines.push(`今日收入：¥${income.toFixed(2)}`)
      lines.push(`记录笔数：${accounts.length}`)
    } else if (/(饮食|热量|卡路里|吃饭)/.test(text)) {
      const diet = dietDailyStat(today)
      const sport = sportDailyStat(today)
      lines.push(`今日摄入：${diet.totalCalories} kcal（目标 ${diet.targetCalories}）`)
      lines.push(`运动消耗：${sport.totalCalories} kcal`)
      lines.push(`健康评分：${diet.healthScore}/100`)
      const gap = calorieGap(today)
      lines.push(gap.advice)
    } else if (/(运动|健身|锻炼)/.test(text)) {
      const sport = sportDailyStat(today)
      lines.push(`今日运动时长：${sport.totalDuration} 分钟`)
      lines.push(`消耗热量：${sport.totalCalories} kcal`)
    } else if (/(情绪|心情)/.test(text)) {
      const emo = emotionRepo.find((e) => e.date === today)
      if (emo.length > 0) {
        lines.push(`今日心情：${emo[0].score}/5 分`)
      } else {
        lines.push('今天还没记录心情，要不要花 10 秒记一下？')
      }
    } else if (/(习惯|打卡)/.test(text)) {
      const habits = habitRepo.all()
      const doneToday = habits.filter((h) => h.records[today]).length
      lines.push(`今日习惯：${doneToday}/${habits.length} 完成`)
      habits.slice(0, 3).forEach((h) => {
        lines.push(`${h.records[today] ? '✓' : '○'} ${h.name}（连续 ${h.streak} 天）`)
      })
    } else if (/(通勤)/.test(text)) {
      const predict = predictCommute(today)
      if (predict.needCommute && predict.route) {
        lines.push(`今日通勤路线：${predict.route.name}`)
        lines.push(`建议出门时间：${predict.suggestLeaveTime}`)
        lines.push(`预计到达：${predict.expectedArrive}`)
        if (predict.weatherAdvice) lines.push(predict.weatherAdvice)
      } else {
        lines.push('今天无需通勤，享受悠闲时光吧。')
      }
    } else if (/(待办|任务)/.test(text)) {
      const todos = sortTodos(todoRepo.find((t) => t.status !== 'done'))
      lines.push(`待办剩余 ${todos.length} 项：`)
      todos.slice(0, 3).forEach((t, i) => {
        lines.push(`${i + 1}. ${t.title}（紧急度 ${calcTodoUrgency(t)}）`)
      })
    } else if (/(复盘|总结|报告|本月|月度)/.test(text)) {
      const review = previewCurrentMonth()
      const gradeText = lifeGradeText(review.grade)
      lines.push(`本月综合评级：${review.grade}（${gradeText.title}）`)
      lines.push(`综合得分：${review.score}/100`)
      if (review.problems.length > 0) lines.push(`待改进：${review.problems[0]}`)
      if (review.suggestions.length > 0) lines.push(`建议：${review.suggestions[0]}`)
    } else {
      // 综合概览
      const tp = todayPoints(today)
      const diet = dietDailyStat(today)
      const sport = sportDailyStat(today)
      const todos = todoRepo.find((t) => t.status !== 'done').length
      lines.push(`今日积分：${tp}`)
      lines.push(`摄入/消耗：${diet.totalCalories} / ${sport.totalCalories} kcal`)
      lines.push(`待办剩余：${todos} 项`)
    }

    return { content: '帮你查了一下：\n\n' + lines.join('\n') }
  }

  /** 通用闲聊 */
  private handleChat(text: string): { content: string } {
    const greetings = AI_PHRASES.greeting
    if (/(你好|嗨|hi|hello|在吗)/.test(text.toLowerCase())) {
      return { content: greetings[Math.floor(Math.random() * greetings.length)] }
    }
    if (/(谢谢|感谢|辛苦)/.test(text)) {
      return { content: '不客气，能帮到你就好。慢慢来，我们一步步把生活理顺。' }
    }
    if (/(怎么办|怎么|如何)/.test(text)) {
      return { content: '我理解你想找到方法。可以具体说说现在最困扰你的是什么吗？我们一起拆解看看。' }
    }
    const encourage = AI_PHRASES.encourage
    return { content: encourage[Math.floor(Math.random() * encourage.length)] + '\n\n如果需要调整日程、查询数据或聊聊天，随时告诉我。' }
  }

  /** 保存对话记录 */
  saveMessage(role: 'user' | 'ai', content: string, action?: AIChatMessage['action']): AIChatMessage {
    const msg = aiChatRepo.add({ role, content, action, ts: Date.now() })
    if (action) {
      bus.emit(EVENTS.AI_ACTION, action)
    }
    return msg
  }

  /** 获取历史对话 */
  history(): AIChatMessage[] {
    return aiChatRepo.all().slice(-50)
  }
}

export const aiService = new AIService()
