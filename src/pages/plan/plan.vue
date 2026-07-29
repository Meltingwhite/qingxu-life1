<template>
  <view class="page">
    <qx-nav-bar title="AI 规划中心" />
    <view class="container">
      <!-- AI 头部 -->
      <view class="plan-hero">
        <view class="plan-hero__avatar">🌿</view>
        <view class="plan-hero__text">
          <view class="plan-hero__title">AI 智能规划</view>
          <view class="plan-hero__sub">碎片输入，自动归类 · 智能排布 · 冲突规避</view>
        </view>
      </view>

      <!-- 碎片化输入 -->
      <qx-card title="快速录入事项" icon="✏️">
        <view class="plan-input">
          <textarea
            class="plan-input__field"
            v-model="rawInput"
            placeholder="把脑子里的事倒出来吧，例如：明天上午开会、晚上跑步、买礼物..."
            :auto-height="true"
            :maxlength="300"
          />
          <view class="plan-input__btn" @tap="aiParse">AI 整理</view>
        </view>
      </qx-card>

      <!-- AI 解析结果 -->
      <qx-card title="AI 识别结果" icon="🤖" v-if="parsedItems.length > 0">
        <view class="plan-parsed" v-for="(p, i) in parsedItems" :key="i">
          <view class="plan-parsed__head">
            <text class="plan-parsed__title">{{ p.title }}</text>
            <text class="plan-parsed__cat">{{ CATEGORY_MAP[p.category].label }}</text>
          </view>
          <view class="plan-parsed__meta">
            <text>⏰ {{ p.startTime }}-{{ p.endTime }}</text>
            <text>｜{{ PRIORITY_MAP[p.priority].label }}</text>
          </view>
          <view class="plan-parsed__conflict" v-if="p.conflict">
            ⚠️ 与「{{ p.conflict }}」时间冲突，建议顺延
          </view>
        </view>
        <view class="plan-parsed__actions">
          <view class="plan-parsed__btn plan-parsed__btn--ghost" @tap="parsedItems = []">取消</view>
          <view class="plan-parsed__btn" @tap="confirmAdd">全部加入日程</view>
        </view>
      </qx-card>

      <!-- 一键优化 -->
      <qx-card title="今日日程优化" icon="✨">
        <view class="plan-opt">
          <view class="plan-opt__desc">AI 综合紧急度、能量时段、时间冲突，一键重排今日事项。</view>
          <view class="plan-opt__btn" @tap="doOptimize">一键智能优化</view>
          <view class="plan-opt__notes" v-if="optimizeNotes.length > 0">
            <view class="plan-opt__note" v-for="(n, i) in optimizeNotes" :key="i">· {{ n }}</view>
          </view>
        </view>
      </qx-card>

      <!-- 今日事项列表 -->
      <qx-card title="今日事项" icon="📋">
        <template #extra>
          <text class="plan-add" @tap="goSchedule">管理 ›</text>
        </template>
        <view v-if="todayItems.length === 0" class="plan-tip">今日还没有事项，从上面录入开始吧</view>
        <view class="plan-item" v-for="s in todayItems" :key="s.id">
          <view class="plan-item__time">
            <text class="plan-item__start">{{ s.startTime }}</text>
            <text class="plan-item__end">{{ s.endTime }}</text>
          </view>
          <view class="plan-item__body">
            <view class="plan-item__title" :class="{ 'is-done': s.status === 'done' }">{{ s.title }}</view>
            <view class="plan-item__tags">
              <text class="plan-tag" :style="{ background: CATEGORY_MAP[s.category].color + '22', color: CATEGORY_MAP[s.category].color }">{{ CATEGORY_MAP[s.category].label }}</text>
              <text class="plan-tag" :style="{ background: PRIORITY_MAP[s.priority].color + '22', color: PRIORITY_MAP[s.priority].color }">{{ PRIORITY_MAP[s.priority].label }}</text>
            </view>
          </view>
          <view class="plan-item__action" @tap="toggleDone(s)">{{ s.status === 'done' ? '↺' : '✓' }}</view>
        </view>
      </qx-card>

      <!-- 待办快览 -->
      <qx-card title="待办优先级排序" icon="📌" tap @tap="goSchedule">
        <view v-if="todos.length === 0" class="plan-tip">暂无待办</view>
        <view class="plan-todo" v-for="t in todos.slice(0, 5)" :key="t.id">
          <view class="plan-todo__bar" :style="{ width: t.urgencyScore + '%', background: urgencyColor(t.urgencyScore) }"></view>
          <text class="plan-todo__title">{{ t.title }}</text>
          <text class="plan-todo__score">{{ t.urgencyScore }}</text>
        </view>
      </qx-card>
    </view>
    <qx-ai-fab />
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { scheduleRepo, todoRepo } from '@/store/repositories'
import { aiCategorize, sortSchedule, detectConflict, optimizeSchedule, sortTodos, calcTodoUrgency } from '@/algorithms/schedule'
import { bus, EVENTS } from '@/utils/bus'
import { formatDate } from '@/utils/date'
import { CATEGORY_MAP, PRIORITY_MAP } from '@/constants'
import type { ScheduleItem, Priority, ScheduleCategory } from '@/types'

