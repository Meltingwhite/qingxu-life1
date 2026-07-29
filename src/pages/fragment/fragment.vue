<template>
  <view class="page">
    <qx-nav-bar title="碎片时间" />
    <view class="container">
      <!-- 概念说明 -->
      <view class="hero">
        <view class="hero__icon">⏳</view>
        <view class="hero__title">碎片时间智能规划</view>
        <view class="hero__sub">识别空闲时段 · 匹配轻量任务 · 最大化时间价值</view>
      </view>

      <!-- 今日空闲时段识别 -->
      <qx-card title="今日识别到的空闲时段" icon="🔍">
        <view v-if="freeSlots.length === 0" class="empty-tip">暂未识别到明显空闲时段，去日程页安排一下吧</view>
        <view class="slot" v-for="(s, i) in freeSlots" :key="i">
          <view class="slot__time">
            <text class="slot__start">{{ s.start }}</text>
            <text class="slot__dash">—</text>
            <text class="slot__end">{{ s.end }}</text>
          </view>
          <view class="slot__info">
            <view class="slot__duration">{{ s.duration }} 分钟空闲</view>
            <view class="slot__task">
              <text class="slot__task-icon">{{ FRAGMENT_TASK_MAP[s.suggestedTask].icon }}</text>
              <text class="slot__task-name">{{ FRAGMENT_TASK_MAP[s.suggestedTask].label }}</text>
            </view>
            <view class="slot__reason">{{ s.reason }}</view>
          </view>
        </view>
      </qx-card>

      <!-- 通勤碎片时间 -->
      <qx-card title="通勤碎片时间" icon="🚌">
        <view class="commute-frag" v-if="commuteFrag">
          <view class="commute-frag__head">
            <text class="commute-frag__route">{{ commuteFrag.route }}</text>
            <text class="commute-frag__dur">{{ commuteFrag.duration }} 分钟</text>
          </view>
          <view class="commute-frag__task">
            <text class="commute-frag__icon">{{ commuteFrag.icon }}</text>
            <view class="commute-frag__main">
              <view class="commute-frag__name">{{ commuteFrag.task }}</view>
              <view class="commute-frag__reason">{{ commuteFrag.reason }}</view>
            </view>
          </view>
        </view>
        <view v-else class="empty-tip">今天无需通勤，享受悠闲时光</view>
      </qx-card>

      <!-- 任务库 -->
      <qx-card title="轻量任务库" icon="📚">
        <view class="task" v-for="t in tasks" :key="t.k">
          <view class="task__icon">{{ t.icon }}</view>
          <view class="task__main">
            <view class="task__name">{{ t.label }}</view>
            <view class="task__meta">最少 {{ t.minMinutes }} 分钟 · {{ t.desc }}</view>
          </view>
          <view class="task__go" @tap="startTask(t)">开始</view>
        </view>
      </qx-card>

      <!-- 今日碎片利用统计 -->
      <qx-card title="今日碎片利用" icon="📊">
        <view class="stat-row">
          <view class="stat-item">
            <text class="stat-num">{{ usedMinutes }}</text>
            <text class="stat-lbl">已利用分钟</text>
          </view>
          <view class="stat-item">
            <text class="stat-num">{{ totalFreeMinutes }}</text>
            <text class="stat-lbl">总空闲分钟</text>
          </view>
          <view class="stat-item">
            <text class="stat-num">{{ usageRate }}%</text>
            <text class="stat-lbl">利用率</text>
          </view>
        </view>
        <view class="usage-bar">
          <view class="usage-fill" :style="{ width: usageRate + '%' }"></view>
        </view>
      </qx-card>

      <!-- 联动说明 -->
      <qx-card title="数据联动" icon="🔗">
        <view class="link-item">· 根据日程空闲自动识别可用时段</view>
        <view class="link-item">· 通勤时长智能匹配碎片任务</view>
        <view class="link-item">· 任务完成计入习惯/积分体系</view>
      </qx-card>
    </view>
    <qx-ai-fab />
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { scheduleRepo } from '@/store/repositories'
import { predictCommute, commuteFragmentTask } from '@/algorithms/commute'
import { bus, EVENTS } from '@/utils/bus'
import { formatDate, timeToMinutes, timeDiffMinutes, minutesToTime } from '@/utils/date'
import { FRAGMENT_TASK_MAP } from '@/constants'
import type { FreeSlot, FragmentTask } from '@/types'

const today = formatDate()
const schedules = ref(scheduleRepo.find((s) => s.date === today))

const refresh = () => { schedules.value = scheduleRepo.find((s) => s.date === today) }
onMounted(() => { refresh(); bus.on(EVENTS.SCHEDULE_CHANGE, refresh) })
onShow(refresh)

/** 识别日程间的空闲时段 */
const freeSlots = computed<FreeSlot[]>(() => {
  const list = [...schedules.value].filter((s) => s.status !== 'done').sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime))
  const slots: FreeSlot[] = []
  // 早 8 点到晚 22 点之间找空档
  let cursor = 8 * 60
  const endBound = 22 * 60
  for (const s of list) {
    const sStart = timeToMinutes(s.startTime)
    if (sStart - cursor >= 15) {
      slots.push(makeSlot(cursor, sStart))
    }
    cursor = Math.max(cursor, sStart + timeDiffMinutes(s.startTime, s.endTime))
  }
  if (endBound - cursor >= 15) slots.push(makeSlot(cursor, endBound))
  return slots
})

