<template>
  <view class="page">
    <qx-nav-bar title="通勤管理" />
    <view class="container">
      <!-- 今日通勤预判 -->
      <view class="cm-hero">
        <view class="cm-hero__icon">🚌</view>
        <view class="cm-hero__title">今日通勤预判</view>
        <block v-if="predict.needCommute">
          <view class="cm-hero__row">
            <view class="cm-hero__col">
              <text class="cm-hero__num">{{ predict.suggestLeaveTime }}</text>
              <text class="cm-hero__lbl">建议出门</text>
            </view>
            <view class="cm-hero__col">
              <text class="cm-hero__num">{{ predict.expectedArrive }}</text>
              <text class="cm-hero__lbl">预计到达</text>
            </view>
          </view>
          <view class="cm-hero__route" v-if="predict.route">{{ predict.route.name }} · {{ COMMUTE_MODE_MAP[predict.route.mode].label }} · 约 {{ predict.route.duration }}分钟</view>
          <view class="cm-hero__warn" v-if="predict.weatherAdvice">⚠️ {{ predict.weatherAdvice }}</view>
        </block>
        <view v-else class="cm-hero__rest">今天无需通勤，享受悠闲时光 🌿</view>
      </view>

      <!-- 一键打卡通勤 -->
      <view class="cm-action" v-if="predict.needCommute">
        <view class="cm-action__btn" @tap="quickLog">✓ 一键记录今日通勤</view>
        <view class="cm-action__sub">将自动同步花费至记账模块</view>
      </view>

      <!-- 通勤路线管理 -->
      <qx-card title="通勤路线" icon="🗺️">
        <template #extra><text class="more" @tap="openRouteForm">+ 新增</text></template>
        <view class="route" v-for="r in routes" :key="r.id">
          <view class="route__icon">{{ COMMUTE_MODE_MAP[r.mode].icon }}</view>
          <view class="route__main">
            <view class="route__name">{{ r.name }}</view>
            <view class="route__meta">{{ r.from }} → {{ r.to }} · {{ r.duration }}分钟 · ¥{{ r.cost }}</view>
            <view class="route__tag" v-if="r.isWorkday">工作日固定</view>
          </view>
          <view class="route__del" @tap="delRoute(r.id)">✕</view>
        </view>
        <qx-empty v-if="routes.length === 0" icon="🗺️" text="还没有路线" subText="添加常用通勤路线，开启智能提醒" />
      </qx-card>

      <!-- 碎片时间推荐 -->
      <qx-card title="通勤碎片任务推荐" icon="⏳">
        <view class="frag">
          <view class="frag__icon">{{ fragTask.icon }}</view>
          <view class="frag__main">
            <view class="frag__title">{{ fragTask.task }}</view>
            <view class="frag__reason">{{ fragTask.reason }}</view>
          </view>
          <view class="frag__go" @tap="goFragment">去做 ›</view>
        </view>
      </qx-card>

      <!-- 月度通勤统计 -->
      <qx-card title="本月通勤统计" icon="📊">
        <view class="cm-stat">
          <view class="cm-stat__item">
            <text class="cm-stat__num">{{ monthStat.totalTimes }}</text>
            <text class="cm-stat__lbl">通勤次数</text>
          </view>
          <view class="cm-stat__item">
            <text class="cm-stat__num">{{ monthStat.totalCost }}</text>
            <text class="cm-stat__lbl">交通花费</text>
          </view>
          <view class="cm-stat__item">
            <text class="cm-stat__num">{{ monthStat.avgDuration }}</text>
            <text class="cm-stat__lbl">平均时长</text>
          </view>
          <view class="cm-stat__item">
            <text class="cm-stat__num">{{ monthStat.delayedTimes }}</text>
            <text class="cm-stat__lbl">延误次数</text>
          </view>
        </view>
      </qx-card>

      <!-- 通勤效率评级 -->
      <qx-card title="通勤效率评级" icon="🏅">
        <view class="grade">
          <view class="grade__letter" :class="'grade__letter--' + efficiency.grade">{{ efficiency.grade }}</view>
          <view class="grade__advice">{{ efficiency.advice }}</view>
        </view>
      </qx-card>

      <!-- 通勤记录 -->
      <qx-card title="近期通勤记录" icon="📋">
        <view class="rec" v-for="r in recentRecords" :key="r.id">
          <view class="rec__icon">{{ COMMUTE_MODE_MAP[r.mode].icon }}</view>
          <view class="rec__main">
            <view class="rec__title">{{ r.routeName }}</view>
            <view class="rec__meta">{{ r.date }} · {{ r.duration }}分钟 · ¥{{ r.cost }}<text v-if="r.delayed"> · 延误</text></view>
          </view>
        </view>
        <qx-empty v-if="recentRecords.length === 0" icon="🚌" text="暂无通勤记录" subText="一键打卡，自动同步记账" />
      </qx-card>

      <!-- 联动说明 -->
      <qx-card title="数据联动" icon="🔗">
        <view class="link-item">· 通勤花费自动同步至「记账」交通分类</view>
        <view class="link-item">· 通勤数据纳入「月度复盘」通勤维度</view>
        <view class="link-item">· 通勤时长智能匹配「碎片时间」任务</view>
        <view class="link-item">· 恶劣天气动态微调出门时间与全日日程</view>
      </qx-card>
    </view>

    <!-- 路线表单 -->
    <view class="mask" v-if="showForm" @tap="showForm = false"></view>
    <view class="form" v-if="showForm">
      <view class="form__title">添加通勤路线</view>
      <input class="form__input" v-model="routeForm.name" placeholder="路线名称，如：家→公司" />
      <view class="form__row">
        <input class="form__input" v-model="routeForm.from" placeholder="出发地" />
        <input class="form__input" v-model="routeForm.to" placeholder="目的地" />
      </view>
      <view class="form__label">交通方式</view>
      <view class="form__chips">
        <text class="chip" v-for="m in modes" :key="m.k" :class="{ 'is-on': routeForm.mode === m.k }" @tap="routeForm.mode = m.k">{{ m.icon }} {{ m.label }}</text>
      </view>
      <view class="form__row">
        <view class="form__field">
          <text class="form__label">时长（分钟）</text>
          <input class="form__input" type="number" v-model="routeForm.durationStr" placeholder="45" />
        </view>
        <view class="form__field">
          <text class="form__label">花费（元）</text>
          <input class="form__input" type="digit" v-model="routeForm.costStr" placeholder="6" />
        </view>
      </view>
      <view class="form__label">提醒提前分钟</view>
      <view class="form__chips">
        <text class="chip" v-for="n in [15,30,45,60]" :key="n" :class="{ 'is-on': routeForm.remindOffset === n }" @tap="routeForm.remindOffset = n">{{ n }}分钟</text>
      </view>
      <view class="form__row">
        <view class="form__field">
          <text class="form__label">是否工作日固定</text>
          <view class="form__chips">
            <text class="chip" :class="{ 'is-on': routeForm.isWorkday }" @tap="routeForm.isWorkday = true">是</text>
            <text class="chip" :class="{ 'is-on': !routeForm.isWorkday }" @tap="routeForm.isWorkday = false">否</text>
          </view>
        </view>
      </view>
      <view class="form__actions">
        <view class="form__btn form__btn--ghost" @tap="showForm = false">取消</view>
        <view class="form__btn" @tap="saveRoute">保存</view>
      </view>
    </view>
    <qx-ai-fab />
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { commuteRouteRepo, commuteRecordRepo } from '@/store/repositories'
import { predictCommute, logCommute, commuteMonthlyStat, commuteEfficiencyGrade, commuteFragmentTask } from '@/algorithms/commute'
import { bus, EVENTS } from '@/utils/bus'
import { formatDate } from '@/utils/date'
import { COMMUTE_MODE_MAP } from '@/constants'
import type { CommuteRoute, CommuteMode } from '@/types'

