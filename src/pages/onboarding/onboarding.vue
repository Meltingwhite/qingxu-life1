<template>
  <view class="page">
    <!-- 顶部进度条 -->
    <view class="ob-hero" :style="{ paddingTop: statusBarHeight + 40 + 'rpx' }">
      <view class="ob-hero__title">青序之旅</view>
      <view class="ob-hero__sub">首次登录，让我们更懂你</view>
      <view class="ob-progress">
        <view class="ob-progress__bar" :style="{ width: (step / 4 * 100) + '%' }"></view>
      </view>
      <view class="ob-progress__txt">{{ step }} / 4</view>
    </view>

    <view class="ob-body">
      <!-- Step 1: 基础信息 -->
      <view v-if="step === 1" class="ob-step">
        <view class="ob-step__label">基础信息</view>

        <view class="ob-field">
          <text class="ob-field__label">昵称</text>
          <input class="ob-field__input" v-model="form.nickname" placeholder="给自己起个名字" maxlength="12" />
        </view>

        <view class="ob-field">
          <text class="ob-field__label">性别</text>
          <view class="ob-chips">
            <text class="ob-chip" :class="{ 'is-on': form.gender === 'male' }" @tap="form.gender = 'male'">男生</text>
            <text class="ob-chip" :class="{ 'is-on': form.gender === 'female' }" @tap="form.gender = 'female'">女生</text>
          </view>
        </view>

        <view class="ob-field">
          <text class="ob-field__label">出生日期</text>
          <picker mode="date" :value="form.birthDate" start="1960-01-01" end="2015-12-31" @change="(e:any) => form.birthDate = e.detail.value">
            <view class="ob-field__picker">{{ form.birthDate || '点击选择出生日期' }}</view>
          </picker>
        </view>

        <view class="ob-field">
          <text class="ob-field__label">常住城市</text>
          <input class="ob-field__input" v-model="form.city" placeholder="如 杭州、北京" maxlength="20" />
        </view>

        <view class="ob-field">
          <text class="ob-field__label">身高 (cm)</text>
          <input class="ob-field__input" type="number" v-model="form.height" placeholder="如 170" />
        </view>

        <view class="ob-field">
          <text class="ob-field__label">体重 (kg)</text>
          <input class="ob-field__input" type="number" v-model="form.weight" placeholder="如 60" />
        </view>

        <view class="ob-bmi" v-if="bmi > 0">
          <text class="ob-bmi__val">BMI {{ bmi }}</text>
          <text class="ob-bmi__lbl">{{ bmiText }}</text>
        </view>
      </view>

      <!-- Step 2: 身份与作息 -->
      <view v-if="step === 2" class="ob-step">
        <view class="ob-step__label">身份与作息</view>

        <view class="ob-field">
          <text class="ob-field__label">身份标签</text>
          <view class="ob-chips">
            <text class="ob-chip" v-for="(v, k) in identityOptions" :key="k"
              :class="{ 'is-on': form.identityTag === k }" @tap="form.identityTag = k as any">{{ v }}</text>
          </view>
        </view>

        <view class="ob-field">
          <text class="ob-field__label">起床时间</text>
          <picker mode="time" :value="form.wakeTime" @change="(e:any) => form.wakeTime = e.detail.value">
            <view class="ob-field__picker">{{ form.wakeTime || '点击选择' }}</view>
          </picker>
        </view>

        <view class="ob-field">
          <text class="ob-field__label">入睡时间</text>
          <picker mode="time" :value="form.sleepTime" @change="(e:any) => form.sleepTime = e.detail.value">
            <view class="ob-field__picker">{{ form.sleepTime || '点击选择' }}</view>
          </picker>
        </view>

        <view class="ob-field">
          <text class="ob-field__label">每周休息天数</text>
          <view class="ob-chips">
            <text class="ob-chip" v-for="n in [1,2,3,4,5,6,7]" :key="n"
              :class="{ 'is-on': form.restDaysPerWeek === n }" @tap="form.restDaysPerWeek = n">{{ n }}天</text>
          </view>
        </view>

        <view class="ob-field">
          <text class="ob-field__label">通勤方式</text>
          <view class="ob-chips">
            <text class="ob-chip" v-for="(v, k) in commuteOptions" :key="k"
              :class="{ 'is-on': form.commuteMode === k }" @tap="form.commuteMode = k as any">{{ v }}</text>
          </view>
        </view>
      </view>

      <!-- Step 3: 目标与拓展 -->
      <view v-if="step === 3" class="ob-step">
        <view class="ob-step__label">生活目标（最多 3 项）</view>

        <view class="ob-goals">
          <view class="ob-goal" v-for="(v, k) in goalOptions" :key="k"
            :class="{ 'is-on': form.coreGoals.includes(k as any) }" @tap="toggleGoal(k as any)">
            <text class="ob-goal__icon">{{ goalIcons[k] }}</text>
            <text class="ob-goal__text">{{ v }}</text>
          </view>
        </view>

        <view class="ob-field">
          <text class="ob-field__label">自定义补充目标（选填）</text>
          <input class="ob-field__input" v-model="form.customGoal" placeholder="如：学会游泳" maxlength="30" />
        </view>

        <view class="ob-divider"></view>
        <view class="ob-step__label">拓展信息（选填）</view>

        <view class="ob-field">
          <text class="ob-field__label">过敏信息</text>
          <input class="ob-field__input" v-model="form.allergies" placeholder="如 花生、海鲜" maxlength="50" />
        </view>

        <view class="ob-field">
          <text class="ob-field__label">饮食禁忌</text>
          <input class="ob-field__input" v-model="form.dietRestrictions" placeholder="如 不吃香菜、素食" maxlength="50" />
        </view>

        <view class="ob-field">
          <text class="ob-field__label">身体困扰</text>
          <input class="ob-field__input" v-model="form.bodyIssues" placeholder="如 肩颈酸痛、易疲劳" maxlength="50" />
        </view>

        <view class="ob-field">
          <text class="ob-field__label">运动喜好</text>
          <input class="ob-field__input" v-model="form.sportPreference" placeholder="如 跑步、瑜伽" maxlength="30" />
        </view>

        <view class="ob-field">
          <text class="ob-field__label">每周可运动时长（分钟）</text>
          <input class="ob-field__input" type="number" v-model="form.weeklySportMinutes" placeholder="如 150" />
        </view>

        <view class="ob-field">
          <text class="ob-field__label">口味偏好</text>
          <input class="ob-field__input" v-model="form.tastePreference" placeholder="如 偏辣、清淡" maxlength="20" />
        </view>

        <view class="ob-field">
          <text class="ob-field__label">月度预算（元）</text>
          <input class="ob-field__input" type="number" v-model="form.budget" placeholder="如 3000" />
        </view>

        <view class="ob-field">
          <text class="ob-field__label">个人爱好</text>
          <input class="ob-field__input" v-model="form.hobbies" placeholder="如 阅读、摄影" maxlength="30" />
        </view>
      </view>

      <!-- Step 4: 偏好设置 -->
      <view v-if="step === 4" class="ob-step">
        <view class="ob-step__label">AI 对话语气</view>
        <view class="ob-tones">
          <view class="ob-tone" v-for="(v, k) in toneOptions" :key="k"
            :class="{ 'is-on': form.aiTone === k }" @tap="form.aiTone = k as any">
            <text class="ob-tone__title">{{ v }}</text>
            <text class="ob-tone__desc">{{ toneDesc[k] }}</text>
          </view>
        </view>

        <view class="ob-step__label" style="margin-top: 40rpx;">消息推送</view>
        <view class="ob-field ob-field--row">
          <text class="ob-field__label">每日提醒推送</text>
          <switch :checked="form.pushNotification" color="#6E9B8F" @change="(e:any) => form.pushNotification = e.detail.value" />
        </view>

        <view class="ob-step__label" style="margin-top: 40rpx;">数据报告周期</view>
        <view class="ob-chips">
          <text class="ob-chip" v-for="(v, k) in reportOptions" :key="k"
            :class="{ 'is-on': form.reportCycle === k }" @tap="form.reportCycle = k as any">{{ v }}</text>
        </view>
      </view>
    </view>

    <!-- 底部按钮 -->
    <view class="ob-footer">
      <view class="ob-btn ob-btn--ghost" v-if="step > 1" @tap="step--">上一步</view>
      <view class="ob-btn" v-if="step < 4" @tap="nextStep">下一步</view>
      <view class="ob-btn ob-btn--primary" v-if="step === 4" @tap="submit">{{ generating ? '生成中...' : '生成专属方案' }}</view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { profileStore, planStore } from '@/store/repositories'
