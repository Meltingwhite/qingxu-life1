<template>
  <view class="page">
    <qx-nav-bar title="琐事备忘" />
    <view class="container">
      <!-- 添加备忘 -->
      <view class="add-box">
        <input class="add-input" v-model="form.title" placeholder="记下要紧的小事..." @confirm="addMemo" />
        <view class="add-btn" @tap="openForm">详细</view>
      </view>

      <!-- 状态筛选 -->
      <view class="filter">
        <text class="filter__item" :class="{ 'is-on': filter === 'all' }" @tap="filter = 'all'">全部 {{ allCount }}</text>
        <text class="filter__item" :class="{ 'is-on': filter === 'pending' }" @tap="filter = 'pending'">待办 {{ pendingCount }}</text>
        <text class="filter__item" :class="{ 'is-on': filter === 'done' }" @tap="filter = 'done'">已完成 {{ doneCount }}</text>
        <text class="filter__item" :class="{ 'is-on': filter === 'expired' }" @tap="filter = 'expired'">已过期 {{ expiredCount }}</text>
      </view>

      <!-- 备忘列表 -->
      <view class="memo" v-for="m in filteredMemos" :key="m.id">
        <view class="memo__check" :class="{ 'is-done': m.status === 'done' }" @tap="toggle(m)">
          {{ m.status === 'done' ? '✓' : '○' }}
        </view>
        <view class="memo__main">
          <view class="memo__title" :class="{ 'is-done': m.status === 'done' }">{{ m.title }}</view>
          <view class="memo__meta">
            <text class="memo__cat">{{ catLabel(m.category) }}</text>
            <text class="memo__time" v-if="m.remindAt">⏰ {{ formatReminder(m.remindAt) }}</text>
            <text class="memo__status" :class="'memo__status--' + m.status">{{ statusLabel(m.status) }}</text>
          </view>
        </view>
        <view class="memo__del" @tap="del(m.id)">✕</view>
      </view>

      <qx-empty v-if="filteredMemos.length === 0" icon="📝" text="暂无备忘" subText="把生活琐事丢进来，定时提醒不遗忘" />

      <!-- 过期复盘 -->
      <qx-card title="过期事项复盘" icon="🔍" v-if="expiredList.length > 0">
        <view class="review-item" v-for="m in expiredList" :key="m.id">
          <text class="review-item__title">{{ m.title }}</text>
          <view class="review-item__ops">
            <text class="review-item__btn" @tap="repost(m)">重新安排</text>
            <text class="review-item__btn review-item__btn--ghost" @tap="archive(m.id)">归档</text>
          </view>
        </view>
      </qx-card>

      <!-- 联动说明 -->
      <qx-card title="数据联动" icon="🔗">
        <view class="link-item">· 备忘提醒纳入全局提醒服务</view>
        <view class="link-item">· 已完成事项可归档管理</view>
        <view class="link-item">· 过期事项支持重新安排或归档</view>
      </qx-card>
    </view>

    <!-- 详细表单 -->
    <view class="mask" v-if="showForm" @tap="showForm = false"></view>
    <view class="form" v-if="showForm">
      <view class="form__title">添加备忘</view>
      <input class="form__input" v-model="form.title" placeholder="事项标题" />
      <view class="form__label">分类</view>
      <view class="form__chips">
        <text class="chip" v-for="c in cats" :key="c.k" :class="{ 'is-on': form.category === c.k }" @tap="form.category = c.k">{{ c.label }}</text>
      </view>
      <view class="form__label">提醒时间</view>
      <view class="form__row">
        <picker mode="date" :value="form.date" @change="(e:any) => form.date = e.detail.value">
          <view class="form__pick">{{ form.date }}</view>
        </picker>
        <picker mode="time" :value="form.time" @change="(e:any) => form.time = e.detail.value">
          <view class="form__pick">{{ form.time }}</view>
        </picker>
      </view>
      <view class="form__label">备注（可选）</view>
      <textarea class="form__textarea" v-model="form.desc" placeholder="补充说明..." />
      <view class="form__actions">
        <view class="form__btn form__btn--ghost" @tap="showForm = false">取消</view>
        <view class="form__btn" @tap="submitForm">保存</view>
      </view>
    </view>
    <qx-ai-fab />
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { memoRepo } from '@/store/repositories'
import { reminderService } from '@/service/reminder'
import { bus, EVENTS } from '@/utils/bus'
import { formatDate, friendlyTime } from '@/utils/date'
import type { MemoItem, MemoStatus } from '@/types'

