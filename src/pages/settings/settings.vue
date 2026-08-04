<template>
  <view class="page">
    <qx-nav-bar title="个人设置" />
    <view class="container">
      <!-- 用户卡片 -->
      <view class="profile-card">
        <view class="profile-card__avatar" @tap="editNickname">{{ profile.nickname.slice(0, 1) }}</view>
        <view class="profile-card__info">
          <view class="profile-card__name" @tap="editNickname">{{ profile.nickname }} ›</view>
          <view class="profile-card__sub">青序之旅 · 第 {{ daysSince }} 天</view>
          <view class="profile-card__points">累计积分 {{ totalPoints }}</view>
        </view>
      </view>

      <!-- 专属方案入口 -->
      <qx-card title="专属生活规划方案" icon="🌿" tap @tap="goPlan">
        <template #extra>
          <text class="plan-extra">查看 ›</text>
        </template>
        <view class="plan-summary" v-if="hasPlan">
          <text class="plan-summary__txt">BMI {{ planBmi }} · {{ planDate }}</text>
        </view>
        <view class="plan-summary" v-else>
          <text class="plan-summary__txt">尚未生成，点击前往填写</text>
        </view>
      </qx-card>

      <!-- 今日积分目标 -->
      <qx-card title="每日积分目标" icon="🎯">
        <view class="goal-row">
          <view class="goal-progress">
            <view class="goal-fill" :style="{ width: Math.min(100, todayPoint / profile.dailyPointTarget * 100) + '%' }"></view>
          </view>
          <text class="goal-txt">{{ todayPoint }} / {{ profile.dailyPointTarget }}</text>
        </view>
        <view class="goal-chips">
          <text class="chip" v-for="n in [20,30,50,80]" :key="n" :class="{ 'is-on': profile.dailyPointTarget === n }" @tap="setTarget(n)">{{ n }} 分</text>
        </view>
      </qx-card>

      <!-- 提醒设置 -->
      <qx-card title="提醒设置" icon="🔔">
        <view class="set-row">
          <view class="set-row__lbl">
            <text class="set-row__title">熬夜预警</text>
            <text class="set-row__sub">入睡过晚时温柔提醒</text>
          </view>
          <switch :checked="profile.lateSleepWarn" color="#6E9B8F" @change="(e:any) => toggleSet('lateSleepWarn', e.detail.value)" />
        </view>
        <view class="set-row">
          <view class="set-row__lbl">
            <text class="set-row__title">通勤提醒</text>
            <text class="set-row__sub">出门时间智能提醒</text>
          </view>
          <switch :checked="profile.commuteRemind" color="#6E9B8F" @change="(e:any) => toggleSet('commuteRemind', e.detail.value)" />
        </view>
      </qx-card>

      <!-- 主题设置 -->
      <qx-card title="主题风格" icon="🎨">
        <view class="theme-row">
          <view class="theme-opt" :class="{ 'is-on': profile.theme === 'morandi' }" @tap="setTheme('morandi')">
            <view class="theme-opt__preview theme-opt__preview--morandi"></view>
            <text>莫兰迪浅青</text>
          </view>
          <view class="theme-opt" :class="{ 'is-on': profile.theme === 'warm' }" @tap="setTheme('warm')">
            <view class="theme-opt__preview theme-opt__preview--warm"></view>
            <text>暖米白</text>
          </view>
        </view>
      </qx-card>

      <!-- 数据管理 -->
      <qx-card title="数据管理" icon="💾">
        <view class="data-row" @tap="exportData"><text>导出本地数据</text><text class="data-row__arrow">›</text></view>
        <view class="data-row" @tap="importData"><text>导入数据</text><text class="data-row__arrow">›</text></view>
        <view class="data-row" @tap="reseedData"><text>重新注入示例数据</text><text class="data-row__arrow">›</text></view>
        <view class="data-row data-row--danger" @tap="clearAll"><text>清空全部数据</text><text class="data-row__arrow">›</text></view>
      </qx-card>

      <!-- 关于 -->
      <qx-card title="关于青序之旅" icon="🌿">
        <view class="about-row"><text>版本</text><text class="about-row__val">v1.0.0</text></view>
        <view class="about-row"><text>定位</text><text class="about-row__val">治愈系 AI 生活管理</text></view>
        <view class="about-row"><text>架构</text><text class="about-row__val">纯前端本地缓存</text></view>
        <view class="about-row"><text>双端</text><text class="about-row__val">微信小程序 / H5</text></view>
        <view class="about-slogan">慢慢来，比较快 🌿</view>
      </qx-card>

      <view class="footer">青序之旅 · 让生活回归从容</view>
    </view>
    <qx-ai-fab />
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { profileStore, planStore } from '@/store/repositories'
import { todayPoints, rangePoints } from '@/algorithms/habit'
import { storage } from '@/utils/storage'
import { STORAGE_KEYS } from '@/constants'
import { formatDate } from '@/utils/date'
import { seedAll } from '@/service/seed'

