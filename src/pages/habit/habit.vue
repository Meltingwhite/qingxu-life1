<template>
  <view class="page">
    <qx-nav-bar title="习惯打卡" />
    <view class="container">
      <!-- 今日成长 -->
      <view class="hab-hero">
        <view class="hab-hero__row">
          <view class="hab-hero__item">
            <text class="hab-hero__num">{{ todayDone }}</text>
            <text class="hab-hero__lbl">今日完成</text>
          </view>
          <view class="hab-hero__item">
            <text class="hab-hero__num">{{ totalPoints }}</text>
            <text class="hab-hero__lbl">累计积分</text>
          </view>
          <view class="hab-hero__item">
            <text class="hab-hero__num">{{ maxStreak }}</text>
            <text class="hab-hero__lbl">最长连续</text>
          </view>
        </view>
        <view class="hab-hero__tip">{{ growthTip }}</view>
      </view>

      <!-- 添加习惯 -->
      <view class="add-btn" @tap="openForm">+ 创建新习惯</view>

      <!-- 习惯列表 -->
      <view class="hab-item" v-for="h in habits" :key="h.id">
        <view class="hab-item__head">
          <view class="hab-item__icon">{{ h.icon }}</view>
          <view class="hab-item__main">
            <view class="hab-item__name">{{ h.name }}</view>
            <view class="hab-item__meta">
              <text class="hab-item__streak">🔥 连续 {{ h.streak }} 天</text>
              <text class="hab-item__points">+{{ h.points }} 积分</text>
            </view>
          </view>
          <view class="hab-item__check" :class="{ 'is-done': h.records[today] }" @tap="toggle(h)">
            {{ h.records[today] ? '✓' : '○' }}
          </view>
        </view>

        <!-- 近 7 天打卡轨迹 -->
        <view class="hab-track">
          <view class="hab-track__day" v-for="d in last7" :key="d.date">
            <view class="hab-track__dot" :class="{ 'is-done': h.records[d.date] }"></view>
            <text class="hab-track__lbl">{{ d.lbl }}</text>
          </view>
        </view>

        <!-- AI 自适应建议 -->
        <view class="hab-advice" v-if="h.advice">
          <text class="hab-advice__icon">🌿</text>
          <text class="hab-advice__text">{{ h.advice }}</text>
        </view>
      </view>

      <qx-empty v-if="habits.length === 0" icon="🌱" text="还没有习惯" subText="从一个小习惯开始，温柔地养成自律" btnText="创建习惯" @action="openForm" />

      <!-- 每日成长小结 -->
      <qx-card title="每日成长小结" icon="📅">
        <view class="growth" v-for="d in recentGrowth" :key="d.date">
          <view class="growth__date">{{ d.date.slice(5) }}</view>
          <view class="growth__bar">
            <view class="growth__fill" :style="{ width: (d.total ? d.done / d.total : 0) * 100 + '%' }"></view>
          </view>
          <text class="growth__txt">{{ d.done }}/{{ d.total }} · +{{ d.points }}</text>
        </view>
      </qx-card>

      <!-- 联动说明 -->
      <qx-card title="正向激励体系" icon="🔗">
        <view class="link-item">· 无惩罚机制：漏打卡不会扣分，只有正向反馈</view>
        <view class="link-item">· 7 天数据自适应：AI 根据完成率调整提醒强度</view>
        <view class="link-item">· 习惯积分纳入「月度复盘」习惯维度</view>
        <view class="link-item">· 连续打卡有递增奖励（最高 7 天倍率）</view>
      </qx-card>
    </view>

    <!-- 添加习惯表单 -->
    <view class="mask" v-if="showForm" @tap="showForm = false"></view>
    <view class="form" v-if="showForm">
      <view class="form__title">创建习惯</view>
      <input class="form__input" v-model="form.name" placeholder="习惯名称，如：晨起喝水" />
      <view class="form__label">选择图标</view>
      <view class="form__icons">
        <text class="form__icon" v-for="i in icons" :key="i" :class="{ 'is-on': form.icon === i }" @tap="form.icon = i">{{ i }}</text>
      </view>
      <view class="form__label">习惯类型</view>
      <view class="form__chips">
        <text class="chip" v-for="t in types" :key="t.k" :class="{ 'is-on': form.type === t.k }" @tap="form.type = t.k">{{ t.label }}</text>
      </view>
      <view class="form__label">每周目标（天）</view>
      <view class="form__chips">
        <text class="chip" v-for="n in [3,4,5,6,7]" :key="n" :class="{ 'is-on': form.targetWeek === n }" @tap="form.targetWeek = n">{{ n }}天</text>
      </view>
      <view class="form__actions">
        <view class="form__btn form__btn--ghost" @tap="showForm = false">取消</view>
        <view class="form__btn" @tap="submit">创建</view>
      </view>
    </view>
    <qx-ai-fab />
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { habitRepo } from '@/store/repositories'
import { habitCheckinPoints, awardPoints, todayPoints } from '@/algorithms/habit'
import { analyzeHabit7Days } from '@/algorithms/habit'
import { bus, EVENTS } from '@/utils/bus'
import { formatDate, recentDays, dayOfWeek } from '@/utils/date'
import type { Habit, HabitType } from '@/types'

