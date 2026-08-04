/**
 * 轻序生活 - 全模块 Repository 实例
 * 每个模块一个仓库实例，统一管理该模块列表数据
 */

import { BaseRepository } from './base'
import { STORAGE_KEYS, EVENTS } from '@/constants'
import type {
  ScheduleItem, SleepRecord, TodoItem, AccountRecord, EmotionRecord, EmotionChat,
  Habit, DietRecord, DietTarget, WaterRecord, SportRecord, SportPlan,
  CommuteRoute, CommuteRecord, MemoItem, MonthlyReview, PointRecord, Reminder, AIChatMessage
} from '@/types'

export const scheduleRepo = new BaseRepository<ScheduleItem>(STORAGE_KEYS.SCHEDULE, EVENTS.SCHEDULE_CHANGE)
export const sleepRepo = new BaseRepository<SleepRecord>(STORAGE_KEYS.SLEEP, EVENTS.SLEEP_CHANGE)
export const todoRepo = new BaseRepository<TodoItem>(STORAGE_KEYS.TODO, EVENTS.TODO_CHANGE)
export const accountRepo = new BaseRepository<AccountRecord>(STORAGE_KEYS.ACCOUNT, EVENTS.ACCOUNT_CHANGE)
export const emotionRepo = new BaseRepository<EmotionRecord>(STORAGE_KEYS.EMOTION, EVENTS.EMOTION_CHANGE)
export const emotionChatRepo = new BaseRepository<EmotionChat>(STORAGE_KEYS.EMOTION_CHAT, EVENTS.EMOTION_CHANGE)
export const habitRepo = new BaseRepository<Habit>(STORAGE_KEYS.HABIT, EVENTS.HABIT_CHANGE)
export const dietRepo = new BaseRepository<DietRecord>(STORAGE_KEYS.DIET, EVENTS.DIET_CHANGE)
export const sportRepo = new BaseRepository<SportRecord>(STORAGE_KEYS.SPORT, EVENTS.SPORT_CHANGE)
export const sportPlanRepo = new BaseRepository<SportPlan>(STORAGE_KEYS.SPORT_PLAN, EVENTS.SPORT_CHANGE)
export const commuteRouteRepo = new BaseRepository<CommuteRoute>(STORAGE_KEYS.COMMUTE_ROUTE, EVENTS.COMMUTE_CHANGE)
export const commuteRecordRepo = new BaseRepository<CommuteRecord>(STORAGE_KEYS.COMMUTE_RECORD, EVENTS.COMMUTE_RECORD_CHANGE)
export const memoRepo = new BaseRepository<MemoItem>(STORAGE_KEYS.MEMO, EVENTS.MEMO_CHANGE)
export const reviewRepo = new BaseRepository<MonthlyReview>(STORAGE_KEYS.REVIEW, EVENTS.REVIEW_CHANGE)
export const pointRepo = new BaseRepository<PointRecord>(STORAGE_KEYS.POINT, EVENTS.POINT_CHANGE)
export const reminderRepo = new BaseRepository<Reminder>(STORAGE_KEYS.REMINDER, EVENTS.REMINDER_FIRE)
export const aiChatRepo = new BaseRepository<AIChatMessage>(STORAGE_KEYS.AI_CHAT, EVENTS.AI_ACTION)

/* ===== 单值存储（非列表） ===== */
import { storage } from '@/utils/storage'
import type { DietTarget as DT, UserProfile, LifePlan } from '@/types'

export const dietTargetStore = {
  get(): DT | null { return storage.get<DT | null>(STORAGE_KEYS.DIET_TARGET, null) },
  set(t: DT): void { storage.set(STORAGE_KEYS.DIET_TARGET, t); bus.emit(EVENTS.DIET_CHANGE) }
}

export const profileStore = {
  get(): UserProfile {
    return storage.get<UserProfile>(STORAGE_KEYS.PROFILE, {
      nickname: '青序旅人',
      avatar: '',
      dailyPointTarget: 30,
      lateSleepWarn: true,
      commuteRemind: true,
      theme: 'morandi',
      createdAt: Date.now()
    })
  },
  set(p: UserProfile): void { storage.set(STORAGE_KEYS.PROFILE, p); bus.emit(EVENTS.PROFILE_CHANGE) },
  update(patch: Partial<UserProfile>): UserProfile {
    const cur = this.get()
    const next = { ...cur, ...patch }
    this.set(next)
    return next
  },
  isOnboarded(): boolean {
    return storage.get<boolean>(STORAGE_KEYS.ONBOARDED, false)
  },
  setOnboarded(v: boolean): void {
    storage.set(STORAGE_KEYS.ONBOARDED, v)
  }
}

/** 专属生活规划方案存储 */
export const planStore = {
  get(): LifePlan | null { return storage.get<LifePlan | null>(STORAGE_KEYS.LIFE_PLAN, null) },
  set(p: LifePlan): void { storage.set(STORAGE_KEYS.LIFE_PLAN, p); bus.emit(EVENTS.PLAN_CHANGE) },
  clear(): void { storage.remove(STORAGE_KEYS.LIFE_PLAN); bus.emit(EVENTS.PLAN_CHANGE) }
}

import { bus } from '@/utils/bus'
import type { WaterRecord as WR } from '@/types'

/** 饮水记录按日期单值存储 */
export const waterStore = {
  all(): Record<string, WR> { return storage.get<Record<string, WR>>(STORAGE_KEYS.WATER, {}) },
  getByDate(date: string): WR {
    const all = this.all()
    return all[date] || { date, amount: 0, target: 2000 }
  },
  add(date: string, ml: number): WR {
    const all = this.all()
    const cur = all[date] || { date, amount: 0, target: 2000 }
    cur.amount = Math.min(cur.amount + ml, 5000)
    all[date] = cur
    storage.set(STORAGE_KEYS.WATER, all)
    bus.emit(EVENTS.WATER_CHANGE, cur)
    return cur
  },
  setTarget(date: string, target: number): void {
    const all = this.all()
    const cur = all[date] || { date, amount: 0, target: 2000 }
    cur.target = target
    all[date] = cur
    storage.set(STORAGE_KEYS.WATER, all)
    bus.emit(EVENTS.WATER_CHANGE, cur)
  }
}