const today = formatDate()
const memos = ref<MemoItem[]>([])
const showForm = ref(false)
const filter = ref<'all' | 'pending' | 'done' | 'expired'>('all')

const form = ref({ title: '', category: 'life' as MemoItem['category'], date: today, time: '18:00', desc: '' })

const cats = [
  { k: 'life' as const, label: '生活' },
  { k: 'work' as const, label: '工作' },
  { k: 'family' as const, label: '家庭' },
  { k: 'other' as const, label: '其他' }
]

const allCount = computed(() => memos.value.length)
const pendingCount = computed(() => memos.value.filter((m) => m.status === 'pending').length)
const doneCount = computed(() => memos.value.filter((m) => m.status === 'done').length)
const expiredCount = computed(() => memos.value.filter((m) => m.status === 'expired').length)

const filteredMemos = computed(() => {
  const now = Date.now()
  let list = [...memos.value]
  // 自动标记过期
  list = list.map((m) => {
    if (m.status === 'pending' && m.remindAt && m.remindAt < now) {
      memoRepo.update(m.id, { status: 'expired' })
      return { ...m, status: 'expired' as MemoStatus }
    }
    return m
  })
  if (filter.value !== 'all') list = list.filter((m) => m.status === filter.value)
  return list.sort((a, b) => b.createdAt - a.createdAt)
})

const expiredList = computed(() => memos.value.filter((m) => m.status === 'expired'))

const refresh = () => { memos.value = memoRepo.all() }
onMounted(() => { refresh(); bus.on(EVENTS.MEMO_CHANGE, refresh) })
onShow(refresh)

const catLabel = (c: MemoItem['category']) => cats.find((x) => x.k === c)?.label || ''
const statusLabel = (s: MemoStatus) => ({ pending: '待办', done: '已完成', expired: '已过期', archived: '已归档' } as const)[s]
const formatReminder = (ts: number) => friendlyTime(ts)

const openForm = () => { form.value = { title: '', category: 'life', date: today, time: '18:00', desc: '' }; showForm.value = true }

const addMemo = () => {
  if (!form.value.title.trim()) return
  memoRepo.add({ title: form.value.title, category: form.value.category, status: 'pending' })
  form.value.title = ''
  refresh()
  uni.showToast({ title: '已添加', icon: 'success' })
}

const submitForm = () => {
  if (!form.value.title.trim()) { uni.showToast({ title: '请输入标题', icon: 'none' }); return }
  const remindAt = new Date(`${form.value.date} ${form.value.time}`).getTime()
  const m = memoRepo.add({ title: form.value.title, desc: form.value.desc, category: form.value.category, remindAt, status: 'pending' })
  if (remindAt > Date.now()) {
    reminderService.add(m.title, remindAt, form.value.desc, 'memo', m.id)
  }
  uni.showToast({ title: '已添加', icon: 'success' })
  showForm.value = false
  form.value.title = ''
  refresh()
}

const toggle = (m: MemoItem) => {
  if (m.status === 'done') {
    memoRepo.update(m.id, { status: 'pending', doneAt: undefined })
  } else {
    memoRepo.update(m.id, { status: 'done', doneAt: Date.now() })
  }
  refresh()
}

const del = (id: string) => { memoRepo.remove(id); refresh() }
const repost = (m: MemoItem) => { memoRepo.update(m.id, { status: 'pending', remindAt: Date.now() + 86400000 }); refresh() }
const archive = (id: string) => { memoRepo.update(id, { status: 'archived' }); refresh() }
</script>

<style lang="scss" scoped>
.page { min-height: 100vh; padding-bottom: 200rpx; }
.container { padding: 0 32rpx 32rpx; }