function makeSlot(start: number, end: number): FreeSlot {
  const duration = end - start
  const task = matchTask(duration)
  return {
    date: today,
    start: minutesToTime(start),
    end: minutesToTime(end),
    duration,
    suggestedTask: task,
    reason: `${duration} 分钟空档，推荐${FRAGMENT_TASK_MAP[task].label}，刚好够用又不累。`
  }
}

function matchTask(min: number): FragmentTask {
  if (min >= 30) return 'read'
  if (min >= 15) return 'word'
  if (min >= 10) return 'review'
  return 'meditate'
}

const commuteFrag = computed(() => {
  const predict = predictCommute(today)
  if (!predict.needCommute || !predict.route) return null
  const t = commuteFragmentTask(predict.route.duration)
  const iconMap: Record<string, string> = { '冥想': '🧘', '背单词': '🔤', '听书/阅读': '📖', '规划/复盘': '📋' }
  return {
    route: predict.route.name,
    duration: predict.route.duration,
    task: t.task,
    icon: iconMap[t.task] || '⏳',
    reason: t.reason
  }
})

const tasks = Object.entries(FRAGMENT_TASK_MAP).map(([k, v]) => ({
  k: k as FragmentTask, label: v.label, icon: v.icon, minMinutes: v.minMinutes,
  desc: { word: '背 10 个单词', read: '读一章书', meditate: '闭眼深呼吸', stretch: '活动肩颈', review: '复盘今日', plan: '规划明天' }[k as FragmentTask] || ''
}))

const totalFreeMinutes = computed(() => freeSlots.value.reduce((s, x) => s + x.duration, 0))
const usedMinutes = ref(0)
const usageRate = computed(() => totalFreeMinutes.value > 0 ? Math.round(usedMinutes.value / totalFreeMinutes.value * 100) : 0)

const startTask = (t: any) => {
  usedMinutes.value += t.minMinutes
  uni.showToast({ title: `开始${t.label} ${t.minMinutes}分钟`, icon: 'none' })
}
</script>

<style lang="scss" scoped>
.page { min-height: 100vh; padding-bottom: 200rpx; }
.container { padding: 0 32rpx 32rpx; }

.hero { text-align: center; padding: 32rpx 0;
  &__icon { font-size: 80rpx; }
  &__title { font-size: 32rpx; font-weight: 600; color: #3C4A47; margin-top: 12rpx; }
  &__sub { font-size: 24rpx; color: #7A8B87; margin-top: 8rpx; }
}

.empty-tip { font-size: 26rpx; color: #B0BFBB; padding: 16rpx 0; }

.slot {
  display: flex; padding: 20rpx 0; border-bottom: 1rpx solid #F0F4F4;
  &:last-child { border-bottom: none; }
  &__time { width: 140rpx; display: flex; flex-direction: column; align-items: center; padding-top: 8rpx; }
  &__start, &__end { font-size: 26rpx; color: #3C4A47; font-weight: 500; }
  &__dash { color: #C8DCD6; margin: 4rpx 0; }
  &__info { flex: 1; margin-left: 20rpx; }
  &__duration { font-size: 24rpx; color: #6E9B8F; }
  &__task { display: flex; align-items: center; gap: 8rpx; margin-top: 8rpx; }
  &__task-icon { font-size: 28rpx; }
  &__task-name { font-size: 28rpx; color: #3C4A47; font-weight: 500; }
  &__reason { font-size: 22rpx; color: #7A8B87; margin-top: 8rpx; line-height: 1.5; }
}

.commute-frag {
  &__head { display: flex; justify-content: space-between; padding-bottom: 16rpx; border-bottom: 1rpx solid #F0F4F4; }
  &__route { font-size: 28rpx; color: #3C4A47; font-weight: 500; }
  &__dur { font-size: 26rpx; color: #6E9B8F; }
  &__task { display: flex; gap: 16rpx; margin-top: 16rpx; }
  &__icon { width: 72rpx; height: 72rpx; border-radius: 50%; background: #F0E8F4; display: flex; align-items: center; justify-content: center; font-size: 36rpx; }
  &__main { flex: 1; }
  &__name { font-size: 28rpx; color: #3C4A47; font-weight: 500; }
  &__reason { font-size: 22rpx; color: #7A8B87; margin-top: 4rpx; line-height: 1.5; }
}

.task { display: flex; align-items: center; padding: 16rpx 0; border-bottom: 1rpx solid #F0F4F4; &:last-child { border-bottom: none; }
  &__icon { width: 64rpx; height: 64rpx; border-radius: 16rpx; background: #E8F0ED; display: flex; align-items: center; justify-content: center; font-size: 32rpx; }
  &__main { flex: 1; margin-left: 16rpx; }
  &__name { font-size: 28rpx; color: #3C4A47; font-weight: 500; }
  &__meta { font-size: 22rpx; color: #7A8B87; margin-top: 4rpx; }
  &__go { font-size: 24rpx; color: #6E9B8F; background: #E8F0ED; padding: 10rpx 24rpx; border-radius: 24rpx; }
}

.stat-row { display: flex; justify-content: space-around; margin-bottom: 16rpx; }
.stat-item { display: flex; flex-direction: column; align-items: center;
  .stat-num { font-size: 36rpx; font-weight: 600; color: #3C4A47; }
  .stat-lbl { font-size: 22rpx; color: #7A8B87; margin-top: 4rpx; }
}
.usage-bar { height: 16rpx; background: #F0F4F4; border-radius: 8rpx; overflow: hidden; }
.usage-fill { height: 100%; background: linear-gradient(90deg, #9DBDB3, #6E9B8F); border-radius: 8rpx; transition: width 0.3s; }

.link-item { font-size: 24rpx; color: #7A8B87; padding: 8rpx 0; }
</style>
