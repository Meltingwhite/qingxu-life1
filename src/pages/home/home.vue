<template>
  <view class="page">
    <!-- 顶部问候区 -->
    <view class="home-hero" :style="{ paddingTop: statusBarHeight + 48 + 'rpx' }">
      <view class="home-hero__row">
        <view class="home-hero__greet">
          <view class="home-hero__hi">{{ greet }}</view>
          <view class="home-hero__name">{{ profile.nickname }}，慢慢来 🌿</view>
        </view>
        <view class="home-hero__avatar" @tap="goSettings">{{ profile.nickname.slice(0, 1) }}</view>
      </view>
      <view class="home-hero__date">{{ dateText }}</view>

      <!-- 今日积分环 -->
      <view class="home-hero__score">
        <view class="home-ring">
          <view class="home-ring__inner">
            <text class="home-ring__num">{{ todayPoint }}</text>
            <text class="home-ring__label">今日积分</text>
          </view>
        </view>
        <view class="home-hero__stats">
          <view class="home-stat" @tap="go('/pages/schedule/schedule')">
            <text class="home-stat__num">{{ scheduleDone }}/{{ scheduleTotal }}</text>
            <text class="home-stat__label">日程</text>
          </view>
          <view class="home-stat" @tap="go('/pages/diet/diet')">
            <text class="home-stat__num">{{ dietCal }}</text>
            <text class="home-stat__label">摄入 kcal</text>
          </view>
          <view class="home-stat" @tap="go('/pages/sport/sport')">
            <text class="home-stat__num">{{ sportCal }}</text>
            <text class="home-stat__label">消耗 kcal</text>
          </view>
        </view>
      </view>
    </view>

    <view class="home-body">
      <!-- 热量缺口闭环卡片 -->
      <qx-card title="今日热量闭环" icon="🔥" tap @tap="go('/pages/diet/diet')">
        <view class="home-gap">
          <view class="home-gap__item">
            <text class="home-gap__val">{{ gap.intake }}</text>
            <text class="home-gap__lbl">摄入</text>
          </view>
          <text class="home-gap__arrow">→</text>
          <view class="home-gap__item">
            <text class="home-gap__val">{{ gap.burn }}</text>
            <text class="home-gap__lbl">消耗</text>
          </view>
          <text class="home-gap__arrow">=</text>
          <view class="home-gap__item">
            <text class="home-gap__val" :class="{ 'is-good': gap.status === 'deficit', 'is-bad': gap.status === 'surplus' }">
              {{ gap.gap > 0 ? '+' : '' }}{{ gap.gap }}
            </text>
            <text class="home-gap__lbl">缺口</text>
          </view>
        </view>
        <view class="home-gap__advice">{{ gap.advice }}</view>
      </qx-card>

      <!-- 今日日程 -->
      <qx-card title="今日安排" icon="📋" tap @tap="go('/pages/schedule/schedule')">
        <template #extra>
          <text class="home-more">全部 ›</text>
        </template>
        <view v-if="todaySchedules.length === 0" class="home-tip">今天还没有安排，去规划一下？</view>
        <view v-else>
          <view class="home-schedule" v-for="s in todaySchedules.slice(0, 4)" :key="s.id">
            <view class="home-schedule__time">{{ s.startTime }}</view>
            <view class="home-schedule__dot" :class="{ 'is-done': s.status === 'done' }"></view>
            <view class="home-schedule__title" :class="{ 'is-done': s.status === 'done' }">{{ s.title }}</view>
            <view class="home-schedule__cat">{{ categoryLabel(s.category) }}</view>
          </view>
        </view>
      </qx-card>

      <!-- 习惯打卡快览 -->
      <qx-card title="今日习惯" icon="🌱" tap @tap="go('/pages/habit/habit')">
        <view class="home-habit">
          <view class="home-habit__item" v-for="h in habits.slice(0, 4)" :key="h.id" @tap="toggleHabit(h.id)">
            <view class="home-habit__circle" :class="{ 'is-done': h.records[today] }">
              <text>{{ h.records[today] ? '✓' : h.icon }}</text>
            </view>
            <text class="home-habit__name">{{ h.name }}</text>
            <text class="home-habit__streak">{{ h.streak }}天</text>
          </view>
        </view>
      </qx-card>

      <!-- 情绪快记 -->
      <qx-card title="今日心情" icon="💫" tap @tap="go('/pages/emotion/emotion')">
        <view class="home-mood">
          <view
            class="home-mood__emoji"
            v-for="m in moodList"
            :key="m.key"
            :class="{ 'is-active': todayMood === m.key }"
            @tap="logMood(m.key)"
          >{{ m.emoji }}</view>
        </view>
        <view class="home-mood__tip" v-if="!todayMood">点一下今天的心情，10 秒搞定</view>
        <view class="home-mood__tip" v-else>已记录，今天辛苦啦</view>
      </qx-card>

      <!-- 功能入口九宫格 -->
      <qx-card title="全部场景" icon="✨">
        <view class="home-grid">
          <view class="home-grid__item" v-for="e in entries" :key="e.path" @tap="go(e.path)">
            <view class="home-grid__icon" :style="{ background: e.bg }">{{ e.icon }}</view>
            <text class="home-grid__text">{{ e.text }}</text>
          </view>
        </view>
      </qx-card>

      <!-- 通勤预判 -->
      <qx-card title="通勤预判" icon="🚌" v-if="commute.needCommute" tap @tap="go('/pages/commute/commute')">
        <view class="home-commute">
          <view class="home-commute__row">
            <text class="home-commute__lbl">建议出门</text>
            <text class="home-commute__val">{{ commute.suggestLeaveTime }}</text>
          </view>
          <view class="home-commute__row">
            <text class="home-commute__lbl">预计到达</text>
            <text class="home-commute__val">{{ commute.expectedArrive }}</text>
          </view>
          <view class="home-commute__advice" v-if="commute.weatherAdvice">{{ commute.weatherAdvice }}</view>
        </view>
      </qx-card>

      <view class="home-footer">青序之旅 · 慢慢来，比较快 🌿</view>
    </view>

    <!-- 全局 AI 助手 -->
    <qx-ai-fab />
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { profileStore, scheduleRepo, habitRepo, emotionRepo, dietRepo, sportRepo } from '@/store/repositories'
import { todayPoints, habitCheckinPoints, awardPoints } from '@/algorithms/habit'
import { dietDailyStat, sportDailyStat, calorieGap } from '@/algorithms/calorie'
import { sortSchedule, categoryLabel } from '@/algorithms/schedule'
import { predictCommute } from '@/algorithms/commute'
import { bus, EVENTS } from '@/utils/bus'
import { formatDate } from '@/utils/date'
import { MOOD_MAP } from '@/constants'
import type { Mood } from '@/types'

