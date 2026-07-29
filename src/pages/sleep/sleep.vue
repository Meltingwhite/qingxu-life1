<template>
  <view class="page">
    <qx-nav-bar title="作息睡眠" />
    <view class="container">
      <!-- 昨晚睡眠概览 -->
      <view class="sleep-hero">
        <view class="sleep-hero__icon">🌙</view>
        <view class="sleep-hero__title">昨晚睡眠</view>
        <view class="sleep-hero__duration">{{ formatDuration(lastSleep?.duration || 0) }}</view>
        <view class="sleep-hero__time" v-if="lastSleep">{{ lastSleep.sleepTime }} → {{ lastSleep.wakeTime }}</view>
        <view class="sleep-hero__time" v-else>今天还没记录</view>
        <view class="sleep-hero__quality" v-if="lastSleep">
          <text class="sleep-hero__star" v-for="i in 5" :key="i" :class="{ 'is-on': i <= lastSleep.quality }">★</text>
        </view>
      </view>

      <!-- 预警提示 -->
      <view class="warn" v-if="warn.type !== 'ok'">
        <text class="warn__icon">{{ warn.type === 'late' ? '🌙' : '☀️' }}</text>
        <text class="warn__text">{{ warn.msg }}</text>
      </view>

      <!-- 记录睡眠 -->
      <qx-card title="记录睡眠" icon="✏️">
        <view class="form-row">
          <view class="form-field">
            <text class="form-label">入睡时间</text>
            <picker mode="time" :value="form.sleepTime" @change="(e:any) => form.sleepTime = e.detail.value">
              <view class="form-pick">{{ form.sleepTime }}</view>
            </picker>
          </view>
          <view class="form-field">
            <text class="form-label">起床时间</text>
            <picker mode="time" :value="form.wakeTime" @change="(e:any) => form.wakeTime = e.detail.value">
              <view class="form-pick">{{ form.wakeTime }}</view>
            </picker>
          </view>
        </view>
        <view class="form-row">
          <view class="form-field">
            <text class="form-label">睡眠质量</text>
            <view class="stars">
              <text v-for="i in 5" :key="i" class="star" :class="{ 'is-on': i <= form.quality }" @tap="form.quality = i">★</text>
            </view>
          </view>
        </view>
        <view class="submit-btn" @tap="save">保存记录</view>
      </qx-card>

      <!-- 月度统计 -->
      <qx-card title="本月作息统计" icon="📊">
        <view class="stat-grid">
          <view class="stat-item">
            <text class="stat-num">{{ monthStat.avgDurationText }}</text>
            <text class="stat-lbl">平均时长</text>
          </view>
          <view class="stat-item">
            <text class="stat-num">{{ monthStat.avgSleepTime }}</text>
            <text class="stat-lbl">平均入睡</text>
          </view>
          <view class="stat-item">
            <text class="stat-num">{{ monthStat.avgWakeTime }}</text>
            <text class="stat-lbl">平均起床</text>
          </view>
          <view class="stat-item">
            <text class="stat-num">{{ monthStat.lateCount }}</text>
            <text class="stat-lbl">熬夜次数</text>
          </view>
        </view>
      </qx-card>

      <!-- 趋势图 -->
      <qx-card title="近 14 天睡眠趋势" icon="📈">
        <view class="chart">
          <view class="chart__bar" v-for="d in trend14" :key="d.date">
            <view class="chart__fill" :style="{ height: (d.duration / (10*60) * 100) + '%', background: d.isLate ? '#E6A87D' : '#9DBDB3' }"></view>
            <text class="chart__lbl">{{ d.date.slice(8) }}</text>
          </view>
        </view>
        <view class="legend">
          <text class="legend__item"><text class="legend__dot" style="background:#9DBDB3"></text>正常</text>
          <text class="legend__item"><text class="legend__dot" style="background:#E6A87D"></text>熬夜</text>
        </view>
      </qx-card>

      <!-- 作息适配建议 -->
      <qx-card title="AI 作息适配建议" icon="🌿">
        <view class="advice">{{ advice }}</view>
      </qx-card>

      <!-- 联动说明 -->
      <qx-card title="数据联动" icon="🔗">
        <view class="link-item">· 睡眠数据已同步至「月度复盘」作息维度</view>
        <view class="link-item">· 熬夜时次日「日程」将自动降级建议</view>
        <view class="link-item">· 作息规律度影响「饮食/运动」推荐强度</view>
      </qx-card>
    </view>
    <qx-ai-fab />
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { sleepRepo } from '@/store/repositories'
import { reminderService } from '@/service/reminder'
import { bus, EVENTS } from '@/utils/bus'
import { formatDate, recentDays, formatDuration, timeToMinutes, timeDiffMinutes, minutesToTime } from '@/utils/date'
import { sleepPoints, awardPoints } from '@/algorithms/habit'
import type { SleepRecord } from '@/types'

