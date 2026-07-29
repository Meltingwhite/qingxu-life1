<template>
  <view class="page">
    <qx-nav-bar title="运动健身" />
    <view class="container">
      <!-- 今日运动概览 -->
      <view class="sp-hero">
        <view class="sp-hero__row">
          <view class="sp-hero__item">
            <text class="sp-hero__num">{{ todayStat.totalCalories }}</text>
            <text class="sp-hero__lbl">消耗 kcal</text>
          </view>
          <view class="sp-hero__item">
            <text class="sp-hero__num">{{ todayStat.totalDuration }}</text>
            <text class="sp-hero__lbl">运动 分钟</text>
          </view>
          <view class="sp-hero__item">
            <text class="sp-hero__num">{{ sportDays }}</text>
            <text class="sp-hero__lbl">本月天数</text>
          </view>
        </view>
      </view>

      <!-- 热量缺口联动 -->
      <qx-card title="饮食-运动热量缺口" icon="🔥" tap @tap="goDiet">
        <view class="gap-row">
          <view class="gap-col">
            <text class="gap-val">{{ gap.intake }}</text>
            <text class="gap-lbl">饮食摄入</text>
          </view>
          <text class="gap-op">−</text>
          <view class="gap-col">
            <text class="gap-val">{{ gap.burn }}</text>
            <text class="gap-lbl">运动消耗</text>
          </view>
          <text class="gap-op">=</text>
          <view class="gap-col">
            <text class="gap-val" :class="gap.status">{{ gap.gap > 0 ? '+' : '' }}{{ gap.gap }}</text>
            <text class="gap-lbl">缺口</text>
          </view>
        </view>
        <view class="gap-advice">{{ gap.advice }}</view>
      </qx-card>

      <!-- 快速记录 -->
      <qx-card title="记录运动" icon="✏️">
        <view class="sp-types">
          <view class="sp-type" v-for="t in types" :key="t.k" :class="{ 'is-on': form.type === t.k }" @tap="form.type = t.k">
            <text class="sp-type__icon">{{ t.icon }}</text>
            <text class="sp-type__lbl">{{ t.label }}</text>
          </view>
        </view>
        <view class="sp-form">
          <view class="sp-form__field">
            <text class="sp-form__label">时长（分钟）</text>
            <input class="sp-form__input" type="number" v-model="form.durationStr" placeholder="30" />
          </view>
          <view class="sp-form__field">
            <text class="sp-form__label">强度（1-5）</text>
            <view class="sp-form__stars">
              <text v-for="i in 5" :key="i" class="star" :class="{ 'is-on': i <= form.intensity }" @tap="form.intensity = i">★</text>
            </view>
          </view>
        </view>
        <view class="sp-form__field">
          <text class="sp-form__label">距离/步数（可选）</text>
          <input class="sp-form__input" type="digit" v-model="form.distanceStr" placeholder="如：2000 米 或 3000 步" />
        </view>
        <view class="sp-submit" @tap="save">记录运动</view>
        <view class="sp-auto">
          <text class="sp-auto__btn" @tap="autoSteps">📡 自动获取今日步数</text>
        </view>
      </qx-card>

      <!-- AI 运动计划 -->
      <qx-card title="AI 个性化运动计划" icon="🤖">
        <view class="plan-tip">根据你的作息、饮食摄入、空闲时段智能生成</view>
        <view class="plan-item" v-for="p in aiPlans" :key="p.id">
          <view class="plan-item__icon">{{ SPORT_TYPE_MAP[p.type].icon }}</view>
          <view class="plan-item__main">
            <view class="plan-item__title">{{ SPORT_TYPE_MAP[p.type].label }} · {{ p.duration }}分钟</view>
            <view class="plan-item__time">建议时段 {{ p.suggestTime }}</view>
            <view class="plan-item__reason">{{ p.reason }}</view>
          </view>
        </view>
        <view class="plan-gen" @tap="genPlan">重新生成计划</view>
      </qx-card>

      <!-- 疲劳度预警 -->
      <qx-card title="运动疲劳度预警" icon="⚠️" v-if="fatigueWarn">
        <view class="fatigue">
          <text class="fatigue__icon">🦵</text>
          <view class="fatigue__text">{{ fatigueWarn }}</view>
        </view>
      </qx-card>

      <!-- 近期记录 -->
      <qx-card title="近期运动记录" icon="📋">
        <view class="rec" v-for="r in recentRecords" :key="r.id">
          <view class="rec__icon" :style="{ background: SPORT_TYPE_MAP[r.type].color + '22' }">{{ SPORT_TYPE_MAP[r.type].icon }}</view>
          <view class="rec__main">
            <view class="rec__title">{{ SPORT_TYPE_MAP[r.type].label }} · {{ r.duration }}分钟</view>
            <view class="rec__meta">{{ r.date }} · {{ r.calories }} kcal · 强度 {{ r.intensity }}<text v-if="r.source === 'commute'"> · 通勤</text></view>
          </view>
        </view>
        <qx-empty v-if="recentRecords.length === 0" icon="🏃" text="暂无运动记录" subText="从一次轻运动开始，慢慢来" />
      </qx-card>

      <!-- 周趋势 -->
      <qx-card title="近 7 天运动趋势" icon="📈">
        <view class="chart">
          <view class="chart__bar" v-for="d in trend7" :key="d.date">
            <view class="chart__fill" :style="{ height: (d.calories / 300 * 100) + '%' }"></view>
            <text class="chart__lbl">{{ d.date.slice(8) }}</text>
          </view>
        </view>
      </qx-card>

      <!-- 联动说明 -->
      <qx-card title="数据联动" icon="🔗">
        <view class="link-item">· 运动消耗实时联动「饮食」热量缺口计算</view>
        <view class="link-item">· 运动数据纳入「月度复盘」运动维度评级</view>
        <view class="link-item">· 根据饮食摄入动态适配运动强度建议</view>
        <view class="link-item">· 通勤轻运动自动计入运动模块</view>
      </qx-card>
    </view>
    <qx-ai-fab />
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { sportRepo, sportPlanRepo } from '@/store/repositories'
import { sportDailyStat, calorieGap, calcSportCalories, sportWeeklyStat } from '@/algorithms/calorie'
import { sportPoints, awardPoints } from '@/algorithms/habit'
import { bus, EVENTS } from '@/utils/bus'
import { formatDate, recentDays, genId, isWorkday } from '@/utils/date'
import { SPORT_TYPE_MAP } from '@/constants'
import type { SportType, SportRecord } from '@/types'

