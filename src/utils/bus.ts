/**
 * 轻序生活 - 跨模块事件总线
 * 用于实现跨页面/跨模块数据实时同步联动
 */

type Handler = (payload?: any) => void

class EventBus {
  private map: Map<string, Set<Handler>> = new Map()

  /** 订阅 */
  on(event: string, handler: Handler): void {
    if (!this.map.has(event)) this.map.set(event, new Set())
    this.map.get(event)!.add(handler)
  }

  /** 订阅一次 */
  once(event: string, handler: Handler): void {
    const wrap: Handler = (payload) => {
      handler(payload)
      this.off(event, wrap)
    }
    this.on(event, wrap)
  }

  /** 取消订阅 */
  off(event: string, handler: Handler): void {
    this.map.get(event)?.delete(handler)
  }

  /** 发布 */
  emit(event: string, payload?: any): void {
    this.map.get(event)?.forEach((h) => {
      try {
        h(payload)
      } catch (e) {
        console.warn('[event-bus] handler error', event, e)
      }
    })
  }
}

/** 全局事件名 */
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
  PROFILE_CHANGE: 'profile:change',
  /** 跨场景数据需要联动同步时触发 */
  SYNC_REQUEST: 'sync:request',
  /** 提醒触发 */
  REMINDER_FIRE: 'reminder:fire',
  /** AI 助手动作 */
  AI_ACTION: 'ai:action',
  /** 全局刷新首页 */
  HOME_REFRESH: 'home:refresh'
} as const

export const bus = new EventBus()