const statusBarHeight = ref(20)
try { statusBarHeight.value = uni.getSystemInfoSync().statusBarHeight || 20 } catch {}

const profile = ref(profileStore.get())
const today = formatDate()

/** 首次登录引导检测 */
const checkOnboarding = () => {
  if (!profileStore.isOnboarded()) {
    uni.redirectTo({ url: '/pages/onboarding/onboarding' })
  }
}

const todayPoint = ref(0)
const scheduleDone = ref(0)
const scheduleTotal = ref(0)
const dietCal = ref(0)
const sportCal = ref(0)
const todaySchedules = ref(sortSchedule(scheduleRepo.find((s) => s.date === today)))
const habits = ref(habitRepo.all())
const todayMood = ref<'' | Mood>('')
const gap = ref({ intake: 0, burn: 0, target: 0, gap: 0, status: 'balance' as const, advice: '' })
const commute = ref({ needCommute: false, remindOffset: 0, estimatedCost: 0 } as any)

const greet = computed(() => {
  const h = new Date().getHours()
  if (h < 6) return '夜深啦'
  if (h < 11) return '早上好'
  if (h < 14) return '中午好'
  if (h < 18) return '下午好'
  return '晚上好'
})

const dateText = computed(() => {
  const d = new Date()
  const w = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()]
  return `${d.getMonth() + 1}月${d.getDate()}日 ${w}`
})

const moodList = Object.entries(MOOD_MAP).map(([k, v]) => ({ key: k as Mood, emoji: v.emoji, label: v.label }))