.add-box { display: flex; gap: 16rpx; margin-bottom: 24rpx; }
.add-input { flex: 1; height: 80rpx; background: #FFF; border-radius: 20rpx; padding: 0 24rpx; font-size: 28rpx; box-shadow: 0 8rpx 32rpx rgba(110, 155, 143, 0.08); }
.add-btn { padding: 0 28rpx; height: 80rpx; line-height: 80rpx; background: #E8F0ED; color: #6E9B8F; border-radius: 20rpx; font-size: 28rpx; }

.filter { display: flex; gap: 12rpx; margin-bottom: 24rpx; flex-wrap: wrap;
  &__item { font-size: 24rpx; color: #7A8B87; background: #FFF; padding: 10rpx 20rpx; border-radius: 20rpx; &.is-on { background: #6E9B8F; color: #FFF; } }
}

.memo {
  display: flex; align-items: center; background: #FFF; border-radius: 20rpx; padding: 24rpx; margin-bottom: 16rpx;
  box-shadow: 0 8rpx 32rpx rgba(110, 155, 143, 0.08);
  &__check { width: 56rpx; height: 56rpx; border-radius: 50%; border: 3rpx solid #C8DCD6; display: flex; align-items: center; justify-content: center; font-size: 28rpx; color: #B0BFBB; flex-shrink: 0;
    &.is-done { background: #7FB069; border-color: transparent; color: #FFF; }
  }
  &__main { flex: 1; margin-left: 20rpx; }
  &__title { font-size: 30rpx; color: #3C4A47; &.is-done { text-decoration: line-through; color: #B0BFBB; } }
  &__meta { display: flex; gap: 12rpx; margin-top: 8rpx; flex-wrap: wrap; }
  &__cat { font-size: 20rpx; color: #6E9B8F; background: #E8F0ED; padding: 4rpx 12rpx; border-radius: 12rpx; }
  &__time { font-size: 20rpx; color: #E6A87D; }
  &__status { font-size: 20rpx; padding: 4rpx 12rpx; border-radius: 12rpx;
    &--pending { color: #6E9B8F; background: #E8F0ED; }
    &--done { color: #7FB069; background: #E8F4E8; }
    &--expired { color: #D98C7F; background: #FDF0EE; }
    &--archived { color: #B0BFBB; background: #F0F4F4; }
  }
  &__del { color: #D98C7F; padding: 12rpx; }
}

.review-item { display: flex; align-items: center; justify-content: space-between; padding: 16rpx 0; border-bottom: 1rpx solid #F0F4F4; &:last-child { border-bottom: none; }
  &__title { font-size: 28rpx; color: #3C4A47; flex: 1; }
  &__ops { display: flex; gap: 12rpx; }
  &__btn { font-size: 22rpx; color: #6E9B8F; background: #E8F0ED; padding: 8rpx 16rpx; border-radius: 16rpx; &--ghost { color: #7A8B87; background: #F4F8F8; } }
}

.link-item { font-size: 24rpx; color: #7A8B87; padding: 8rpx 0; }

.mask { position: fixed; inset: 0; background: rgba(60, 74, 71, 0.4); z-index: 100; }
.form {
  position: fixed; left: 0; right: 0; bottom: 0; background: #FFF;
  border-radius: 40rpx 40rpx 0 0; padding: 40rpx 32rpx; padding-bottom: calc(env(safe-area-inset-bottom) + 40rpx); z-index: 101;
  &__title { font-size: 34rpx; font-weight: 600; color: #3C4A47; text-align: center; margin-bottom: 24rpx; }
  &__input { width: 100%; height: 80rpx; background: #F4F8F8; border-radius: 16rpx; padding: 0 24rpx; font-size: 28rpx; box-sizing: border-box; }
  &__label { font-size: 24rpx; color: #7A8B87; margin: 24rpx 0 12rpx; display: block; }
  &__row { display: flex; gap: 16rpx; }
  &__pick { flex: 1; height: 72rpx; line-height: 72rpx; background: #F4F8F8; border-radius: 16rpx; padding: 0 24rpx; font-size: 28rpx; color: #3C4A47; }
  &__textarea { width: 100%; min-height: 120rpx; background: #F4F8F8; border-radius: 16rpx; padding: 20rpx; font-size: 28rpx; box-sizing: border-box; }
  &__chips { display: flex; gap: 12rpx; flex-wrap: wrap; }
  &__actions { display: flex; gap: 16rpx; margin-top: 32rpx; }
  &__btn { flex: 1; padding: 24rpx; text-align: center; border-radius: 20rpx; font-size: 28rpx; background: linear-gradient(135deg, #9DBDB3, #6E9B8F); color: #FFF; &--ghost { background: #F4F8F8; color: #7A8B87; } }
}
.chip { padding: 10rpx 20rpx; background: #F4F8F8; border-radius: 24rpx; font-size: 24rpx; color: #7A8B87; &.is-on { background: #6E9B8F; color: #FFF; } }
</style>