import { generateLifePlan, calcBMI, bmiLabel } from '@/algorithms/plan'
import { IDENTITY_MAP, AI_TONE_MAP, CORE_GOAL_MAP, COMMUTE_MODE_MAP, REPORT_CYCLE_MAP } from '@/constants'
import type { CoreGoal, IdentityTag, AITone, ReportCycle, CommuteMode } from '@/types'

const statusBarHeight = ref(20)
try { statusBarHeight.value = uni.getSystemInfoSync().statusBarHeight || 20 } catch {}

const step = ref(1)
const generating = ref(false)

const form = reactive({
  nickname: '',
  gender: '' as '' | 'male' | 'female',
  birthDate: '',
  city: '',
  height: '' as string | number,
  weight: '' as string | number,
  identityTag: '' as '' | IdentityTag,
  wakeTime: '',
  sleepTime: '',
  restDaysPerWeek: 2,
  commuteMode: '' as '' | CommuteMode,
  coreGoals: [] as CoreGoal[],
  customGoal: '',
  allergies: '',
  dietRestrictions: '',
  bodyIssues: '',
  sportPreference: '',
  weeklySportMinutes: '' as string | number,
  tastePreference: '',
  budget: '' as string | number,
  hobbies: '',
  aiTone: 'gentle' as AITone,
  pushNotification: true,
  reportCycle: 'weekly' as ReportCycle
})