const profile = ref(profileStore.get())
const todayPoint = ref(0)
const totalPoints = ref(0)
const daysSince = ref(1)
const plan = ref(planStore.get())

const hasPlan = computed(() => !!plan.value)
const planBmi = computed(() => plan.value?.bmi || 0)
const planDate = computed(() => {
  if (!plan.value) return ''
  const d = new Date(plan.value.generatedAt)
  return `${d.getMonth() + 1}月${d.getDate()}日`
})

const goPlan = () => {
  if (hasPlan.value) {
    uni.navigateTo({ url: '/pages/plan-result/plan-result' })
  } else {
    uni.navigateTo({ url: '/pages/onboarding/onboarding' })
  }
}

const refresh = () => {
  profile.value = profileStore.get()
  plan.value = planStore.get()
  todayPoint.value = todayPoints()
  // 累计积分：取近 365 天
  totalPoints.value = rangePoints(formatDate(Date.now() - 365 * 86400000), formatDate())
  daysSince.value = Math.max(1, Math.floor((Date.now() - profile.value.createdAt) / 86400000) + 1)
}
onMounted(refresh)
onShow(refresh)

const editNickname = () => {
  uni.showModal({
    title: '修改昵称',
    editable: true,
    placeholderText: '输入新昵称',
    content: profile.value.nickname,
    success: (res) => {
      if (res.confirm && res.content) {
        profile.value = profileStore.update({ nickname: res.content.trim() })
        uni.showToast({ title: '已更新', icon: 'success' })
      }
    }
  })
}

const setTarget = (n: number) => { profile.value = profileStore.update({ dailyPointTarget: n }) }
const toggleSet = (k: 'lateSleepWarn' | 'commuteRemind', v: boolean) => { profile.value = profileStore.update({ [k]: v }) }
const setTheme = (t: 'morandi' | 'warm') => { profile.value = profileStore.update({ theme: t }); uni.showToast({ title: '主题已切换', icon: 'success' }) }

const exportData = () => {
  const keys = Object.values(STORAGE_KEYS)
  const data: Record<string, any> = {}
  keys.forEach((k) => { data[k] = storage.get(k, null) })
  const json = JSON.stringify(data)
  // #ifdef H5
  try {
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = `qingxu-life-${formatDate()}.json`; a.click()
    URL.revokeObjectURL(url)
    uni.showToast({ title: '已导出', icon: 'success' })
  } catch (e) { uni.showToast({ title: '导出失败', icon: 'none' }) }
  // #endif
  // #ifndef H5
  uni.setClipboardData({ data: json, success: () => uni.showToast({ title: '数据已复制到剪贴板', icon: 'none' }) })
  // #endif
}

const importData = () => {
  uni.showModal({
    title: '导入数据',
    editable: true,
    placeholderText: '粘贴导出的 JSON 数据',
    success: (res) => {
      if (!res.content) return
      try {
        const data = JSON.parse(res.content)
        Object.entries(data).forEach(([k, v]) => { if (v !== null) storage.set(k, v) })
        uni.showToast({ title: '导入成功', icon: 'success' })
        refresh()
      } catch (e) { uni.showToast({ title: '数据格式错误', icon: 'none' }) }
    }
  })
}

const reseedData = () => {
  uni.showModal({
    title: '提示',
    content: '将清空当前数据并重新注入示例数据，确定吗？',
    success: (res) => {
      if (res.confirm) {
        Object.values(STORAGE_KEYS).forEach((k) => storage.remove(k))
        seedAll()
        storage.set(STORAGE_KEYS.INIT_FLAG, true)
        uni.showToast({ title: '已重置示例数据', icon: 'success' })
        refresh()
      }
    }
  })
}