const today = formatDate()
const routes = ref<CommuteRoute[]>([])
const records = ref<any[]>([])
const showForm = ref(false)

const routeForm = ref({
  name: '', from: '', to: '', mode: 'subway' as CommuteMode,
  durationStr: '', costStr: '', remindOffset: 30, isWorkday: true
})

const modes = Object.entries(COMMUTE_MODE_MAP).map(([k, v]) => ({ k: k as CommuteMode, label: v.label, icon: v.icon }))

const predict = computed(() => predictCommute(today))
const monthStat = computed(() => commuteMonthlyStat(today.slice(0, 7)))
const efficiency = computed(() => commuteEfficiencyGrade(monthStat.value))
const recentRecords = computed(() => [...records.value].sort((a, b) => b.createdAt - a.createdAt).slice(0, 10))

const fragTask = computed(() => {
  const dur = predict.value.route?.duration || 30
  const t = commuteFragmentTask(dur)
  const iconMap: Record<string, string> = { '冥想': '🧘', '背单词': '🔤', '听书/阅读': '📖', '规划/复盘': '📋' }
  return { task: t.task, reason: t.reason, icon: iconMap[t.task] || '⏳' }
})

const refresh = () => {
  routes.value = commuteRouteRepo.all()
  records.value = commuteRecordRepo.all()
}
onMounted(() => { refresh(); bus.on(EVENTS.COMMUTE_CHANGE, refresh); bus.on(EVENTS.COMMUTE_RECORD_CHANGE, refresh) })
onShow(refresh)