const identityOptions = Object.fromEntries(Object.entries(IDENTITY_MAP).map(([k, v]) => [k, v.label]))
const commuteOptions = Object.fromEntries(Object.entries(COMMUTE_MODE_MAP).map(([k, v]) => [k, v.label]))
const goalOptions = Object.fromEntries(Object.entries(CORE_GOAL_MAP).map(([k, v]) => [k, v.label]))
const goalIcons = Object.fromEntries(Object.entries(CORE_GOAL_MAP).map(([k, v]) => [k, v.icon]))
const toneOptions = Object.fromEntries(Object.entries(AI_TONE_MAP).map(([k, v]) => [k, v.label]))
const toneDesc = Object.fromEntries(Object.entries(AI_TONE_MAP).map(([k, v]) => [k, v.desc]))
const reportOptions = Object.fromEntries(Object.entries(REPORT_CYCLE_MAP).map(([k, v]) => [k, v.label]))

const bmi = computed(() => calcBMI(Number(form.height) || 0, Number(form.weight) || 0))
const bmiText = computed(() => bmiLabel(bmi.value))

const toggleGoal = (g: CoreGoal) => {
  const idx = form.coreGoals.indexOf(g)
  if (idx >= 0) {
    form.coreGoals.splice(idx, 1)
  } else {
    if (form.coreGoals.length >= 3) {
      uni.showToast({ title: '最多选择 3 项', icon: 'none' })
      return
    }
    form.coreGoals.push(g)
  }
}

