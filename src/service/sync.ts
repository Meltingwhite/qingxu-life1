/**
 * 轻序生活 - 核心算法：跨场景数据同步
 * 实现各模块数据双向联动、实时同步、状态统一
 */

import { bus, EVENTS } from '@/utils/bus'
import { scheduleRepo, sleepRepo, accountRepo, dietRepo, sportRepo, commuteRecordRepo, pointRepo, habitRepo } from '@/store/repositories'
import { logCommute } from '@/algorithms/commute'
import { sleepPoints, sportPoints, dietPoints, habitCheckinPoints, awardPoints } from '@/algorithms/habit'
import { formatDate } from '@/utils/date'

class CrossSync {
  private registered = false

  /** 注册跨模块同步监听（应用启动时调用一次） */
  registerListeners(): void {
    if (this.registered) return
    this.registered = true

    // 1. 通勤记录 → 自动生成日程 + 同步记账（logCommute 内已处理记账）
    bus.on(EVENTS.COMMUTE_RECORD_CHANGE, (records: any[]) => {
      const latest = records[records.length - 1]
      if (!latest) return
      // 同步生成日程事项
      const exist = scheduleRepo.findOne((s) => s.source === 'commute' && s.refId === latest.id)
      if (!exist) {
        scheduleRepo.add({
          title: `通勤：${latest.routeName}`,
          date: latest.date,
          startTime: '08:00',
          endTime: '09:00',
          category: 'other',
          priority: 2,
          status: 'done',
          aiTagged: true,
          source: 'commute',
          refId: latest.id,
          remindOffset: 0
        })
      }
      bus.emit(EVENTS.SYNC_REQUEST, { type: 'commute_to_schedule', record: latest })
    })

    // 2. 饮食记录 → 积分奖励
    bus.on(EVENTS.DIET_CHANGE, () => {
      const today = formatDate()
      const todayDiet = dietRepo.find((r) => r.date === today)
      if (todayDiet.length === 0) return
      const last = todayDiet[todayDiet.length - 1]
      const already = pointRepo.findOne((p) => p.source === 'diet' && p.refId === last.id)
      if (!already) {
        const totalCal = todayDiet.reduce((s, r) => s + r.calories, 0)
        awardPoints('diet', `记录饮食：${last.foodName}`, dietPoints(totalCal, 2000), last.id)
      }
    })

    // 3. 运动记录 → 积分奖励 + 联动饮食热量缺口
    bus.on(EVENTS.SPORT_CHANGE, () => {
      const today = formatDate()
      const todaySport = sportRepo.find((r) => r.date === today)
      if (todaySport.length === 0) return
      const last = todaySport[todaySport.length - 1]
      const already = pointRepo.findOne((p) => p.source === 'sport' && p.refId === last.id)
      if (!already) {
        awardPoints('sport', `运动：${last.type} ${last.duration}分钟`, sportPoints(last.calories), last.id)
      }
    })

    // 4. 睡眠记录 → 积分 + 联动次日日程提醒
    bus.on(EVENTS.SLEEP_CHANGE, () => {
      const all = sleepRepo.all()
      if (all.length === 0) return
      const last = all[all.length - 1]
      const already = pointRepo.findOne((p) => p.source === 'sleep' && p.refId === last.id)
      if (!already) {
        awardPoints('sleep', `睡眠记录：${last.date}`, sleepPoints(last.duration, last.quality, last.isLateSleep), last.id)
      }
      // 熬夜 → 次日日程降级建议（标记提醒）
      if (last.isLateSleep) {
        bus.emit(EVENTS.SYNC_REQUEST, { type: 'sleep_late_affect_schedule', date: last.date })
      }
    })

    // 5. 习惯打卡 → 积分 + 连续天数更新
    bus.on(EVENTS.HABIT_CHANGE, () => {
      const all = habitRepo.all()
      if (all.length === 0) return
      const today = formatDate()
      const last = all[all.length - 1]
      const todayDone = last.records[today]
      if (todayDone) {
        const already = pointRepo.findOne((p) => p.source === 'habit' && p.refId === last.id && p.date === today)
        if (!already) {
          awardPoints('habit', `习惯打卡：${last.name}`, habitCheckinPoints(last), last.id)
        }
      }
    })

    // 6. 待办完成 → 积分
    bus.on(EVENTS.TODO_CHANGE, () => {
      const todos = todoRepoAllDone()
      todos.forEach((t) => {
        const already = pointRepo.findOne((p) => p.source === 'todo' && p.refId === t.id)
        if (!already && t.completedAt) {
          awardPoints('todo', `完成待办：${t.title}`, 4, t.id, t.dueDate || formatDate())
        }
      })
    })

    // 7. 日程完成 → 积分
    bus.on(EVENTS.SCHEDULE_CHANGE, () => {
      const today = formatDate()
      const doneToday = scheduleRepo.find((s) => s.date === today && s.status === 'done')
      doneToday.forEach((s) => {
        const already = pointRepo.findOne((p) => p.source === 'schedule' && p.refId === s.id)
        if (!already) {
          awardPoints('schedule', `完成日程：${s.title}`, 3, s.id)
        }
      })
    })

    // 8. AI 动作 → 执行跨场景操作
    bus.on(EVENTS.AI_ACTION, (action: any) => {
      this.handleAIAction(action)
    })
  }

  /** 处理 AI 助手的跨场景动作 */
  handleAIAction(action: { type: string; payload?: any }): void {
    switch (action.type) {
      case 'modify_schedule':
        if (action.payload?.id) {
          scheduleRepo.update(action.payload.id, action.payload.patch)
        }
        break
      case 'add_account':
        accountRepo.add(action.payload)
        break
      case 'add_diet':
        dietRepo.add(action.payload)
        break
      case 'add_sport':
        sportRepo.add(action.payload)
        break
      case 'add_commute':
        logCommute(action.payload)
        break
      default:
        break
    }
  }
}

import { todoRepo } from '@/store/repositories'
function todoRepoAllDone() {
  return todoRepo.find((t) => t.status === 'done' && !!t.completedAt)
}

export const crossSync = new CrossSync()
