<template>
  <view class="page">
    <qx-nav-bar title="日程待办" />
    <view class="container">
      <!-- 日期切换 -->
      <scroll-view class="date-bar" scroll-x :scroll-into-view="'d_' + today">
        <view
          class="date-bar__item"
          v-for="d in dateList"
          :key="d.date"
          :id="'d_' + d.date"
          :class="{ 'is-active': d.date === selectedDate }"
          @tap="selectedDate = d.date"
        >
          <text class="date-bar__w">{{ d.week }}</text>
          <text class="date-bar__d">{{ d.day }}</text>
        </view>
      </scroll-view>

      <!-- Tab 切换 -->
      <view class="tab">
        <view class="tab__item" :class="{ 'is-active': tab === 'schedule' }" @tap="tab = 'schedule'">日程</view>
        <view class="tab__item" :class="{ 'is-active': tab === 'todo' }" @tap="tab = 'todo'">待办</view>
      </view>

      <!-- 日程列表 -->
      <block v-if="tab === 'schedule'">
        <view class="add-btn" @tap="openScheduleForm">+ 添加日程</view>
        <qx-card v-for="s in schedules" :key="s.id" :custom-style="'margin-bottom:20rpx;'">
          <view class="sch">
            <view class="sch__time">
              <text>{{ s.startTime }}</text>
              <text class="sch__dash">|</text>
              <text>{{ s.endTime }}</text>
            </view>
            <view class="sch__main">
              <view class="sch__title" :class="{ 'is-done': s.status === 'done' }">{{ s.title }}</view>
              <view class="sch__tags">
                <text class="tag" :style="tagStyle(s.category)">{{ CATEGORY_MAP[s.category].label }}</text>
                <text class="tag" :style="prioStyle(s.priority)">{{ PRIORITY_MAP[s.priority].label }}</text>
                <text class="tag tag--source" v-if="s.source !== 'manual'">{{ sourceLabel(s.source) }}</text>
              </view>
            </view>
            <view class="sch__ops">
              <view class="sch__op" @tap="toggleDone(s)">{{ s.status === 'done' ? '↺' : '✓' }}</view>
              <view class="sch__op sch__op--del" @tap="del(s.id)">✕</view>
            </view>
          </view>
        </qx-card>
        <qx-empty v-if="schedules.length === 0" icon="📋" text="这一天还很空白" subText="添加第一件小事，开启有序的一天" btnText="去添加" @action="openScheduleForm" />
      </block>

      <!-- 待办列表 -->
      <block v-else>
        <view class="add-btn" @tap="openTodoForm">+ 添加待办</view>
        <view class="todo-section">
          <view class="todo-section__title">未完成（{{ activeTodos.length }}）</view>
          <qx-card v-for="t in activeTodos" :key="t.id" :customStyle="'margin-bottom:16rpx;'">
            <view class="todo">
              <view class="todo__check" @tap="doneTodo(t)">○</view>
              <view class="todo__main">
                <view class="todo__title">{{ t.title }}</view>
                <view class="todo__meta">
                  <text class="tag" :style="tagStyle(t.category)">{{ CATEGORY_MAP[t.category].label }}</text>
                  <text class="tag" :style="prioStyle(t.priority)">{{ PRIORITY_MAP[t.priority].label }}</text>
                  <text v-if="t.dueDate" class="todo__due">📅 {{ t.dueDate }} {{ t.dueTime || '' }}</text>
                  <text class="todo__urg">紧急度 {{ t.urgencyScore }}</text>
                </view>
              </view>
              <view class="todo__del" @tap="delTodo(t.id)">✕</view>
            </view>
          </qx-card>
        </view>
        <view class="todo-section" v-if="doneTodos.length > 0">
          <view class="todo-section__title">已完成（{{ doneTodos.length }}）</view>
          <qx-card v-for="t in doneTodos" :key="t.id" :customStyle="'margin-bottom:16rpx;opacity:0.6;'">
            <view class="todo">
              <view class="todo__check todo__check--done" @tap="undoTodo(t)">✓</view>
              <view class="todo__main">
                <view class="todo__title todo__title--done">{{ t.title }}</view>
              </view>
            </view>
          </qx-card>
        </view>
        <qx-empty v-if="activeTodos.length === 0 && doneTodos.length === 0" icon="📌" text="暂无待办" subText="把脑子里的待办丢进来，AI 帮你排序" btnText="添加待办" @action="openTodoForm" />
      </block>
    </view>

    <!-- 日程表单弹窗 -->
    <view class="mask" v-if="showForm" @tap="showForm = false"></view>
    <view class="form" v-if="showForm">
      <view class="form__title">{{ formType === 'schedule' ? '添加日程' : '添加待办' }}</view>
      <input class="form__input" v-model="form.title" placeholder="事项标题" />
      <view class="form__row" v-if="formType === 'schedule'">
        <view class="form__field">
          <text class="form__label">开始</text>
          <picker mode="time" :value="form.startTime" @change="(e:any) => form.startTime = e.detail.value">
            <view class="form__pick">{{ form.startTime }}</view>
          </picker>
        </view>
        <view class="form__field">
          <text class="form__label">结束</text>
          <picker mode="time" :value="form.endTime" @change="(e:any) => form.endTime = e.detail.value">
            <view class="form__pick">{{ form.endTime }}</view>
          </picker>
        </view>
      </view>
      <view class="form__row" v-else>
        <view class="form__field">
          <text class="form__label">截止日期</text>
          <picker mode="date" :value="form.dueDate || selectedDate" @change="(e:any) => form.dueDate = e.detail.value">
            <view class="form__pick">{{ form.dueDate || selectedDate }}</view>
          </picker>
        </view>
        <view class="form__field">
          <text class="form__label">截止时间</text>
          <picker mode="time" :value="form.dueTime || '18:00'" @change="(e:any) => form.dueTime = e.detail.value">
            <view class="form__pick">{{ form.dueTime || '18:00' }}</view>
          </picker>
        </view>
      </view>
      <view class="form__row">
        <view class="form__field">
          <text class="form__label">类别</text>
          <view class="form__chips">
            <text class="chip" v-for="c in cats" :key="c.k" :class="{ 'is-on': form.category === c.k }" @tap="form.category = c.k">{{ c.label }}</text>
          </view>
        </view>
      </view>
      <view class="form__row">
        <view class="form__field">
          <text class="form__label">优先级</text>
          <view class="form__chips">
            <text class="chip" v-for="p in prios" :key="p.k" :class="{ 'is-on': form.priority === p.k }" @tap="form.priority = p.k">{{ p.label }}</text>
          </view>
        </view>
      </view>
      <view class="form__actions">
        <view class="form__btn form__btn--ghost" @tap="showForm = false">取消</view>
        <view class="form__btn" @tap="submitForm">确定</view>
      </view>
    </view>

    <qx-ai-fab />
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { scheduleRepo, todoRepo } from '@/store/repositories'
import { sortSchedule, sortTodos, calcTodoUrgency } from '@/algorithms/schedule'
import { bus, EVENTS } from '@/utils/bus'
import { formatDate, addDays, dayOfWeek } from '@/utils/date'
import { CATEGORY_MAP, PRIORITY_MAP } from '@/constants'
import { awardPoints } from '@/algorithms/habit'
import type { ScheduleItem, TodoItem, Priority, ScheduleCategory } from '@/types'