const nextStep = () => {
  if (step.value === 1) {
    if (!form.nickname.trim()) { uni.showToast({ title: '请填写昵称', icon: 'none' }); return }
    if (!form.gender) { uni.showToast({ title: '请选择性别', icon: 'none' }); return }
    if (!form.birthDate) { uni.showToast({ title: '请选择出生日期', icon: 'none' }); return }
    if (!form.city.trim()) { uni.showToast({ title: '请填写常住城市', icon: 'none' }); return }
    if (!form.height || !form.weight) { uni.showToast({ title: '请填写身高体重', icon: 'none' }); return }
  }
  if (step.value === 2) {
    if (!form.identityTag) { uni.showToast({ title: '请选择身份标签', icon: 'none' }); return }
    if (!form.wakeTime || !form.sleepTime) { uni.showToast({ title: '请选择作息时间', icon: 'none' }); return }
  }
  step.value++
}

const submit = () => {
  if (form.coreGoals.length === 0) {
    uni.showToast({ title: '请至少选择 1 项目标', icon: 'none' })
    return
  }

  generating.value = true

  // 保存用户信息
  const profile = profileStore.get()
  profileStore.update({
    ...profile,
    nickname: form.nickname.trim(),
    gender: form.gender || undefined,
    birthDate: form.birthDate || undefined,
    city: form.city.trim(),
    height: Number(form.height) || undefined,
    weight: Number(form.weight) || undefined,
    identityTag: form.identityTag || undefined,
    wakeTime: form.wakeTime || undefined,
    sleepTime: form.sleepTime || undefined,
    restDaysPerWeek: form.restDaysPerWeek,
    commuteMode: form.commuteMode || undefined,
    coreGoals: form.coreGoals,
    customGoal: form.customGoal.trim() || undefined,
    allergies: form.allergies.trim() || undefined,
    dietRestrictions: form.dietRestrictions.trim() || undefined,
    bodyIssues: form.bodyIssues.trim() || undefined,
    sportPreference: form.sportPreference.trim() || undefined,
    weeklySportMinutes: Number(form.weeklySportMinutes) || undefined,
    tastePreference: form.tastePreference.trim() || undefined,
    budget: Number(form.budget) || undefined,
    hobbies: form.hobbies.trim() || undefined,
    aiTone: form.aiTone,
    pushNotification: form.pushNotification,
    reportCycle: form.reportCycle,
    onboarded: true
  })
  profileStore.setOnboarded(true)

  // 生成专属方案
  setTimeout(() => {
    const fullProfile = profileStore.get()
    const plan = generateLifePlan(fullProfile)
    planStore.set(plan)

    generating.value = false
    uni.redirectTo({ url: '/pages/plan-result/plan-result' })
  }, 800)
}
</script>

<style lang="scss" scoped>
.page { min-height: 100vh; padding-bottom: 160rpx; }

