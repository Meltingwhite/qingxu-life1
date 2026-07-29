<template>
  <view class="page">
    <qx-nav-bar title="极简记账" />
    <view class="container">
      <!-- 月度概览 -->
      <view class="acc-hero">
        <view class="acc-hero__month" @tap="switchMonth">{{ displayMonth }} ›</view>
        <view class="acc-hero__balance">
          <text class="acc-hero__bal-lbl">本月结余</text>
          <text class="acc-hero__bal-num" :class="{ 'is-negative': monthStat.balance < 0 }">
            ¥{{ monthStat.balance.toFixed(2) }}
          </text>
        </view>
        <view class="acc-hero__row">
          <view class="acc-hero__col">
            <text class="acc-hero__col-lbl">收入</text>
            <text class="acc-hero__col-num acc-hero__col-num--in">+{{ monthStat.totalIncome.toFixed(2) }}</text>
          </view>
          <view class="acc-hero__col">
            <text class="acc-hero__col-lbl">支出</text>
            <text class="acc-hero__col-num acc-hero__col-num--out">-{{ monthStat.totalExpense.toFixed(2) }}</text>
          </view>
        </view>
      </view>

      <!-- 快速录入 -->
      <qx-card title="快速记账" icon="✏️">
        <view class="acc-type">
          <text class="acc-type__btn" :class="{ 'is-on': form.type === 'expense' }" @tap="form.type = 'expense'">支出</text>
          <text class="acc-type__btn" :class="{ 'is-on': form.type === 'income' }" @tap="form.type = 'income'">收入</text>
        </view>
        <input class="acc-amount" v-model="form.amountStr" type="digit" placeholder="0.00" />
        <view class="acc-cats">
          <view
            class="acc-cat"
            v-for="c in catList"
            :key="c.k"
            :class="{ 'is-on': form.category === c.k }"
            @tap="form.category = c.k"
          >
            <text class="acc-cat__icon">{{ c.icon }}</text>
            <text class="acc-cat__lbl">{{ c.label }}</text>
          </view>
        </view>
        <input class="acc-desc" v-model="form.desc" placeholder="备注（可选）" />
        <view class="acc-submit" @tap="save">记一笔</view>
      </qx-card>

      <!-- 分类占比 -->
      <qx-card title="本月消费分类" icon="🥧">
        <view class="acc-pie">
          <view class="acc-pie__item" v-for="c in categoryStats" :key="c.k">
            <view class="acc-pie__head">
              <text class="acc-pie__icon">{{ c.icon }}</text>
              <text class="acc-pie__lbl">{{ c.label }}</text>
              <text class="acc-pie__amt">¥{{ c.amount.toFixed(2) }}</text>
            </view>
            <view class="acc-pie__bar">
              <view class="acc-pie__fill" :style="{ width: c.percent + '%', background: c.color }"></view>
            </view>
          </view>
        </view>
      </qx-card>

      <!-- 消费复盘 -->
      <qx-card title="AI 消费复盘" icon="🤖" v-if="monthStat.totalExpense > 0">
        <view class="acc-review">
          <view class="acc-review__row" v-if="monthStat.invalidExpense > 0">
            <text class="acc-review__lbl">无效消费</text>
            <text class="acc-review__val">¥{{ monthStat.invalidExpense.toFixed(2) }}（{{ invalidRate }}%）</text>
          </view>
          <view class="acc-review__advice">{{ reviewAdvice }}</view>
        </view>
      </qx-card>

      <!-- 近期账单 -->
      <qx-card title="近期账单" icon="📋">
        <view class="bill" v-for="b in recentBills" :key="b.id">
          <view class="bill__icon" :style="{ background: ACCOUNT_CATEGORY_MAP[b.category].color + '22' }">
            {{ ACCOUNT_CATEGORY_MAP[b.category].icon }}
          </view>
          <view class="bill__main">
            <view class="bill__title">{{ b.desc || ACCOUNT_CATEGORY_MAP[b.category].label }}<text class="bill__src" v-if="b.source !== 'manual'"> · {{ b.source === 'commute' ? '通勤同步' : '饮食同步' }}</text></view>
            <view class="bill__date">{{ b.date }}</view>
          </view>
          <view class="bill__amt" :class="{ 'is-in': b.type === 'income' }">
            {{ b.type === 'income' ? '+' : '-' }}{{ b.amount.toFixed(2) }}
          </view>
        </view>
        <qx-empty v-if="recentBills.length === 0" icon="💰" text="暂无账单" subText="记下每一笔，看见钱去哪了" />
      </qx-card>

      <!-- 联动说明 -->
      <qx-card title="数据联动" icon="🔗">
        <view class="link-item">· 通勤花费自动同步至本模块（交通分类）</view>
        <view class="link-item">· 消费数据纳入「月度复盘」消费维度</view>
        <view class="link-item">· 无效消费（娱乐/其他大额）智能识别</view>
      </qx-card>
    </view>
    <qx-ai-fab />
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { accountRepo } from '@/store/repositories'
import { bus, EVENTS } from '@/utils/bus'
import { formatDate } from '@/utils/date'
import { ACCOUNT_CATEGORY_MAP } from '@/constants'
import type { AccountRecord, AccountType, AccountCategory } from '@/types'