const today = formatDate()
const form = ref({ sleepTime: '23:30', wakeTime: '07:30', quality: 4 })
const records = ref<SleepRecord[]>([])

const lastSleep = computed(() => records.value.find((r) => r.date === today) || records.value[records.value.length - 1])

const warn = computed(() => {
  if (!lastSleep.value) return { type: 'ok', msg: '' }
  return reminderService.checkSleepWarn(lastSleep.value.sleepTime, lastSleep.value.wakeTime)
})

const monthStat = computed(() => {
  const month = today.slice(0, 7)
  const monthRecords = records.value.filter((r) => r.date.startsWith(month))
  if (monthRecords.length === 0) return { avgDurationText: '0h', avgSleepTime: '--', avgWakeTime: '--', lateCount: 0 }
  const avgDur = monthRecords.reduce((s, r) => s + r.duration, 0) / monthRecords.length
  const avgSleep = avgTimeStr(monthRecords.map((r) => r.sleepTime))
  const avgWake = avgTimeStr(monthRecords.map((r) => r.wakeTime))
  return {
    avgDurationText: formatDuration(Math.round(avgDur)),
    avgSleepTime: avgSleep,
    avgWakeTime: avgWake,
    lateCount: monthRecords.filter((r) => r.isLateSleep).length
  }
})

const trend14 = computed(() => {
  return recentDays(14).map((d) => {
    const r = records.value.find((x) => x.date === d)
    return { date: d, duration: r?.duration || 0, isLate: r?.isLateSleep || false }
  }).filter((x) => x.duration > 0)
})

const advice = computed(() => {
  if (monthStat.value.lateCount > 5) return '本月熬夜较频繁，建议设定 23:00 手机提醒，每周逐步提前 15 分钟入睡。'
  if (monthStat.value.avgDurationText.includes('小时') && parseInt(monthStat.value.avgDurationText) < 7) return '平均睡眠时长不足 7 小时，建议优化睡前仪式，减少咖啡因摄入。'
  return '作息节奏稳定，继续保持。规律作息是稳定情绪和高效自律的基石。'
})

function avgTimeStr(times: string[]): string {
  if (times.length === 0) return '--'
  const mins = times.map(timeToMinutes)
  // 处理跨天（01:xx 视为 25:xx）
  const adjusted = mins.map((m) => m < 12 * 60 ? m + 24 * 60 : m)
  const avg = adjusted.reduce((a, b) => a + b, 0) / adjusted.length
  return minutesToTime(Math.round(avg) % (24 * 60))
}

const refresh = () => { records.value = sleepRepo.all().sort((a, b) => a.date.localeCompare(b.date)) }
onMounted(() => { refresh(); bus.on(EVENTS.SLEEP_CHANGE, refresh) })
onShow(refresh)

