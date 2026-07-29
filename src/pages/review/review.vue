<template>
  <view class="page">
    <qx-nav-bar title="月度复盘" />
    <view class="container">
      <!-- 月份切换 -->
      <view class="rv-month">
        <view class="rv-month__prev" @tap="prevMonth">‹</view>
        <view class="rv-month__txt">{{ displayMonth }}</view>
        <view class="rv-month__next" @tap="nextMonth">›</view>
      </view>

      <!-- 综合评级 -->
      <view class="rv-grade">
        <view class="rv-grade__ring" :class="'rv-grade__ring--' + review.grade">
          <text class="rv-grade__letter">{{ review.grade }}</text>
        </view>
        <view class="rv-grade__info">
          <view class="rv-grade__title">{{ gradeText.title }}</view>
          <view class="rv-grade__desc">{{ gradeText.desc }}</view>
          <view class="rv-grade__score">综合得分 {{ review.score }} / 100</view>
        </view>
      </view>

      <!-- 八大维度雷达 -->
      <qx-card title="八大维度评分" icon="📊">
        <view class="dim-list">
          <view class="dim" v-for="d in dimensions" :key="d.k">
            <view class="dim__head">
              <text class="dim__icon">{{ d.icon }}</text>
              <text class="dim__lbl">{{ d.label }}</text>
              <text class="dim__score">{{ d.score }}</text>
            </view>
            <view class="dim__bar">
              <view class="dim__fill" :style="{ width: d.score + '%', background: d.color }"></view>
            </view>
          </view>
        </view>
      </qx-card>

      <!-- 亮点 -->
      <qx-card title="本月亮点" icon="✨" v-if="review.highlights.length > 0">
        <view class="hl hl--good" v-for="(h, i) in review.highlights" :key="i">✓ {{ h }}</view>
      </qx-card>

      <!-- 待改进 -->
      <qx-card title="待改进项" icon="🔍" v-if="review.problems.length > 0">
        <view class="hl hl--bad" v-for="(p, i) in review.problems" :key="i">· {{ p }}</view>
      </qx-card>

      <!-- AI 归因分析 -->
      <qx-card title="AI 智能归因" icon="🤖">
        <view class="cause" v-for="(c, i) in causes" :key="i">{{ c }}</view>
      </qx-card>

      <!-- 优化建议 -->
      <qx-card title="优化建议" icon="💡">
        <view class="sug" v-for="(s, i) in review.suggestions" :key="i">{{ i + 1 }}. {{ s }}</view>
      </qx-card>

      <!-- 下月方案 -->
      <qx-card title="下月优化方案" icon="🎯">
        <view class="plan" v-for="(p, i) in review.nextPlan" :key="i">
          <text class="plan__num">{{ i + 1 }}</text>
          <text class="plan__txt">{{ p }}</text>
        </view>
      </qx-card>

      <!-- 数据汇总概览 -->
      <qx-card title="本月数据汇总" icon="📈">
        <view class="sum">
          <view class="sum__item"><text class="sum__num">{{ summary.sleepAvg }}</text><text class="sum__lbl">平均睡眠</text></view>
          <view class="sum__item"><text class="sum__num">{{ summary.todoRate }}</text><text class="sum__lbl">待办完成率</text></view>
          <view class="sum__item"><text class="sum__num">{{ summary.expense }}</text><text class="sum__lbl">总支出</text></view>
          <view class="sum__item"><text class="sum__num">{{ summary.habitRate }}</text><text class="sum__lbl">习惯完成率</text></view>
        </view>
      </qx-card>

      <view class="rv-action" @tap="regenerate">🔄 重新生成本月复盘</view>
      <view class="rv-tip">复盘数据来自八大场景全量数据，每次进入自动更新</view>
    </view>
    <qx-ai-fab />
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { reviewRepo, sleepRepo, todoRepo, accountRepo, habitRepo } from '@/store/repositories'
import { generateMonthlyReview, lifeGradeText } from '@/algorithms/review'
import { formatDate, recentDays, formatDuration } from '@/utils/date'
import type { MonthlyReview } from '@/types'