const today = formatDate()
const records = ref<SportRecord[]>([])

const form = ref({
  type: 'walk' as SportType,
  durationStr: '',
  intensity: 3,
  distanceStr: ''
})

const types = Object.entries(SPORT_TYPE_MAP).map(([k, v]) => ({ k: k as SportType, label: v.label, icon: v.icon }))

const todayStat = computed(() => sportDailyStat(today))
const gap = computed(() => calorieGap(today))

const recentRecords = computed(() => [...records.value].sort((a, b) => b.createdAt - a.createdAt).slice(0, 10))

const sportDays = computed(() => {
  const month = today.slice(0, 7)
  return new Set(records.value.filter((r) => r.date.startsWith(month)).map((r) => r.date)).size
})

const trend7 = computed(() => sportWeeklyStat(today).map((d) => ({ date: d.date, calories: d.totalCalories })))

const aiPlans = ref<any[]>([])

const fatigueWarn = computed(() => {
  const last3 = recentDays(3).map((d) => records.value.filter((r) => r.date === d))
  const totalIntensity = last3.flat().reduce((s, r) => s + r.intensity * r.duration, 0)
  if (totalIntensity > 300) return '近 3 天运动强度偏高，建议今天以拉伸或休息为主，避免过度训练损伤。'
  if (last3[2].length > 0 && last3[1].length > 0 && last3[0].length > 0) {
    return '连续 3 天有运动记录，注意补充水分与蛋白质，给身体恢复时间。'
  }
  return ''
})