const clearAll = () => {
  uni.showModal({
    title: '危险操作',
    content: '将清空所有本地数据且不可恢复，确定吗？',
    confirmColor: '#D98C7F',
    success: (res) => {
      if (res.confirm) {
        Object.values(STORAGE_KEYS).forEach((k) => storage.remove(k))
        uni.showToast({ title: '已清空', icon: 'success' })
        refresh()
      }
    }
  })
}
</script>

<style lang="scss" scoped>
.page { min-height: 100vh; padding-bottom: 200rpx; }
.container { padding: 0 32rpx 32rpx; }

.profile-card {
  display: flex; align-items: center; gap: 24rpx; background: linear-gradient(135deg, #9DBDB3, #6E9B8F);
  border-radius: 28rpx; padding: 32rpx; margin-bottom: 24rpx; color: #FFF;
  &__avatar { width: 112rpx; height: 112rpx; border-radius: 50%; background: rgba(255,255,255,0.25); display: flex; align-items: center; justify-content: center; font-size: 48rpx; font-weight: 600; }
  &__info { flex: 1; }
  &__name { font-size: 34rpx; font-weight: 600; }
  &__sub { font-size: 22rpx; opacity: 0.9; margin-top: 8rpx; }
  &__points { font-size: 24rpx; margin-top: 8rpx; background: rgba(255,255,255,0.2); display: inline-block; padding: 4rpx 16rpx; border-radius: 16rpx; }
}

.goal-row { display: flex; align-items: center; gap: 16rpx; margin-bottom: 16rpx; }
.goal-progress { flex: 1; height: 20rpx; background: #F0F4F4; border-radius: 10rpx; overflow: hidden; }
.goal-fill { height: 100%; background: linear-gradient(90deg, #9DBDB3, #6E9B8F); border-radius: 10rpx; transition: width 0.3s; }
.goal-txt { font-size: 26rpx; color: #3C4A47; font-weight: 500; }
.goal-chips { display: flex; gap: 12rpx; }
.chip { padding: 10rpx 20rpx; background: #F4F8F8; border-radius: 24rpx; font-size: 24rpx; color: #7A8B87; &.is-on { background: #6E9B8F; color: #FFF; } }

.set-row { display: flex; align-items: center; justify-content: space-between; padding: 16rpx 0; border-bottom: 1rpx solid #F0F4F4; &:last-child { border-bottom: none; }
  &__lbl { flex: 1; }
  &__title { font-size: 28rpx; color: #3C4A47; display: block; }
  &__sub { font-size: 22rpx; color: #7A8B87; margin-top: 4rpx; display: block; }
}

.theme-row { display: flex; gap: 24rpx; }
.theme-opt { flex: 1; display: flex; flex-direction: column; align-items: center; padding: 20rpx; border-radius: 16rpx; border: 2rpx solid transparent;
  &.is-on { border-color: #6E9B8F; background: #E8F0ED; }
  &__preview { width: 100%; height: 80rpx; border-radius: 12rpx; margin-bottom: 12rpx;
    &--morandi { background: linear-gradient(135deg, #9DBDB3, #6E9B8F); }
    &--warm { background: linear-gradient(135deg, #F7F4EE, #E6A87D); }
  }
  text { font-size: 24rpx; color: #3C4A47; }
}

.data-row { display: flex; align-items: center; justify-content: space-between; padding: 24rpx 0; border-bottom: 1rpx solid #F0F4F4; font-size: 28rpx; color: #3C4A47;
  &:last-child { border-bottom: none; }
  &__arrow { color: #B0BFBB; }
  &--danger { color: #D98C7F; }
}

.about-row { display: flex; justify-content: space-between; padding: 12rpx 0; font-size: 26rpx; color: #3C4A47;
  &__val { color: #7A8B87; }
}
.about-slogan { text-align: center; font-size: 26rpx; color: #6E9B8F; margin-top: 24rpx; padding: 16rpx; background: #E8F0ED; border-radius: 16rpx; }

.plan-extra { font-size: 24rpx; color: #6E9B8F; }
.plan-summary { padding: 4rpx 0; &__txt { font-size: 26rpx; color: #7A8B87; } }

.footer { text-align: center; font-size: 22rpx; color: #B0BFBB; padding: 40rpx 0; }
</style>