const today = formatDate()
const habits = ref<Array<Habit & { advice?: string }>>([])
const showForm = ref(false)
const form = ref({ name: '', icon: '🌱', type: 'life' as HabitType, targetWeek: 7 })

const icons = ['🌱', '💧', '📖', '🧘', '🏃', '💊', '☀️', '🌙', '✍️', '🎨', '🎵', '🧹']
const types = [
  { k: 'life' as HabitType, label: '生活' },
  { k: 'study' as HabitType, label: '学习' },
  { k: 'work' as HabitType, label: '工作' },
  { k: 'health' as HabitType, label: '健康' }
]

const last7 = computed(() => recentDays(7).map((d) => ({ date: d, lbl: ['日', '一', '二', '三', '四', '五', '六'][dayOfWeek(d)] })))

const todayDone = computed(() => habits.value.filter((h) => h.records[today]).length)
const totalPoints = computed(() => habits.value.reduce((s, h) => s + h.points, 0))
const maxStreak = computed(() => habits.value.reduce((m, h) => Math.max(m, h.maxStreak), 0))

const growthTip = computed(() => {
  const rate = habits.value.length ? todayDone.value / habits.value.length : 0
  if (rate === 1) return '今天的习惯全部完成啦，给自己一个温柔的拥抱 🌿'
  if (rate >= 0.5) return '已经完成一半，继续保持节奏～'
  if (todayDone.value > 0) return '开了个好头，慢慢来不着急。'
  return '从一个小习惯开始，今天也会是不错的一天。'
})

const recentGrowth = computed(() => {
  return recentDays(7).reverse().map((d) => {
    const done = habits.value.filter((h) => h.records[d]).length
    const total = habits.value.length
    const points = todayPoints(d)
    return { date: d, done, total, points }
  })
})

const refresh = () => {
  habits.value = habitRepo.all().map((h) => ({
    ...h,
    advice: analyzeHabit7Days(h).advice
  }))
}
onMounted(() => { refresh(); bus.on(EVENTS.HABIT_CHANGE, refresh) })
onShow(refresh)

const openForm = () => { form.value = { name: '', icon: '🌱', type: 'life', targetWeek: 7 }; showForm.value = true }

const submit = () => {
  if (!form.value.name.trim()) { uni.showToast({ title: '请输入名称', icon: 'none' }); return }
  habitRepo.add({
    name: form.value.name, icon: form.value.icon, type: form.value.type,
    targetWeek: form.value.targetWeek, records: {}, streak: 0, maxStreak: 0, points: 0
  })
  uni.showToast({ title: '习惯已创建', icon: 'success' })
  showForm.value = false
  refresh()
}

const toggle = (h: Habit) => {
  const isDone = !!h.records[today]
  const records = { ...h.records, [today]: !isDone }
  const streak = !isDone ? h.streak + 1 : Math.max(0, h.streak - 1)
  const points = h.points + (isDone ? 0 : habitCheckinPoints(h))
  habitRepo.update(h.id, { records, streak, maxStreak: Math.max(h.maxStreak, streak), points })
  if (!isDone) awardPoints('habit', `习惯打卡：${h.name}`, habitCheckinPoints(h), h.id)
  refresh()
}
</script>

<style lang="scss" scoped>
.page { min-height: 100vh; padding-bottom: 200rpx; }
.container { padding: 0 32rpx 32rpx; }