const rawInput = ref('')
const parsedItems = ref<Array<{ title: string; category: ScheduleCategory; priority: Priority; startTime: string; endTime: string; conflict?: string }>>([])
const todayItems = ref<ScheduleItem[]>([])
const todos = ref(sortTodos(todoRepo.find((t) => t.status !== 'done')).map((t) => ({ ...t, urgencyScore: calcTodoUrgency(t) })))
const optimizeNotes = ref<string[]>([])

const today = formatDate()

const refresh = () => {
  todayItems.value = sortSchedule(scheduleRepo.find((s) => s.date === today))
  todos.value = sortTodos(todoRepo.find((t) => t.status !== 'done')).map((t) => ({ ...t, urgencyScore: calcTodoUrgency(t) }))
}

onMounted(() => {
  refresh()
  bus.on(EVENTS.SCHEDULE_CHANGE, refresh)
  bus.on(EVENTS.TODO_CHANGE, refresh)
})
onShow(refresh)

/** AI 解析碎片输入 */
const aiParse = () => {
  const text = rawInput.value.trim()
  if (!text) {
    uni.showToast({ title: '请先输入事项', icon: 'none' })
    return
  }
  // 按顿号/逗号/换行切分
  const parts = text.split(/[、,\n，；;]/).map((s) => s.trim()).filter(Boolean)
  parsedItems.value = parts.map((p, idx) => {
    const { category, priority } = aiCategorize(p)
    // 简单时段推断
    let startTime = '09:00'
    if (/上午|早上|晨/.test(p)) startTime = '09:00'
    else if (/下午|午后/.test(p)) startTime = '14:00'
    else if (/晚上|晚|睡前/.test(p)) startTime = '20:00'
    else startTime = String(9 + idx * 2).padStart(2, '0') + ':00'
    const endHour = Math.min(23, parseInt(startTime) + 1)
    const endTime = String(endHour).padStart(2, '0') + ':00'
    // 冲突检测
    const conflict = detectConflict({ date: today, startTime, endTime, id: 'tmp_' + idx })
    return {
      title: p,
      category,
      priority,
      startTime,
      endTime,
      conflict: conflict.hasConflict ? conflict.with[0]?.title : undefined
    }
  })
  uni.showToast({ title: '已智能识别', icon: 'success' })
}

/** 确认加入日程 */
const confirmAdd = () => {
  parsedItems.value.forEach((p) => {
    scheduleRepo.add({
      title: p.title,
      date: today,
      startTime: p.startTime,
      endTime: p.endTime,
      category: p.category,
      priority: p.priority,
      status: 'pending',
      aiTagged: true,
      source: 'manual',
      remindOffset: 10
    })
  })
  uni.showToast({ title: `已加入 ${parsedItems.value.length} 项`, icon: 'success' })
  parsedItems.value = []
  rawInput.value = ''
  refresh()
}

/** 一键优化 */
const doOptimize = () => {
  const result = optimizeSchedule(today)
  optimizeNotes.value = result.notes
  refresh()
  uni.showToast({ title: '优化完成', icon: 'success' })
}

const toggleDone = (s: ScheduleItem) => {
  scheduleRepo.update(s.id, { status: s.status === 'done' ? 'pending' : 'done' })
  refresh()
}

const urgencyColor = (score: number) => {
  if (score >= 70) return '#D98C7F'
  if (score >= 40) return '#E6A87D'
  return '#9DBDB3'
}

const goSchedule = () => uni.navigateTo({ url: '/pages/schedule/schedule' })
</script>

