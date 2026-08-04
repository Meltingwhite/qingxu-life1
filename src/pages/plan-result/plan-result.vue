<template>
  <view class="page">
    <qx-nav-bar title="专属生活规划方案" :show-back="false" />

    <view class="container">
      <!-- 方案头部 -->
      <view class="pr-hero" v-if="plan">
        <view class="pr-hero__icon">🌿</view>
        <view class="pr-hero__title">{{ plan.nickname }} 的专属方案</view>
        <view class="pr-hero__sub">BMI {{ plan.bmi }} · {{ plan.bmiLabel }}</view>
        <view class="pr-hero__date">生成于 {{ genDate }}</view>
      </view>

      <!-- 加载中 -->
      <view class="pr-loading" v-if="!plan">
        <view class="pr-loading__icon">⏳</view>
        <text class="pr-loading__txt">正在生成你的专属方案...</text>
      </view>

      <!-- 五大板块 -->
      <template v-if="plan">
        <qx-card v-for="(s, i) in plan.sections" :key="i" :title="s.title" :icon="s.icon">
          <view class="pr-section__content">
            <text v-for="(line, j) in s.content.split('\n')" :key="j" class="pr-line" :class="{ 'pr-line--empty': !line }">{{ line || ' ' }}</text>
          </view>
        </qx-card>

        <!-- 7 天行动计划 -->
        <qx-card title="阶段性行动计划" icon="📅">
          <view class="pr-days">
            <view class="pr-day" v-for="d in plan.actionPlan" :key="d.day">
              <view class="pr-day__head">
                <view class="pr-day__num">Day {{ d.day }}</view>
                <view class="pr-day__title">{{ d.title }}</view>
              </view>
              <view class="pr-day__tasks">
                <view class="pr-task" v-for="(t, ti) in d.tasks" :key="ti">
                  <text class="pr-task__dot">·</text>
                  <text class="pr-task__txt">{{ t }}</text>
                </view>
              </view>
            </view>
          </view>
        </qx-card>

        <!-- 结尾提示 -->
        <view class="pr-closing">
          <text class="pr-closing__txt">{{ plan.closingNote }}</text>
        </view>

        <!-- 操作按钮 -->
        <view class="pr-actions">
          <view class="pr-btn pr-btn--primary" @tap="goHome">开始青序之旅</view>
        </view>
      </template>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { planStore } from '@/store/repositories'
import type { LifePlan } from '@/types'

const plan = ref<LifePlan | null>(planStore.get())

const genDate = computed(() => {
  if (!plan.value) return ''
  const d = new Date(plan.value.generatedAt)
  return `${d.getMonth() + 1}月${d.getDate()}日 ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`
})

onShow(() => {
  plan.value = planStore.get()
})

const goHome = () => {
  uni.switchTab({ url: '/pages/home/home' })
}
</script>

<style lang="scss" scoped>
.page { min-height: 100vh; padding-bottom: 120rpx; }
.container { padding: 0 32rpx 32rpx; }

.pr-hero {
  text-align: center; padding: 24rpx 0 40rpx;
  &__icon { font-size: 72rpx; }
  &__title { font-size: 36rpx; font-weight: 700; color: #3C4A47; margin-top: 16rpx; }
  &__sub { font-size: 26rpx; color: #6E9B8F; margin-top: 8rpx; }
  &__date { font-size: 22rpx; color: #B0BFBB; margin-top: 8rpx; }
}

.pr-loading {
  text-align: center; padding: 120rpx 0;
  &__icon { font-size: 64rpx; animation: prSpin 1.5s ease infinite; }
  &__txt { display: block; font-size: 28rpx; color: #7A8B87; margin-top: 24rpx; }
}
@keyframes prSpin { 0% { opacity: 0.5; } 50% { opacity: 1; } 100% { opacity: 0.5; } }

.pr-section__content { padding: 4rpx 0; }
.pr-line {
  display: block; font-size: 26rpx; color: #3C4A47; line-height: 1.8;
  &--empty { height: 12rpx; }
}

.pr-days { display: flex; flex-direction: column; gap: 24rpx; }
.pr-day {
  background: #F4F8F8; border-radius: 20rpx; padding: 24rpx;
  &__head { display: flex; align-items: center; gap: 16rpx; margin-bottom: 16rpx; }
  &__num {
    font-size: 22rpx; font-weight: 600; color: #FFF; background: #6E9B8F;
    padding: 4rpx 16rpx; border-radius: 12rpx;
  }
  &__title { font-size: 28rpx; font-weight: 600; color: #3C4A47; }
  &__tasks { display: flex; flex-direction: column; gap: 12rpx; }
}
.pr-task {
  display: flex; align-items: flex-start; gap: 12rpx;
  &__dot { color: #6E9B8F; font-size: 28rpx; line-height: 1.6; }
  &__txt { flex: 1; font-size: 24rpx; color: #3C4A47; line-height: 1.6; }
}

.pr-closing {
  margin-top: 16rpx; padding: 32rpx; background: linear-gradient(135deg, #E8F0ED, #F4F8F8);
  border-radius: 24rpx; text-align: center;
  &__txt { font-size: 26rpx; color: #6E9B8F; line-height: 1.8; white-space: pre-line; }
}

.pr-actions { margin-top: 32rpx; }
.pr-btn {
  height: 96rpx; border-radius: 24rpx; display: flex; align-items: center; justify-content: center;
  font-size: 32rpx; font-weight: 600; transition: all 0.2s;
  &--primary { background: linear-gradient(135deg, #9DBDB3, #6E9B8F); color: #FFF; }
  &:active { transform: scale(0.98); }
}
</style>