const today = formatDate()
const displayMonth = ref(today.slice(0, 7))
const review = ref<MonthlyReview>(generateMonthlyReview(displayMonth.value))

const dimMeta: Record<string, { label: string; icon: string; color: string }> = {
  sleep: { label: '作息', icon: '🌙', color: '#8DA9C4' },
  schedule: { label: '日程', icon: '📋', color: '#6E9B8F' },
  todo: { label: '待办', icon: '📌', color: '#A89BC4' },
  account: { label: '消费', icon: '💰', color: '#E6A87D' },
  emotion: { label: '情绪', icon: '💫', color: '#D98C7F' },
  habit: { label: '习惯', icon: '🌱', color: '#7FB069' },
  diet: { label: '饮食', icon: '🍱', color: '#E6C87D' },
  sport: { label: '运动', icon: '🏃', color: '#9DBDB3' },
  commute: { label: '通勤', icon: '🚌', color: '#B0BFBB' }
}

const dimensions = computed(() => {
  return Object.entries(review.value.dimensions).map(([k, score]) => ({
    k, score, ...dimMeta[k]
  })).sort((a, b) => b.score - a.score)
})

const gradeText = computed(() => lifeGradeText(review.value.grade))

const causes = computed(() => {
  const list: string[] = []
  const dims = review.value.dimensions
  if (dims.sleep < 60) list.push('作息得分偏低，主因是熬夜次数较多，影响次日精力与情绪稳定性。')
  if (dims.sport < 60) list.push('运动不足导致热量缺口难以达成，间接影响饮食维度。')
  if (dims.account < 60) list.push('消费维度失分主要来自娱乐类大额支出，存在冲动消费。')
  if (dims.emotion < 60) list.push('情绪低落与作息不规律、运动不足存在相关性。')
  if (list.length === 0) list.push('各维度表现均衡，无明显短板，整体处于健康状态。')
  return list
})

const summary = computed(() => {
  const monthRecords = (r: any[]) => r.filter((x: any) => x.date && x.date.startsWith(displayMonth.value))
  const sleeps = monthRecords(sleepRepo.all())
  const sleepAvg = sleeps.length ? formatDuration(Math.round(sleeps.reduce((s: number, x: any) => s + x.duration, 0) / sleeps.length)) : '--'
  const todos = monthRecords(todoRepo.all())
  const todoRate = todos.length ? Math.round(todos.filter((t: any) => t.status === 'done').length / todos.length * 100) + '%' : '--'
  const expense = monthRecords(accountRepo.all()).filter((a: any) => a.type === 'expense').reduce((s: number, a: any) => s + a.amount, 0)
  const habits = habitRepo.all()
  const habitDays = recentDays(30).filter((d) => d.startsWith(displayMonth.value))
  let done = 0, total = 0
  habits.forEach((h) => habitDays.forEach((d) => { total++; if (h.records[d]) done++ }))
  return {
    sleepAvg,
    todoRate,
    expense: '¥' + expense.toFixed(0),
    habitRate: total ? Math.round(done / total * 100) + '%' : '--'
  }
})

const refresh = () => { review.value = generateMonthlyReview(displayMonth.value) }
onMounted(refresh)
onShow(refresh)

const prevMonth = () => {
  const [y, m] = displayMonth.value.split('-').map(Number)
  const d = new Date(y, m - 2, 1)
  displayMonth.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  refresh()
}
const nextMonth = () => {
  const [y, m] = displayMonth.value.split('-').map(Number)
  const d = new Date(y, m, 1)
  const next = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  if (next > today.slice(0, 7)) return
  displayMonth.value = next
  refresh()
}
const regenerate = () => {
  // 清空当月旧复盘再重新生成
  reviewRepo.find((r) => r.month === displayMonth.value).forEach((r) => reviewRepo.remove(r.id))
  refresh()
  uni.showToast({ title: '已重新生成', icon: 'success' })
}
</script>