const today = formatDate()
const displayMonth = ref(today.slice(0, 7))
const records = ref<AccountRecord[]>([])

const form = ref({
  type: 'expense' as AccountType,
  amountStr: '',
  category: 'food' as AccountCategory,
  desc: ''
})

const catList = Object.entries(ACCOUNT_CATEGORY_MAP).map(([k, v]) => ({ k: k as AccountCategory, label: v.label, icon: v.icon, color: v.color }))

const monthStat = computed(() => {
  const monthRecords = records.value.filter((r) => r.date.startsWith(displayMonth.value))
  const totalIncome = monthRecords.filter((r) => r.type === 'income').reduce((s, r) => s + r.amount, 0)
  const totalExpense = monthRecords.filter((r) => r.type === 'expense').reduce((s, r) => s + r.amount, 0)
  const invalidExpense = monthRecords.filter((r) => r.type === 'expense' && (r.category === 'fun' || r.category === 'other') && r.amount > 200).reduce((s, r) => s + r.amount, 0)
  return { totalIncome, totalExpense, balance: totalIncome - totalExpense, invalidExpense }
})

const invalidRate = computed(() => monthStat.value.totalExpense > 0 ? ((monthStat.value.invalidExpense / monthStat.value.totalExpense) * 100).toFixed(1) : '0')

const categoryStats = computed(() => {
  const monthRecords = records.value.filter((r) => r.date.startsWith(displayMonth.value) && r.type === 'expense')
  const byCat: Record<string, number> = {}
  monthRecords.forEach((r) => { byCat[r.category] = (byCat[r.category] || 0) + r.amount })
  const total = Object.values(byCat).reduce((a, b) => a + b, 0) || 1
  return Object.entries(byCat).map(([k, amount]) => ({
    k, amount,
    label: ACCOUNT_CATEGORY_MAP[k as AccountCategory].label,
    icon: ACCOUNT_CATEGORY_MAP[k as AccountCategory].icon,
    color: ACCOUNT_CATEGORY_MAP[k as AccountCategory].color,
    percent: Math.round((amount / total) * 100)
  })).sort((a, b) => b.amount - a.amount)
})

const recentBills = computed(() => [...records.value].sort((a, b) => b.createdAt - a.createdAt).slice(0, 20))

const reviewAdvice = computed(() => {
  const rate = parseFloat(invalidRate.value)
  const top = categoryStats.value[0]
  if (rate > 20) return `无效消费占比 ${rate}%，建议下月娱乐类支出设定预算上限。`
  if (top && top.k === 'food' && top.percent > 50) return `饮食占比 ${top.percent}%，可考虑增加自己做饭的频率。`
  if (top && top.k === 'transport' && top.percent > 30) return `交通占比 ${top.percent}%，可关注通勤路线优化。`
  if (monthStat.value.balance < 0) return '本月支出超过收入，建议梳理必要与非必要开支。'
  return '消费结构合理，保持有意识的消费习惯。'
})

const refresh = () => { records.value = accountRepo.all() }
onMounted(() => { refresh(); bus.on(EVENTS.ACCOUNT_CHANGE, refresh) })
onShow(refresh)