const tab = ref<'schedule' | 'todo'>('schedule')
const today = formatDate()
const selectedDate = ref(today)
const showForm = ref(false)
const formType = ref<'schedule' | 'todo'>('schedule')

const dateList = Array.from({ length: 14 }).map((_, i) => {
  const d = addDays(today, i - 7)
  const w = ['日', '一', '二', '三', '四', '五', '六'][dayOfWeek(d)]
  return { date: d, week: i === 7 ? '今' : '周' + w, day: d.slice(8) }
})

const cats = Object.entries(CATEGORY_MAP).map(([k, v]) => ({ k: k as ScheduleCategory, label: v.label }))
const prios = Object.entries(PRIORITY_MAP).map(([k, v]) => ({ k: Number(k) as Priority, label: v.label }))

const form = ref({
  title: '', startTime: '09:00', endTime: '10:00',
  category: 'work' as ScheduleCategory, priority: 2 as Priority,
  dueDate: '', dueTime: '18:00'
})

const schedules = ref<ScheduleItem[]>([])
const allTodos = ref<TodoItem[]>([])

const refresh = () => {
  schedules.value = sortSchedule(scheduleRepo.find((s) => s.date === selectedDate.value))
  allTodos.value = sortTodos(todoRepo.all())
}
onMounted(() => { refresh(); bus.on(EVENTS.SCHEDULE_CHANGE, refresh); bus.on(EVENTS.TODO_CHANGE, refresh) })
onShow(refresh)