const refresh = () => {
  records.value = sportRepo.all()
  aiPlans.value = sportPlanRepo.find((p) => p.date >= today).slice(0, 3)
}
onMounted(() => { refresh(); bus.on(EVENTS.SPORT_CHANGE, refresh) })
onShow(refresh)

const save = () => {
  const duration = parseInt(form.value.durationStr)
  if (!duration || duration <= 0) { uni.showToast({ title: '请输入时长', icon: 'none' }); return }
  const weight = 60
  const calories = calcSportCalories(form.value.type, duration, weight, form.value.intensity)
  const distance = form.value.distanceStr ? parseFloat(form.value.distanceStr) : undefined
  const rec = sportRepo.add({
    date: today, type: form.value.type, duration, distance,
    steps: form.value.type === 'walk' && distance ? Math.round(distance) : undefined,
    calories, intensity: form.value.intensity, source: 'manual'
  })
  awardPoints('sport', `运动：${SPORT_TYPE_MAP[form.value.type].label} ${duration}分钟`, sportPoints(calories), rec.id)
  uni.showToast({ title: `已记录 +${calories}kcal`, icon: 'success' })
  form.value.durationStr = ''
  form.value.distanceStr = ''
  refresh()
}

const autoSteps = () => {
  // 模拟获取步数（实际可对接微信运动）
  const steps = Math.floor(Math.random() * 5000) + 2000
  const calories = Math.round(steps * 0.04)
  const rec = sportRepo.add({
    date: today, type: 'walk', duration: Math.round(steps / 100), steps, distance: steps,
    calories, intensity: 2, source: 'auto'
  })
  awardPoints('sport', `自动步数 ${steps} 步`, sportPoints(calories), rec.id)
  uni.showToast({ title: `已同步 ${steps} 步`, icon: 'success' })
  refresh()
}

const genPlan = () => {
  sportPlanRepo.replaceAll([])
  const plans = [
    { type: 'walk', duration: 30, suggestTime: '12:30', reason: '午饭后散步 30 分钟，有助于消化与下午精力' },
    { type: 'stretch', duration: 15, suggestTime: '21:00', reason: '睡前拉伸放松，缓解久坐紧张，助眠' },
    { type: 'home', duration: 20, suggestTime: '19:00', reason: '下班后居家轻训练，避免高强度内卷' }
  ]
  plans.forEach((p) => {
    sportPlanRepo.add({ date: today, ...p, done: false })
  })
  refresh()
  uni.showToast({ title: '计划已生成', icon: 'success' })
}

const goDiet = () => uni.navigateTo({ url: '/pages/diet/diet' })
</script>

<style lang="scss" scoped>
.page { min-height: 100vh; padding-bottom: 200rpx; }
.container { padding: 0 32rpx 32rpx; }