<style lang="scss" scoped>
.page { min-height: 100vh; padding-bottom: 200rpx; }
.container { padding: 0 32rpx 32rpx; }

.rv-month { display: flex; align-items: center; justify-content: center; gap: 32rpx; padding: 16rpx 0;
  &__prev, &__next { font-size: 48rpx; color: #6E9B8F; padding: 12rpx 20rpx; }
  &__txt { font-size: 32rpx; font-weight: 600; color: #3C4A47; }
}

.rv-grade {
  display: flex; align-items: center; gap: 32rpx; background: linear-gradient(135deg, #E8F0ED, #F4F8F8);
  border-radius: 28rpx; padding: 32rpx; margin-bottom: 24rpx;
  &__ring {
    width: 140rpx; height: 140rpx; border-radius: 50%; display: flex; align-items: center; justify-content: center;
    background: #9DBDB3;
    &--S { background: linear-gradient(135deg, #7FB069, #6E9B8F); }
    &--A { background: linear-gradient(135deg, #9DBDB3, #6E9B8F); }
    &--B { background: linear-gradient(135deg, #8DA9C4, #9DBDB3); }
    &--C { background: linear-gradient(135deg, #E6A87D, #D98C7F); }
    &--D { background: linear-gradient(135deg, #D98C7F, #C77B6E); }
  }
  &__letter { font-size: 64rpx; font-weight: 700; color: #FFF; }
  &__info { flex: 1; }
  &__title { font-size: 32rpx; font-weight: 600; color: #3C4A47; }
  &__desc { font-size: 24rpx; color: #7A8B87; margin-top: 8rpx; line-height: 1.5; }
  &__score { font-size: 26rpx; color: #6E9B8F; margin-top: 12rpx; font-weight: 500; }
}

.dim-list { display: flex; flex-direction: column; gap: 16rpx; }
.dim { &__head { display: flex; align-items: center; gap: 12rpx; margin-bottom: 8rpx; }
  &__icon { font-size: 24rpx; }
  &__lbl { flex: 1; font-size: 26rpx; color: #3C4A47; }
  &__score { font-size: 28rpx; font-weight: 600; color: #3C4A47; }
  &__bar { height: 12rpx; background: #F0F4F4; border-radius: 6rpx; }
  &__fill { height: 100%; border-radius: 6rpx; transition: width 0.3s; }
}

.hl { font-size: 26rpx; padding: 8rpx 0; line-height: 1.6;
  &--good { color: #7FB069; }
  &--bad { color: #D98C7F; }
}

.cause { font-size: 26rpx; color: #3C4A47; padding: 8rpx 0; line-height: 1.7; }
.sug { font-size: 26rpx; color: #3C4A47; padding: 10rpx 0; line-height: 1.7; }

.plan { display: flex; gap: 16rpx; padding: 12rpx 0;
  &__num { width: 40rpx; height: 40rpx; border-radius: 50%; background: #6E9B8F; color: #FFF; display: flex; align-items: center; justify-content: center; font-size: 22rpx; flex-shrink: 0; }
  &__txt { flex: 1; font-size: 26rpx; color: #3C4A47; line-height: 1.6; }
}

.sum { display: flex; flex-wrap: wrap; gap: 24rpx;
  &__item { width: calc(50% - 12rpx); display: flex; flex-direction: column; align-items: center; padding: 16rpx; background: #F4F8F8; border-radius: 16rpx; }
  &__num { font-size: 36rpx; font-weight: 600; color: #3C4A47; }
  &__lbl { font-size: 22rpx; color: #7A8B87; margin-top: 4rpx; }
}

.rv-action { text-align: center; padding: 24rpx; background: #FFF; border-radius: 20rpx; font-size: 28rpx; color: #6E9B8F; margin: 24rpx 0 12rpx; }
.rv-tip { text-align: center; font-size: 22rpx; color: #B0BFBB; }
</style>