const switchMonth = () => {
  // 简化：在最近 6 个月间切换
  const [y, m] = displayMonth.value.split('-').map(Number)
  const cur = new Date(y, m - 1)
  cur.setMonth(cur.getMonth() - 1)
  displayMonth.value = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}`
}

const save = () => {
  const amount = parseFloat(form.value.amountStr)
  if (!amount || amount <= 0) { uni.showToast({ title: '请输入金额', icon: 'none' }); return }
  accountRepo.add({
    type: form.value.type, amount,
    category: form.value.category,
    desc: form.value.desc,
    date: today, source: 'manual'
  })
  uni.showToast({ title: '已记录', icon: 'success' })
  form.value.amountStr = ''
  form.value.desc = ''
  refresh()
}
</script>

<style lang="scss" scoped>
.page { min-height: 100vh; padding-bottom: 200rpx; }
.container { padding: 0 32rpx 32rpx; }

.acc-hero {
  background: linear-gradient(135deg, #9DBDB3, #6E9B8F); border-radius: 28rpx;
  padding: 32rpx; margin-bottom: 24rpx; color: #FFF;
  &__month { font-size: 26rpx; opacity: 0.9; }
  &__balance { margin: 16rpx 0; }
  &__bal-lbl { font-size: 24rpx; opacity: 0.9; }
  &__bal-num { font-size: 60rpx; font-weight: 700; display: block; &.is-negative { color: #FFE0DC; } }
  &__row { display: flex; gap: 32rpx; }
  &__col { display: flex; flex-direction: column; }
  &__col-lbl { font-size: 22rpx; opacity: 0.9; }
  &__col-num { font-size: 32rpx; font-weight: 600; margin-top: 4rpx; &--in { color: #E8F0ED; } &--out { color: #FFF; } }
}

.acc-type { display: flex; gap: 16rpx; margin-bottom: 20rpx;
  &__btn {
    flex: 1; text-align: center; padding: 16rpx; background: #F4F8F8; border-radius: 16rpx; font-size: 28rpx; color: #7A8B87;
    &.is-on { background: #6E9B8F; color: #FFF; }
  }
}
.acc-amount {
  width: 100%; height: 96rpx; background: #F4F8F8; border-radius: 20rpx;
  padding: 0 24rpx; font-size: 48rpx; font-weight: 600; color: #3C4A47; box-sizing: border-box; margin-bottom: 20rpx;
}
.acc-cats { display: flex; flex-wrap: wrap; gap: 16rpx; margin-bottom: 20rpx; }
.acc-cat {
  width: calc(20% - 16rpx); display: flex; flex-direction: column; align-items: center; padding: 16rpx 0;
  background: #F4F8F8; border-radius: 16rpx;
  &.is-on { background: #E8F0ED; }
  &__icon { font-size: 36rpx; }
  &__lbl { font-size: 20rpx; color: #7A8B87; margin-top: 4rpx; }
}
.acc-desc {
  width: 100%; height: 72rpx; background: #F4F8F8; border-radius: 16rpx; padding: 0 24rpx; font-size: 26rpx; box-sizing: border-box; margin-bottom: 20rpx;
}
.acc-submit {
  padding: 24rpx; text-align: center; background: linear-gradient(135deg, #9DBDB3, #6E9B8F);
  color: #FFF; border-radius: 20rpx; font-size: 28rpx;
}

.acc-pie__item { margin-bottom: 20rpx; }
.acc-pie__head { display: flex; align-items: center; gap: 12rpx; margin-bottom: 8rpx; }
.acc-pie__icon { font-size: 28rpx; }
.acc-pie__lbl { font-size: 26rpx; color: #3C4A47; flex: 1; }
.acc-pie__amt { font-size: 28rpx; font-weight: 600; color: #3C4A47; }
.acc-pie__bar { height: 12rpx; background: #F4F8F8; border-radius: 6rpx; }
.acc-pie__fill { height: 100%; border-radius: 6rpx; transition: width 0.3s; }

.acc-review {
  &__row { display: flex; justify-content: space-between; padding: 8rpx 0; }
  &__lbl { font-size: 26rpx; color: #7A8B87; }
  &__val { font-size: 26rpx; color: #D98C7F; font-weight: 500; }
  &__advice { font-size: 26rpx; color: #3C4A47; line-height: 1.7; margin-top: 12rpx; }
}

.bill {
  display: flex; align-items: center; padding: 20rpx 0; border-bottom: 1rpx solid #F0F4F4;
  &:last-child { border-bottom: none; }
  &__icon { width: 72rpx; height: 72rpx; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 32rpx; }
  &__main { flex: 1; margin-left: 20rpx; }
  &__title { font-size: 28rpx; color: #3C4A47; }
  &__src { font-size: 20rpx; color: #6E9B8F; }
  &__date { font-size: 22rpx; color: #B0BFBB; margin-top: 4rpx; }
  &__amt { font-size: 30rpx; font-weight: 600; color: #3C4A47; &.is-in { color: #7FB069; } }
}

.link-item { font-size: 24rpx; color: #7A8B87; padding: 8rpx 0; }
</style>