const activeTodos = computed(() => allTodos.value.filter((t) => t.status !== 'done').map((t) => ({ ...t, urgencyScore: calcTodoUrgency(t) })))
const doneTodos = computed(() => allTodos.value.filter((t) => t.status === 'done'))

const openScheduleForm = () => { formType.value = 'schedule'; form.value = { title: '', startTime: '09:00', endTime: '10:00', category: 'work', priority: 2, dueDate: '', dueTime: '18:00' }; showForm.value = true }
const openTodoForm = () => { formType.value = 'todo'; form.value = { title: '', startTime: '09:00', endTime: '10:00', category: 'work', priority: 2, dueDate: selectedDate.value, dueTime: '18:00' }; showForm.value = true }

const submitForm = () => {
  if (!form.value.title.trim()) { uni.showToast({ title: '请输入标题', icon: 'none' }); return }
  if (formType.value === 'schedule') {
    scheduleRepo.add({
      title: form.value.title, date: selectedDate.value,
      startTime: form.value.startTime, endTime: form.value.endTime,
      category: form.value.category, priority: form.value.priority,
      status: 'pending', aiTagged: false, source: 'manual', remindOffset: 10
    })
  } else {
    todoRepo.add({
      title: form.value.title, category: form.value.category, priority: form.value.priority,
      status: 'pending', urgencyScore: 50, dueDate: form.value.dueDate || undefined, dueTime: form.value.dueTime || undefined
    })
  }
  uni.showToast({ title: '已添加', icon: 'success' })
  showForm.value = false
  refresh()
}

const toggleDone = (s: ScheduleItem) => {
  scheduleRepo.update(s.id, { status: s.status === 'done' ? 'pending' : 'done' })
  refresh()
}
const del = (id: string) => { scheduleRepo.remove(id); refresh() }
const doneTodo = (t: TodoItem) => {
  todoRepo.update(t.id, { status: 'done', completedAt: Date.now() })
  awardPoints('todo', `完成待办：${t.title}`, 4, t.id, t.dueDate || formatDate())
  refresh()
}
const undoTodo = (t: TodoItem) => { todoRepo.update(t.id, { status: 'pending', completedAt: undefined }); refresh() }
const delTodo = (id: string) => { todoRepo.remove(id); refresh() }

const tagStyle = (c: ScheduleCategory) => `background:${CATEGORY_MAP[c].color}22;color:${CATEGORY_MAP[c].color}`
const prioStyle = (p: Priority) => `background:${PRIORITY_MAP[p].color}22;color:${PRIORITY_MAP[p].color}`
const sourceLabel = (s: string) => ({ commute: '通勤', diet: '饮食', sport: '运动', sleep: '作息' } as any)[s] || ''
</script>

<style lang="scss" scoped>
.page { min-height: 100vh; padding-bottom: 200rpx; }
.container { padding: 0 32rpx 32rpx; }