.sp-hero {
  background: linear-gradient(135deg, #9DBDB3, #6E9B8F); border-radius: 28rpx; padding: 32rpx; margin-bottom: 24rpx; color: #FFF;
  &__row { display: flex; justify-content: space-around; }
  &__item { display: flex; flex-direction: column; align-items: center; }
  &__num { font-size: 48rpx; font-weight: 700; }
  &__lbl { font-size: 22rpx; opacity: 0.9; margin-top: 4rpx; }
}

.gap-row { display: flex; align-items: center; justify-content: space-around; padding: 16rpx 0; }
.gap-col { display: flex; flex-direction: column; align-items: center; }
.gap-val { font-size: 36rpx; font-weight: 600; color: #3C4A47; }
.gap-lbl { font-size: 22rpx; color: #7A8B87; margin-top: 4rpx; }
.gap-op { font-size: 28rpx; color: #B0BFBB; }
.gap-advice { font-size: 24rpx; color: #7A8B87; margin-top: 16rpx; line-height: 1.6; }
.deficit { color: #7FB069 !important; }
.surplus { color: #D98C7F !important; }

.sp-types { display: flex; flex-wrap: wrap; gap: 16rpx; margin-bottom: 20rpx; }
.sp-type {
  width: calc(33.33% - 12rpx); display: flex; flex-direction: column; align-items: center; padding: 20rpx 0;
  background: #F4F8F8; border-radius: 16rpx;
  &.is-on { background: #E8F0ED; }
  &__icon { font-size: 40rpx; }
  &__lbl { font-size: 22rpx; color: #7A8B87; margin-top: 4rpx; }
}
.sp-form { display: flex; gap: 24rpx; margin-bottom: 16rpx;
  &__field { flex: 1; }
  &__label { font-size: 24rpx; color: #7A8B87; margin-bottom: 12rpx; display: block; }
  &__input { width: 100%; height: 72rpx; background: #F4F8F8; border-radius: 16rpx; padding: 0 24rpx; font-size: 28rpx; box-sizing: border-box; }
  &__stars { display: flex; gap: 8rpx; padding-top: 12rpx; }
}
.star { font-size: 40rpx; color: #E0E5E3; &.is-on { color: #E6A87D; } }
.sp-submit { padding: 24rpx; text-align: center; background: linear-gradient(135deg, #9DBDB3, #6E9B8F); color: #FFF; border-radius: 20rpx; font-size: 28rpx; }
.sp-auto { text-align: center; margin-top: 16rpx;
  &__btn { font-size: 24rpx; color: #6E9B8F; background: #E8F0ED; padding: 12rpx 24rpx; border-radius: 24rpx; display: inline-block; }
}

.plan-tip { font-size: 24rpx; color: #7A8B87; margin-bottom: 16rpx; }
.plan-item { display: flex; padding: 16rpx 0; border-bottom: 1rpx solid #F0F4F4; &:last-child { border-bottom: none; }
  &__icon { width: 64rpx; height: 64rpx; border-radius: 16rpx; background: #E8F0ED; display: flex; align-items: center; justify-content: center; font-size: 32rpx; }
  &__main { flex: 1; margin-left: 16rpx; }
  &__title { font-size: 28rpx; color: #3C4A47; font-weight: 500; }
  &__time { font-size: 22rpx; color: #6E9B8F; margin-top: 4rpx; }
  &__reason { font-size: 22rpx; color: #7A8B87; margin-top: 4rpx; line-height: 1.5; }
}
.plan-gen { margin-top: 16rpx; text-align: center; font-size: 24rpx; color: #6E9B8F; padding: 16rpx; background: #E8F0ED; border-radius: 20rpx; }

.fatigue { display: flex; gap: 16rpx; align-items: center;
  &__icon { font-size: 36rpx; }
  &__text { font-size: 24rpx; color: #E6A87D; line-height: 1.6; flex: 1; }
}

.rec { display: flex; align-items: center; padding: 16rpx 0; border-bottom: 1rpx solid #F0F4F4; &:last-child { border-bottom: none; }
  &__icon { width: 64rpx; height: 64rpx; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 28rpx; }
  &__main { flex: 1; margin-left: 16rpx; }
  &__title { font-size: 28rpx; color: #3C4A47; }
  &__meta { font-size: 22rpx; color: #7A8B87; margin-top: 4rpx; }
}

.chart { display: flex; align-items: flex-end; height: 220rpx; gap: 8rpx; padding: 16rpx 0;
  &__bar { flex: 1; display: flex; flex-direction: column; align-items: center; height: 100%; justify-content: flex-end; }
  &__fill { width: 60%; background: #9DBDB3; border-radius: 8rpx 8rpx 0 0; min-height: 8rpx; }
  &__lbl { font-size: 18rpx; color: #B0BFBB; margin-top: 8rpx; }
}

.link-item { font-size: 24rpx; color: #7A8B87; padding: 8rpx 0; }
</style>