.ob-hero {
  background: linear-gradient(180deg, #E8F0ED 0%, #F4F8F8 100%);
  padding: 0 32rpx 32rpx;
  &__title { font-size: 48rpx; font-weight: 700; color: #3C4A47; }
  &__sub { font-size: 26rpx; color: #7A8B87; margin-top: 8rpx; }
}

.ob-progress {
  height: 8rpx; background: #E0EBE8; border-radius: 4rpx; margin-top: 24rpx; overflow: hidden;
  &__bar { height: 100%; background: linear-gradient(90deg, #9DBDB3, #6E9B8F); border-radius: 4rpx; transition: width 0.3s; }
  &__txt { font-size: 22rpx; color: #7A8B87; margin-top: 8rpx; }
}

.ob-body { padding: 24rpx 32rpx; }

.ob-step {
  animation: obFade 0.3s ease;
  &__label { font-size: 32rpx; font-weight: 600; color: #3C4A47; margin-bottom: 24rpx; }
}

@keyframes obFade { from { opacity: 0; transform: translateY(16rpx); } to { opacity: 1; transform: translateY(0); } }

.ob-field {
  margin-bottom: 28rpx;
  &__label { font-size: 26rpx; color: #7A8B87; display: block; margin-bottom: 12rpx; }
  &__input {
    width: 100%; height: 88rpx; background: #FFF; border-radius: 20rpx; padding: 0 24rpx;
    font-size: 28rpx; color: #3C4A47; box-shadow: 0 4rpx 16rpx rgba(110,155,143,0.06);
  }
  &__picker {
    width: 100%; height: 88rpx; background: #FFF; border-radius: 20rpx; padding: 0 24rpx;
    line-height: 88rpx; font-size: 28rpx; color: #3C4A47; box-shadow: 0 4rpx 16rpx rgba(110,155,143,0.06);
  }
  &--row { display: flex; align-items: center; justify-content: space-between; }
}

.ob-chips { display: flex; flex-wrap: wrap; gap: 16rpx; }
.ob-chip {
  padding: 14rpx 28rpx; background: #FFF; border-radius: 24rpx; font-size: 26rpx; color: #7A8B87;
  box-shadow: 0 4rpx 16rpx rgba(110,155,143,0.06); transition: all 0.2s;
  &.is-on { background: #6E9B8F; color: #FFF; }
}

.ob-bmi {
  display: flex; align-items: center; gap: 16rpx; padding: 20rpx 24rpx; background: #E8F0ED; border-radius: 20rpx;
  &__val { font-size: 32rpx; font-weight: 600; color: #6E9B8F; }
  &__lbl { font-size: 24rpx; color: #7A8B87; }
}

.ob-goals { display: flex; flex-wrap: wrap; gap: 16rpx; margin-bottom: 28rpx; }
.ob-goal {
  width: calc(33.33% - 11rpx); display: flex; flex-direction: column; align-items: center; padding: 20rpx 0;
  background: #FFF; border-radius: 20rpx; border: 2rpx solid transparent; transition: all 0.2s;
  box-shadow: 0 4rpx 16rpx rgba(110,155,143,0.06);
  &__icon { font-size: 40rpx; }
  &__text { font-size: 22rpx; color: #3C4A47; margin-top: 8rpx; text-align: center; }
  &.is-on { border-color: #6E9B8F; background: #E8F0ED; }
}

.ob-divider { height: 1rpx; background: #E8F0ED; margin: 32rpx 0; }

.ob-tones { display: flex; flex-direction: column; gap: 16rpx; }
.ob-tone {
  padding: 24rpx; background: #FFF; border-radius: 20rpx; border: 2rpx solid transparent;
  box-shadow: 0 4rpx 16rpx rgba(110,155,143,0.06); transition: all 0.2s;
  &__title { font-size: 30rpx; font-weight: 600; color: #3C4A47; display: block; }
  &__desc { font-size: 24rpx; color: #7A8B87; margin-top: 8rpx; display: block; }
  &.is-on { border-color: #6E9B8F; background: #E8F0ED; }
}

.ob-footer {
  position: fixed; bottom: 0; left: 0; right: 0; display: flex; gap: 16rpx; padding: 20rpx 32rpx;
  padding-bottom: calc(env(safe-area-inset-bottom) + 20rpx);
  background: rgba(244,248,248,0.95); backdrop-filter: blur(20rpx);
}
.ob-btn {
  flex: 1; height: 92rpx; border-radius: 24rpx; display: flex; align-items: center; justify-content: center;
  font-size: 30rpx; font-weight: 600; color: #3C4A47; background: #FFF;
  box-shadow: 0 4rpx 16rpx rgba(110,155,143,0.1); transition: all 0.2s;
  &--ghost { background: #FFF; color: #7A8B87; }
  &--primary { background: linear-gradient(135deg, #9DBDB3, #6E9B8F); color: #FFF; }
  &:active { transform: scale(0.98); }
}
</style>