.hab-hero {
  background: linear-gradient(135deg, #9DBDB3, #6E9B8F); border-radius: 28rpx;
  padding: 32rpx; margin-bottom: 24rpx; color: #FFF;
  &__row { display: flex; justify-content: space-around; }
  &__item { display: flex; flex-direction: column; align-items: center; }
  &__num { font-size: 48rpx; font-weight: 700; }
  &__lbl { font-size: 22rpx; opacity: 0.9; margin-top: 4rpx; }
  &__tip { font-size: 24rpx; text-align: center; margin-top: 24rpx; opacity: 0.95; }
}

.add-btn {
  padding: 24rpx; text-align: center; background: #FFF; border-radius: 20rpx;
  color: #6E9B8F; font-size: 28rpx; margin-bottom: 24rpx; border: 2rpx dashed #C8DCD6;
}

.hab-item {
  background: #FFF; border-radius: 24rpx; padding: 24rpx; margin-bottom: 20rpx;
  box-shadow: 0 8rpx 32rpx rgba(110, 155, 143, 0.08);
  &__head { display: flex; align-items: center; }
  &__icon { width: 80rpx; height: 80rpx; border-radius: 24rpx; background: #F4F8F8; display: flex; align-items: center; justify-content: center; font-size: 40rpx; }
  &__main { flex: 1; margin-left: 20rpx; }
  &__name { font-size: 30rpx; font-weight: 500; color: #3C4A47; }
  &__meta { display: flex; gap: 16rpx; margin-top: 8rpx; }
  &__streak, &__points { font-size: 22rpx; color: #7A8B87; }
  &__check {
    width: 72rpx; height: 72rpx; border-radius: 50%; border: 3rpx solid #C8DCD6;
    display: flex; align-items: center; justify-content: center; font-size: 32rpx; color: #B0BFBB;
    &.is-done { background: linear-gradient(135deg, #9DBDB3, #6E9B8F); border-color: transparent; color: #FFF; }
  }
}

.hab-track {
  display: flex; justify-content: space-between; padding: 20rpx 0 8rpx; margin-top: 16rpx; border-top: 1rpx solid #F0F4F4;
  &__day { display: flex; flex-direction: column; align-items: center; gap: 8rpx; }
  &__dot { width: 24rpx; height: 24rpx; border-radius: 50%; background: #F0F4F4; &.is-done { background: #7FB069; } }
  &__lbl { font-size: 18rpx; color: #B0BFBB; }
}

.hab-advice {
  display: flex; gap: 12rpx; margin-top: 16rpx; padding: 16rpx; background: #F4F8F8; border-radius: 16rpx;
  &__icon { font-size: 24rpx; }
  &__text { font-size: 22rpx; color: #7A8B87; line-height: 1.6; flex: 1; }
}

.growth { display: flex; align-items: center; padding: 12rpx 0; gap: 16rpx;
  &__date { width: 80rpx; font-size: 22rpx; color: #7A8B87; }
  &__bar { flex: 1; height: 16rpx; background: #F4F8F8; border-radius: 8rpx; }
  &__fill { height: 100%; background: linear-gradient(90deg, #9DBDB3, #6E9B8F); border-radius: 8rpx; }
  &__txt { font-size: 22rpx; color: #3C4A47; width: 140rpx; text-align: right; }
}

.link-item { font-size: 24rpx; color: #7A8B87; padding: 8rpx 0; }

.mask { position: fixed; inset: 0; background: rgba(60, 74, 71, 0.4); z-index: 100; }
.form {
  position: fixed; left: 0; right: 0; bottom: 0; background: #FFF;
  border-radius: 40rpx 40rpx 0 0; padding: 40rpx 32rpx; padding-bottom: calc(env(safe-area-inset-bottom) + 40rpx); z-index: 101;
  max-height: 80vh; overflow-y: auto;
  &__title { font-size: 34rpx; font-weight: 600; color: #3C4A47; text-align: center; margin-bottom: 32rpx; }
  &__input { width: 100%; height: 88rpx; background: #F4F8F8; border-radius: 20rpx; padding: 0 24rpx; font-size: 28rpx; box-sizing: border-box; }
  &__label { font-size: 24rpx; color: #7A8B87; margin: 24rpx 0 12rpx; display: block; }
  &__icons { display: flex; flex-wrap: wrap; gap: 12rpx; }
  &__icon { width: 72rpx; height: 72rpx; border-radius: 16rpx; background: #F4F8F8; display: flex; align-items: center; justify-content: center; font-size: 36rpx; &.is-on { background: #E8F0ED; transform: scale(1.05); } }
  &__chips { display: flex; flex-wrap: wrap; gap: 12rpx; }
  &__actions { display: flex; gap: 16rpx; margin-top: 32rpx; }
  &__btn { flex: 1; padding: 24rpx; text-align: center; border-radius: 20rpx; font-size: 28rpx; background: linear-gradient(135deg, #9DBDB3, #6E9B8F); color: #FFF; &--ghost { background: #F4F8F8; color: #7A8B87; } }
}
.chip { padding: 10rpx 24rpx; background: #F4F8F8; border-radius: 24rpx; font-size: 24rpx; color: #7A8B87; &.is-on { background: #6E9B8F; color: #FFF; } }
</style>