const save = () => {
  const duration = timeDiffMinutes(form.value.sleepTime, form.value.wakeTime)
  const isLate = timeToMinutes(form.value.sleepTime) > 0 && timeToMinutes(form.value.sleepTime) < 60 // 00:00-01:00
  const exist = sleepRepo.find((r) => r.date === today)
  const data = {
    date: today, sleepTime: form.value.sleepTime, wakeTime: form.value.wakeTime,
    duration, quality: form.value.quality, isLateSleep: isLate, isEarlyWake: timeToMinutes(form.value.wakeTime) < 6 * 60,
    source: 'manual' as const
  }
  if (exist.length > 0) {
    sleepRepo.update(exist[0].id, data)
  } else {
    const rec = sleepRepo.add(data)
    awardPoints('sleep', `睡眠记录：${today}`, sleepPoints(duration, form.value.quality, isLate), rec.id)
  }
  uni.showToast({ title: '已记录', icon: 'success' })
  refresh()
}
</script>

<style lang="scss" scoped>
.page { min-height: 100vh; padding-bottom: 200rpx; }
.container { padding: 0 32rpx 32rpx; }

.sleep-hero {
  text-align: center; padding: 40rpx 0;
  &__icon { font-size: 80rpx; }
  &__title { font-size: 26rpx; color: #7A8B87; margin-top: 12rpx; }
  &__duration { font-size: 64rpx; font-weight: 700; color: #3C4A47; margin-top: 16rpx; }
  &__time { font-size: 26rpx; color: #7A8B87; margin-top: 8rpx; }
  &__quality { margin-top: 16rpx; }
  &__star { font-size: 36rpx; color: #E0E5E3; margin: 0 4rpx; &.is-on { color: #E6A87D; } }
}

.warn {
  display: flex; align-items: center; gap: 16rpx; background: #FDF6F0;
  border-radius: 20rpx; padding: 24rpx; margin-bottom: 24rpx;
  &__icon { font-size: 36rpx; }
  &__text { font-size: 26rpx; color: #E6A87D; line-height: 1.5; flex: 1; }
}

.form-row { display: flex; gap: 24rpx; margin-bottom: 20rpx; }
.form-field { flex: 1; }
.form-label { font-size: 24rpx; color: #7A8B87; margin-bottom: 12rpx; display: block; }
.form-pick { height: 72rpx; line-height: 72rpx; background: #F4F8F8; border-radius: 16rpx; padding: 0 24rpx; font-size: 28rpx; color: #3C4A47; }
.stars { display: flex; gap: 12rpx; padding-top: 12rpx; }
.star { font-size: 44rpx; color: #E0E5E3; &.is-on { color: #E6A87D; } }
.submit-btn {
  margin-top: 16rpx; padding: 24rpx; text-align: center;
  background: linear-gradient(135deg, #9DBDB3, #6E9B8F); color: #FFF; border-radius: 20rpx; font-size: 28rpx;
}

.stat-grid {
  display: flex; justify-content: space-around;
  .stat-item { display: flex; flex-direction: column; align-items: center; }
  .stat-num { font-size: 36rpx; font-weight: 600; color: #3C4A47; }
  .stat-lbl { font-size: 22rpx; color: #7A8B87; margin-top: 4rpx; }
}

.chart {
  display: flex; align-items: flex-end; height: 240rpx; gap: 8rpx; padding: 16rpx 0;
  &__bar { flex: 1; display: flex; flex-direction: column; align-items: center; height: 100%; justify-content: flex-end; }
  &__fill { width: 60%; border-radius: 8rpx 8rpx 0 0; min-height: 8rpx; transition: height 0.3s; }
  &__lbl { font-size: 18rpx; color: #B0BFBB; margin-top: 8rpx; }
}
.legend { display: flex; gap: 24rpx; justify-content: center; margin-top: 16rpx;
  &__item { font-size: 22rpx; color: #7A8B87; display: flex; align-items: center; gap: 8rpx; }
  &__dot { width: 16rpx; height: 16rpx; border-radius: 50%; }
}

.advice { font-size: 26rpx; color: #3C4A47; line-height: 1.8; }
.link-item { font-size: 24rpx; color: #7A8B87; padding: 8rpx 0; }
</style>