const entries = [
  { path: '/pages/plan/plan', icon: '🤖', text: 'AI规划', bg: '#E8F0ED' },
  { path: '/pages/sleep/sleep', icon: '🌙', text: '作息', bg: '#E8EDF4' },
  { path: '/pages/account/account', icon: '💰', text: '记账', bg: '#F4EDE8' },
  { path: '/pages/emotion/emotion', icon: '💫', text: '情绪', bg: '#F0E8F4' },
  { path: '/pages/habit/habit', icon: '🌱', text: '习惯', bg: '#E8F0E8' },
  { path: '/pages/diet/diet', icon: '🍱', text: '饮食', bg: '#F4E8E8' },
  { path: '/pages/sport/sport', icon: '🏃', text: '运动', bg: '#E8F4F0' },
  { path: '/pages/commute/commute', icon: '🚌', text: '通勤', bg: '#E8E8F4' },
  { path: '/pages/memo/memo', icon: '📝', text: '备忘', bg: '#F4F0E8' },
  { path: '/pages/fragment/fragment', icon: '⏳', text: '碎片', bg: '#E8F4F4' },
  { path: '/pages/review/review', icon: '📊', text: '复盘', bg: '#F0F4E8' },
  { path: '/pages/settings/settings', icon: '⚙️', text: '设置', bg: '#EDEDED' }
]

const refresh = () => {
  profile.value = profileStore.get()
  todayPoint.value = todayPoints(today)
  const list = scheduleRepo.find((s) => s.date === today)
  scheduleDone.value = list.filter((s) => s.status === 'done').length
  scheduleTotal.value = list.length
  todaySchedules.value = sortSchedule(list)
  dietCal.value = dietDailyStat(today).totalCalories
  sportCal.value = sportDailyStat(today).totalCalories
  habits.value = habitRepo.all()
  gap.value = calorieGap(today)
  commute.value = predictCommute(today)
  const emo = emotionRepo.find((e) => e.date === today)
  todayMood.value = emo.length ? emo[0].mood : ''
}

onMounted(() => {
  checkOnboarding()
  refresh()
  bus.on(EVENTS.HOME_REFRESH, refresh)
  bus.on(EVENTS.SCHEDULE_CHANGE, refresh)
  bus.on(EVENTS.HABIT_CHANGE, refresh)
  bus.on(EVENTS.DIET_CHANGE, refresh)
  bus.on(EVENTS.SPORT_CHANGE, refresh)
})

onShow(() => { checkOnboarding(); refresh() })

const go = (url: string) => {
  if (['/pages/home/home', '/pages/plan/plan', '/pages/schedule/schedule', '/pages/review/review', '/pages/settings/settings'].includes(url)) {
    uni.switchTab({ url })
  } else {
    uni.navigateTo({ url })
  }
}

const goSettings = () => uni.switchTab({ url: '/pages/settings/settings' })

const toggleHabit = (id: string) => {
  const h = habitRepo.findById(id)
  if (!h) return
  const isDone = !!h.records[today]
  const records = { ...h.records, [today]: !isDone }
  const streak = !isDone ? h.streak + 1 : Math.max(0, h.streak - 1)
  habitRepo.update(id, { records, streak, maxStreak: Math.max(h.maxStreak, streak), points: h.points + (isDone ? 0 : habitCheckinPoints(h)) })
  if (!isDone) awardPoints('habit', `习惯打卡：${h.name}`, habitCheckinPoints(h), id)
  refresh()
}

const logMood = (mood: Mood) => {
  const exist = emotionRepo.find((e) => e.date === today)
  if (exist.length > 0) {
    emotionRepo.update(exist[0].id, { mood, score: MOOD_MAP[mood].score })
  } else {
    emotionRepo.add({ date: today, mood, score: MOOD_MAP[mood].score })
  }
  refresh()
}
</script>

<style lang="scss" scoped>
.page { min-height: 100vh; padding-bottom: 200rpx; }