const openRouteForm = () => {
  routeForm.value = { name: '', from: '', to: '', mode: 'subway', durationStr: '', costStr: '', remindOffset: 30, isWorkday: true }
  showForm.value = true
}

const saveRoute = () => {
  if (!routeForm.value.name.trim()) { uni.showToast({ title: '请输入名称', icon: 'none' }); return }
  commuteRouteRepo.add({
    name: routeForm.value.name, from: routeForm.value.from, to: routeForm.value.to,
    mode: routeForm.value.mode, duration: parseInt(routeForm.value.durationStr) || 30,
    distance: 0, cost: parseFloat(routeForm.value.costStr) || 0,
    isWorkday: routeForm.value.isWorkday, remindOffset: routeForm.value.remindOffset
  })
  uni.showToast({ title: '路线已添加', icon: 'success' })
  showForm.value = false
  refresh()
}

const delRoute = (id: string) => { commuteRouteRepo.remove(id); refresh() }

const quickLog = () => {
  if (!predict.value.route) return
  logCommute({ routeId: predict.value.route.id, date: today })
  uni.showToast({ title: '已记录并同步记账', icon: 'success' })
  refresh()
}

const goFragment = () => uni.navigateTo({ url: '/pages/fragment/fragment' })
</script>

<style lang="scss" scoped>
.page { min-height: 100vh; padding-bottom: 200rpx; }
.container { padding: 0 32rpx 32rpx; }