.date-bar {
  white-space: nowrap; padding: 16rpx 0;
  &__item {
    display: inline-flex; flex-direction: column; align-items: center;
    width: 88rpx; padding: 16rpx 0; margin-right: 16rpx; border-radius: 20rpx; background: #FFF;
    &.is-active { background: linear-gradient(135deg, #9DBDB3, #6E9B8F); }
    &.is-active .date-bar__w, &.is-active .date-bar__d { color: #FFF; }
  }
  &__w { font-size: 22rpx; color: #7A8B87; }
  &__d { font-size: 28rpx; color: #3C4A47; font-weight: 600; margin-top: 4rpx; }
}

.tab {
  display: flex; background: #FFF; border-radius: 20rpx; padding: 8rpx; margin: 24rpx 0;
  &__item {
    flex: 1; text-align: center; padding: 20rpx 0; font-size: 28rpx; color: #7A8B87; border-radius: 16rpx;
    &.is-active { background: #E8F0ED; color: #6E9B8F; font-weight: 600; }
  }
}

.add-btn {
  padding: 24rpx; text-align: center; background: #FFF; border-radius: 20rpx;
  color: #6E9B8F; font-size: 28rpx; margin-bottom: 24rpx; border: 2rpx dashed #C8DCD6;
}

.sch {
  display: flex; align-items: center;
  &__time { display: flex; flex-direction: column; align-items: center; width: 100rpx; font-size: 24rpx; color: #3C4A47; }
  &__dash { color: #C8DCD6; margin: 4rpx 0; }
  &__main { flex: 1; margin-left: 16rpx; }
  &__title { font-size: 30rpx; color: #3C4A47; font-weight: 500; &.is-done { text-decoration: line-through; color: #B0BFBB; } }
  &__tags { display: flex; gap: 8rpx; margin-top: 10rpx; flex-wrap: wrap; }
  &__ops { display: flex; gap: 12rpx; }
  &__op {
    width: 56rpx; height: 56rpx; border-radius: 50%; background: #F4F8F8;
    display: flex; align-items: center; justify-content: center; font-size: 28rpx; color: #6E9B8F;
    &--del { color: #D98C7F; }
  }
}

.tag { font-size: 20rpx; padding: 4rpx 12rpx; border-radius: 12rpx; &--source { background: #F0F4F4; color: #7A8B87; } }

.todo-section { margin-top: 16rpx; &__title { font-size: 26rpx; color: #7A8B87; margin-bottom: 16rpx; } }
.todo {
  display: flex; align-items: center;
  &__check {
    width: 56rpx; height: 56rpx; border-radius: 50%; border: 3rpx solid #C8DCD6;
    display: flex; align-items: center; justify-content: center; font-size: 28rpx; color: #B0BFBB;
    &--done { background: #7FB069; border-color: #7FB069; color: #FFF; }
  }
  &__main { flex: 1; margin-left: 20rpx; }
  &__title { font-size: 30rpx; color: #3C4A47; &--done { text-decoration: line-through; color: #B0BFBB; } }
  &__meta { display: flex; gap: 8rpx; align-items: center; margin-top: 10rpx; flex-wrap: wrap; }
  &__due, &__urg { font-size: 22rpx; color: #7A8B87; }
  &__del { color: #D98C7F; padding: 12rpx; }
}

.mask { position: fixed; inset: 0; background: rgba(60, 74, 71, 0.4); z-index: 100; }
.form {
  position: fixed; left: 0; right: 0; bottom: 0; background: #FFF;
  border-radius: 40rpx 40rpx 0 0; padding: 40rpx 32rpx; padding-bottom: calc(env(safe-area-inset-bottom) + 40rpx); z-index: 101;
  &__title { font-size: 34rpx; font-weight: 600; color: #3C4A47; text-align: center; margin-bottom: 32rpx; }
  &__input { width: 100%; height: 88rpx; background: #F4F8F8; border-radius: 20rpx; padding: 0 24rpx; font-size: 28rpx; box-sizing: border-box; }
  &__row { display: flex; gap: 24rpx; margin-top: 24rpx; }
  &__field { flex: 1; }
  &__label { font-size: 24rpx; color: #7A8B87; margin-bottom: 12rpx; display: block; }
  &__pick { height: 72rpx; line-height: 72rpx; background: #F4F8F8; border-radius: 16rpx; padding: 0 24rpx; font-size: 28rpx; color: #3C4A47; }
  &__chips { display: flex; flex-wrap: wrap; gap: 12rpx; }
  &__actions { display: flex; gap: 16rpx; margin-top: 32rpx; }
  &__btn {
    flex: 1; padding: 24rpx; text-align: center; border-radius: 20rpx; font-size: 28rpx;
    background: linear-gradient(135deg, #9DBDB3, #6E9B8F); color: #FFF;
    &--ghost { background: #F4F8F8; color: #7A8B87; }
  }
}
.chip {
  padding: 10rpx 20rpx; background: #F4F8F8; border-radius: 24rpx; font-size: 24rpx; color: #7A8B87;
  &.is-on { background: #6E9B8F; color: #FFF; }
}
</style>