.home-hero {
  background: linear-gradient(180deg, #E8F0ED 0%, #F4F8F8 100%);
  padding: 0 32rpx 48rpx;

  &__row { display: flex; align-items: center; justify-content: space-between; }
  &__hi { font-size: 44rpx; font-weight: 700; color: #3C4A47; }
  &__name { font-size: 26rpx; color: #7A8B87; margin-top: 8rpx; }
  &__avatar {
    width: 80rpx; height: 80rpx; border-radius: 50%;
    background: linear-gradient(135deg, #9DBDB3, #6E9B8F);
    color: #FFF; display: flex; align-items: center; justify-content: center;
    font-size: 32rpx; font-weight: 600;
  }
  &__date { font-size: 24rpx; color: #7A8B87; margin-top: 16rpx; }

  &__score { display: flex; align-items: center; gap: 32rpx; margin-top: 32rpx; }
  &__stats { flex: 1; display: flex; justify-content: space-around; }
}

.home-ring {
  width: 200rpx; height: 200rpx; border-radius: 50%;
  background: conic-gradient(#6E9B8F 0%, #6E9B8F var(--p, 60%), #E8F0ED var(--p, 60%), #E8F0ED 100%);
  display: flex; align-items: center; justify-content: center;
  &__inner {
    width: 160rpx; height: 160rpx; border-radius: 50%; background: #FFF;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
  }
  &__num { font-size: 44rpx; font-weight: 700; color: #6E9B8F; }
  &__label { font-size: 22rpx; color: #7A8B87; margin-top: 4rpx; }
}

.home-stat {
  display: flex; flex-direction: column; align-items: center;
  &__num { font-size: 32rpx; font-weight: 600; color: #3C4A47; }
  &__label { font-size: 22rpx; color: #7A8B87; margin-top: 4rpx; }
}

.home-body { padding: 24rpx 32rpx; margin-top: -16rpx; }
.home-more { font-size: 24rpx; color: #6E9B8F; }
.home-tip { font-size: 26rpx; color: #B0BFBB; padding: 16rpx 0; }

.home-gap {
  display: flex; align-items: center; justify-content: space-around; padding: 16rpx 0;
  &__item { display: flex; flex-direction: column; align-items: center; }
  &__val { font-size: 36rpx; font-weight: 600; color: #3C4A47; }
  &__lbl { font-size: 22rpx; color: #7A8B87; margin-top: 4rpx; }
  &__arrow { font-size: 28rpx; color: #B0BFBB; }
  &__advice { font-size: 24rpx; color: #7A8B87; margin-top: 16rpx; line-height: 1.6; }
}
.is-good { color: #7FB069 !important; }
.is-bad { color: #D98C7F !important; }

.home-schedule {
  display: flex; align-items: center; padding: 16rpx 0;
  border-bottom: 1rpx solid #F0F4F4;
  &:last-child { border-bottom: none; }
  &__time { font-size: 24rpx; color: #6E9B8F; width: 96rpx; }
  &__dot {
    width: 16rpx; height: 16rpx; border-radius: 50%; background: #9DBDB3; margin: 0 16rpx;
    &.is-done { background: #7FB069; }
  }
  &__title {
    flex: 1; font-size: 28rpx; color: #3C4A47;
    &.is-done { text-decoration: line-through; color: #B0BFBB; }
  }
  &__cat { font-size: 22rpx; color: #B0BFBB; }
}

.home-habit {
  display: flex; flex-wrap: wrap; gap: 24rpx;
  &__item { display: flex; flex-direction: column; align-items: center; width: 140rpx; }
  &__circle {
    width: 88rpx; height: 88rpx; border-radius: 50%; background: #F4F8F8;
    display: flex; align-items: center; justify-content: center; font-size: 36rpx;
    &.is-done { background: linear-gradient(135deg, #9DBDB3, #6E9B8F); color: #FFF; }
  }
  &__name { font-size: 22rpx; color: #3C4A47; margin-top: 8rpx; }
  &__streak { font-size: 20rpx; color: #6E9B8F; }
}

.home-mood {
  display: flex; justify-content: space-around; padding: 16rpx 0;
  &__emoji {
    font-size: 56rpx; opacity: 0.5; transition: all 0.2s;
    &.is-active { opacity: 1; transform: scale(1.15); }
  }
  &__tip { font-size: 24rpx; color: #7A8B87; text-align: center; margin-top: 12rpx; }
}

.home-grid {
  display: flex; flex-wrap: wrap;
  &__item {
    width: 25%; display: flex; flex-direction: column; align-items: center; padding: 20rpx 0;
  }
  &__icon {
    width: 88rpx; height: 88rpx; border-radius: 28rpx; display: flex;
    align-items: center; justify-content: center; font-size: 40rpx;
  }
  &__text { font-size: 22rpx; color: #3C4A47; margin-top: 12rpx; }
}

.home-commute {
  &__row { display: flex; justify-content: space-between; padding: 12rpx 0; }
  &__lbl { font-size: 26rpx; color: #7A8B87; }
  &__val { font-size: 30rpx; font-weight: 600; color: #3C4A47; }
  &__advice { font-size: 24rpx; color: #E6A87D; margin-top: 12rpx; line-height: 1.6; }
}

.home-footer { text-align: center; font-size: 22rpx; color: #B0BFBB; padding: 40rpx 0; }
</style>
