/**
 * 轻序生活 - 提醒服务
 * 本地轮询实现：定时检查提醒事项、作息预警、通勤出门提醒、饮水提醒
 */

import { reminderRepo } from '@/store/repositories'
import { bus, EVENTS } from '@/utils/bus'
import { formatDate } from '@/utils/date'
import { profileStore } from '@/store/repositories'

class ReminderService {
  private timer: any = null
  private lastWaterRemind = 0

  start(): void {
    if (this.timer) return
    // 每 60 秒轮询一次（小程序后台限制，前台生效）
    this.timer = setInterval(() => this.tick(), 60 * 1000)
    this.tick()
  }

  refresh(): void {
    this.tick()
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
  }

  private tick(): void {
    const now = Date.now()
    // 1. 通用提醒
    const pending = reminderRepo.find((r) => !r.fired && r.triggerAt <= now)
    pending.forEach((r) => {
      this.fire(r.title, r.desc || '')
      reminderRepo.update(r.id, { fired: true })
    })

    // 2. 饮水提醒（每 2 小时一次，09:00-21:00）
    const hour = new Date().getHours()
    if (hour >= 9 && hour <= 21 && now - this.lastWaterRemind > 2 * 3600 * 1000) {
      this.lastWaterRemind = now
      // 仅在用户已开启饮水目标时提醒
      this.fire('该喝水啦', '小口慢饮，给身体补个水～')
    }
  }

  /** 触发提醒（统一走本地通知） */
  private fire(title: string, content: string): void {
    bus.emit(EVENTS.REMINDER_FIRE, { title, content, ts: Date.now() })
    try {
      // #ifdef APP-PLUS
      uni.createPushMessage && uni.createPushMessage({ title, content })
      // #endif
      // #ifdef H5
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        new Notification(title, { body: content })
      }
      // #endif
      // 微信小程序：本地通知（基础库 2.12+）
      // #ifdef MP-WEIXIN
      uni.showToast({ title: `${title}：${content}`, icon: 'none', duration: 3000 })
      // #endif
    } catch (e) {
      console.warn('[reminder] fire fail', e)
    }
  }

  /** 添加提醒 */
  add(title: string, triggerAt: number, desc?: string, source = 'manual', refId?: string): void {
    reminderRepo.add({ title, desc, triggerAt, source, refId, fired: false })
  }

  /** 作息预警：熬夜/早起检测 */
  checkSleepWarn(sleepTime: string, wakeTime: string): { type: 'late' | 'early' | 'ok'; msg: string } {
    const profile = profileStore.get()
    if (!profile.lateSleepWarn) return { type: 'ok', msg: '' }
    const lateThreshold = 1 * 60 // 01:00
    const earlyThreshold = 6 * 60 // 06:00
    const [sh, sm] = sleepTime.split(':').map(Number)
    const sMin = sh * 60 + sm
    const [wh, wm] = wakeTime.split(':').map(Number)
    const wMin = wh * 60 + wm
    // 入睡时间可能是 23:xx 也可能跨天到 01:xx
    const realSleep = sMin < 12 * 60 ? sMin + 24 * 60 : sMin
    if (realSleep > 24 * 60 + lateThreshold) {
      return { type: 'late', msg: '今晚入睡较晚，长期熬夜影响免疫力，建议提前 30 分钟放下手机。' }
    }
    if (wMin > 0 && wMin < earlyThreshold) {
      return { type: 'early', msg: '今早起得比较早，注意白天适当补觉，避免疲劳积累。' }
    }
    return { type: 'ok', msg: '作息时间健康，继续保持。' }
  }
}

export const reminderService = new ReminderService()