<style lang="scss" scoped>
.page { min-height: 100vh; padding-bottom: 200rpx; }
.container { padding: 0 32rpx 32rpx; }

.plan-hero {
  display: flex; align-items: center; gap: 24rpx; padding: 16rpx 0 32rpx;
  &__avatar {
    width: 96rpx; height: 96rpx; border-radius: 50%;
    background: linear-gradient(135deg, #9DBDB3, #6E9B8F);
    display: flex; align-items: center; justify-content: center; font-size: 48rpx;
  }
  &__title { font-size: 34rpx; font-weight: 600; color: #3C4A47; }
  &__sub { font-size: 24rpx; color: #7A8B87; margin-top: 8rpx; }
}

.plan-input {
  &__field {
    width: 100%; min-height: 120rpx; padding: 20rpx; background: #F4F8F8;
    border-radius: 20rpx; font-size: 28rpx; line-height: 1.6; box-sizing: border-box;
  }
  &__btn {
    margin-top: 16rpx; padding: 20rpx; text-align: center;
    background: linear-gradient(135deg, #9DBDB3, #6E9B8F); color: #FFF;
    border-radius: 20rpx; font-size: 28rpx;
  }
}

.plan-parsed {
  padding: 20rpx 0; border-bottom: 1rpx solid #F0F4F4;
  &__head { display: flex; justify-content: space-between; align-items: center; }
  &__title { font-size: 28rpx; color: #3C4A47; font-weight: 500; }
  &__cat { font-size: 22rpx; color: #6E9B8F; background: #E8F0ED; padding: 4rpx 16rpx; border-radius: 16rpx; }
  &__meta { font-size: 24rpx; color: #7A8B87; margin-top: 8rpx; }
  &__conflict { font-size: 22rpx; color: #D98C7F; margin-top: 8rpx; }
  &__actions { display: flex; gap: 16rpx; margin-top: 20rpx; }
  &__btn {
    flex: 1; padding: 20rpx; text-align: center; border-radius: 20rpx; font-size: 28rpx;
    background: linear-gradient(135deg, #9DBDB3, #6E9B8F); color: #FFF;
    &--ghost { background: #F4F8F8; color: #7A8B87; }
  }
}

.plan-opt {
  &__desc { font-size: 26rpx; color: #7A8B87; line-height: 1.6; }
  &__btn {
    margin-top: 20rpx; padding: 24rpx; text-align: center;
    background: linear-gradient(135deg, #A89BC4, #8DA9C4); color: #FFF;
    border-radius: 20rpx; font-size: 30rpx; font-weight: 500;
  }
  &__notes { margin-top: 20rpx; }
  &__note { font-size: 24rpx; color: #7A8B87; padding: 8rpx 0; line-height: 1.6; }
}

.plan-tip { font-size: 26rpx; color: #B0BFBB; padding: 16rpx 0; }
.plan-add { font-size: 24rpx; color: #6E9B8F; }

.plan-item {
  display: flex; align-items: center; padding: 20rpx 0; border-bottom: 1rpx solid #F0F4F4;
  &:last-child { border-bottom: none; }
  &__time { width: 100rpx; display: flex; flex-direction: column; }
  &__start { font-size: 26rpx; color: #3C4A47; font-weight: 500; }
  &__end { font-size: 20rpx; color: #B0BFBB; }
  &__body { flex: 1; margin-left: 16rpx; }
  &__title { font-size: 28rpx; color: #3C4A47; &.is-done { text-decoration: line-through; color: #B0BFBB; } }
  &__tags { display: flex; gap: 8rpx; margin-top: 8rpx; }
  &__action {
    width: 64rpx; height: 64rpx; border-radius: 50%; background: #F4F8F8;
    display: flex; align-items: center; justify-content: center; font-size: 32rpx; color: #6E9B8F;
  }
}

.plan-tag { font-size: 20rpx; padding: 4rpx 12rpx; border-radius: 12rpx; }

.plan-todo {
  display: flex; align-items: center; padding: 16rpx 0; position: relative;
  &__bar { position: absolute; left: 0; top: 50%; height: 4rpx; transform: translateY(-50%); border-radius: 2rpx; opacity: 0.3; }
  &__title { flex: 1; font-size: 28rpx; color: #3C4A47; margin-left: 16rpx; }
  &__score { font-size: 24rpx; color: #7A8B87; }
}
</style>