.cm-hero {
  background: linear-gradient(135deg, #8DA9C4, #6E9B8F); border-radius: 28rpx; padding: 32rpx; margin-bottom: 24rpx; color: #FFF; text-align: center;
  &__icon { font-size: 64rpx; }
  &__title { font-size: 26rpx; opacity: 0.9; margin: 8rpx 0 20rpx; }
  &__row { display: flex; justify-content: space-around; }
  &__col { display: flex; flex-direction: column; align-items: center; }
  &__num { font-size: 48rpx; font-weight: 700; }
  &__lbl { font-size: 22rpx; opacity: 0.9; margin-top: 4rpx; }
  &__route { font-size: 24rpx; opacity: 0.95; margin-top: 20rpx; }
  &__warn { font-size: 22rpx; background: rgba(255,255,255,0.2); padding: 12rpx 20rpx; border-radius: 16rpx; margin-top: 16rpx; }
  &__rest { font-size: 28rpx; opacity: 0.95; padding: 24rpx 0; }
}

.cm-action { text-align: center; margin-bottom: 24rpx;
  &__btn { padding: 24rpx; background: linear-gradient(135deg, #9DBDB3, #6E9B8F); color: #FFF; border-radius: 20rpx; font-size: 28rpx; }
  &__sub { font-size: 22rpx; color: #7A8B87; margin-top: 12rpx; }
}

.more { font-size: 24rpx; color: #6E9B8F; }
.route { display: flex; align-items: center; padding: 16rpx 0; border-bottom: 1rpx solid #F0F4F4; &:last-child { border-bottom: none; }
  &__icon { width: 64rpx; height: 64rpx; border-radius: 16rpx; background: #E8F0ED; display: flex; align-items: center; justify-content: center; font-size: 32rpx; }
  &__main { flex: 1; margin-left: 16rpx; }
  &__name { font-size: 28rpx; color: #3C4A47; font-weight: 500; }
  &__meta { font-size: 22rpx; color: #7A8B87; margin-top: 4rpx; }
  &__tag { display: inline-block; font-size: 20rpx; color: #6E9B8F; background: #E8F0ED; padding: 4rpx 12rpx; border-radius: 12rpx; margin-top: 6rpx; }
  &__del { color: #D98C7F; padding: 12rpx; }
}

.frag { display: flex; align-items: center; gap: 16rpx;
  &__icon { width: 72rpx; height: 72rpx; border-radius: 50%; background: #F0E8F4; display: flex; align-items: center; justify-content: center; font-size: 36rpx; }
  &__main { flex: 1; }
  &__title { font-size: 28rpx; color: #3C4A47; font-weight: 500; }
  &__reason { font-size: 22rpx; color: #7A8B87; margin-top: 4rpx; line-height: 1.5; }
  &__go { font-size: 24rpx; color: #6E9B8F; padding: 12rpx; }
}

.cm-stat { display: flex; justify-content: space-around;
  &__item { display: flex; flex-direction: column; align-items: center; }
  &__num { font-size: 36rpx; font-weight: 600; color: #3C4A47; }
  &__lbl { font-size: 22rpx; color: #7A8B87; margin-top: 4rpx; }
}

.grade { display: flex; align-items: center; gap: 24rpx;
  &__letter { width: 96rpx; height: 96rpx; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 48rpx; font-weight: 700; color: #FFF;
    &--S { background: #7FB069; } &--A { background: #9DBDB3; } &--B { background: #8DA9C4; } &--C { background: #E6A87D; } &--D { background: #D98C7F; }
  }
  &__advice { flex: 1; font-size: 26rpx; color: #3C4A47; line-height: 1.6; }
}

.rec { display: flex; align-items: center; padding: 16rpx 0; border-bottom: 1rpx solid #F0F4F4; &:last-child { border-bottom: none; }
  &__icon { width: 56rpx; height: 56rpx; border-radius: 50%; background: #E8F0ED; display: flex; align-items: center; justify-content: center; font-size: 28rpx; }
  &__main { flex: 1; margin-left: 16rpx; }
  &__title { font-size: 28rpx; color: #3C4A47; }
  &__meta { font-size: 22rpx; color: #7A8B87; margin-top: 4rpx; }
}

.link-item { font-size: 24rpx; color: #7A8B87; padding: 8rpx 0; }

.mask { position: fixed; inset: 0; background: rgba(60, 74, 71, 0.4); z-index: 100; }
.form {
  position: fixed; left: 0; right: 0; bottom: 0; background: #FFF;
  border-radius: 40rpx 40rpx 0 0; padding: 40rpx 32rpx; padding-bottom: calc(env(safe-area-inset-bottom) + 40rpx); z-index: 101;
  max-height: 85vh; overflow-y: auto;
  &__title { font-size: 34rpx; font-weight: 600; color: #3C4A47; text-align: center; margin-bottom: 24rpx; }
  &__input { width: 100%; height: 72rpx; background: #F4F8F8; border-radius: 16rpx; padding: 0 24rpx; font-size: 28rpx; box-sizing: border-box; }
  &__row { display: flex; gap: 16rpx; margin-top: 16rpx; }
  &__field { flex: 1; }
  &__label { font-size: 24rpx; color: #7A8B87; margin: 20rpx 0 12rpx; display: block; }
  &__chips { display: flex; flex-wrap: wrap; gap: 12rpx; }
  &__actions { display: flex; gap: 16rpx; margin-top: 32rpx; }
  &__btn { flex: 1; padding: 24rpx; text-align: center; border-radius: 20rpx; font-size: 28rpx; background: linear-gradient(135deg, #9DBDB3, #6E9B8F); color: #FFF; &--ghost { background: #F4F8F8; color: #7A8B87; } }
}
.chip { padding: 10rpx 20rpx; background: #F4F8F8; border-radius: 24rpx; font-size: 24rpx; color: #7A8B87; &.is-on { background: #6E9B8F; color: #FFF; } }
</style>
