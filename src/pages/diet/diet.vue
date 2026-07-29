<template>
  <view class="page">
    <qx-nav-bar title="饮食健康" />
    <view class="container">
      <!-- 今日热量概览 -->
      <view class="diet-hero">
        <view class="diet-hero__ring">
          <view class="diet-hero__ring-inner">
            <text class="diet-hero__num">{{ stat.totalCalories }}</text>
            <text class="diet-hero__lbl">/ {{ stat.targetCalories }} kcal</text>
          </view>
        </view>
        <view class="diet-hero__info">
          <view class="diet-hero__score">健康评分 {{ stat.healthScore }}</view>
          <view class="diet-hero__diff" :class="{ 'is-over': stat.calorieDiff > 0 }">
            {{ stat.calorieDiff > 0 ? '超出' : '剩余' }} {{ Math.abs(stat.calorieDiff) }} kcal
          </view>
          <view class="diet-hero__macro">
            <text>碳水 {{ stat.totalCarb }}g</text>
            <text>蛋白 {{ stat.totalProtein }}g</text>
            <text>脂肪 {{ stat.totalFat }}g</text>
          </view>
        </view>
      </view>

      <!-- 热量缺口闭环（联动运动） -->
      <qx-card title="饮食-运动热量闭环" icon="🔥">
        <view class="gap-row">
          <view class="gap-col">
            <text class="gap-val">{{ gap.intake }}</text>
            <text class="gap-lbl">摄入</text>
          </view>
          <text class="gap-op">−</text>
          <view class="gap-col">
            <text class="gap-val">{{ gap.burn }}</text>
            <text class="gap-lbl">运动消耗</text>
          </view>
          <text class="gap-op">=</text>
          <view class="gap-col">
            <text class="gap-val" :class="gap.status">{{ gap.gap > 0 ? '+' : '' }}{{ gap.gap }}</text>
            <text class="gap-lbl">热量缺口</text>
          </view>
        </view>
        <view class="gap-advice">{{ gap.advice }}</view>
      </qx-card>

      <!-- 三餐记录 -->
      <view class="meal" v-for="m in meals" :key="m.key">
        <view class="meal__head">
          <view>
            <text class="meal__title">{{ m.label }}</text>
            <text class="meal__cal">{{ mealCalories(m.key) }} kcal · {{ mealCount(m.key) }} 项</text>
          </view>
          <view class="meal__add" @tap="openForm(m.key)">+ 记录</view>
        </view>
        <view class="meal__list">
          <view class="food" v-for="f in mealFoods(m.key)" :key="f.id">
            <view class="food__icon">🍽️</view>
            <view class="food__main">
              <view class="food__name">{{ f.foodName }}<text class="food__photo" v-if="f.fromPhoto">📷</text></view>
              <view class="food__meta">{{ f.portion }}g · {{ f.calories }} kcal</view>
            </view>
            <view class="food__del" @tap="delFood(f.id)">✕</view>
          </view>
          <view class="meal__empty" v-if="mealCount(m.key) === 0">还没记录，点击右上角添加</view>
        </view>
      </view>

      <!-- 饮水打卡 -->
      <qx-card title="饮水打卡" icon="💧">
        <view class="water">
          <view class="water__progress">
            <view class="water__fill" :style="{ width: (water.amount / water.target * 100) + '%' }"></view>
          </view>
          <view class="water__row">
            <text class="water__txt">{{ water.amount }} / {{ water.target }} ml</text>
            <view class="water__btns">
              <text class="water__btn" @tap="addWater(200)">+200</text>
              <text class="water__btn" @tap="addWater(300)">+300</text>
              <text class="water__btn" @tap="addWater(500)">+500</text>
            </view>
          </view>
        </view>
      </qx-card>

      <!-- AI 食谱推荐 -->
      <qx-card title="AI 食谱推荐" icon="🥗">
        <view class="rec" v-for="(r, i) in recipes" :key="i">· {{ r }}</view>
      </qx-card>

      <!-- 饮食避雷清单 -->
      <qx-card title="饮食避雷清单" icon="⚠️">
        <view class="avoid">
          <text class="avoid__tag" v-for="a in avoidList" :key="a">{{ a }}</text>
          <text class="avoid__empty" v-if="avoidList.length === 0">当前目标暂无避雷项，均衡饮食即可</text>
        </view>
      </qx-card>

      <!-- 身材目标设置 -->
      <qx-card title="身材目标" icon="🎯" tap @tap="openTargetForm">
        <template #extra><text class="more">编辑 ›</text></template>
        <view class="target">
          <view class="target__row">
            <text class="target__lbl">目标</text>
            <text class="target__val">{{ goalLabel }}</text>
          </view>
          <view class="target__row">
            <text class="target__lbl">身高/体重</text>
            <text class="target__val">{{ target?.height }}cm / {{ target?.weight }}kg</text>
          </view>
          <view class="target__row">
            <text class="target__lbl">每日热量</text>
            <text class="target__val">{{ target?.targetCalories }} kcal</text>
          </view>
        </view>
      </qx-card>

      <!-- 营养雷达 -->
      <qx-card title="今日营养分析" icon="📊">
        <view class="nutri">
          <view class="nutri__item">
            <text class="nutri__lbl">碳水</text>
            <view class="nutri__bar"><view class="nutri__fill" :style="macroStyle('carb')"></view></view>
            <text class="nutri__pct">{{ macroPct('carb') }}%</text>
          </view>
          <view class="nutri__item">
            <text class="nutri__lbl">蛋白质</text>
            <view class="nutri__bar"><view class="nutri__fill" :style="macroStyle('protein')"></view></view>
            <text class="nutri__pct">{{ macroPct('protein') }}%</text>
          </view>
          <view class="nutri__item">
            <text class="nutri__lbl">脂肪</text>
            <view class="nutri__bar"><view class="nutri__fill" :style="macroStyle('fat')"></view></view>
            <text class="nutri__pct">{{ macroPct('fat') }}%</text>
          </view>
        </view>
      </qx-card>

      <!-- 联动说明 -->
      <qx-card title="数据联动" icon="🔗">
        <view class="link-item">· 饮食摄入与「运动消耗」双向计算热量缺口</view>
        <view class="link-item">· 饮食数据纳入「月度复盘」饮食维度评分</view>
        <view class="link-item">· 根据作息规律动态调整饮食推荐强度</view>
      </qx-card>
    </view>

    <!-- 添加饮食表单 -->
    <view class="mask" v-if="showForm" @tap="showForm = false"></view>
    <view class="form" v-if="showForm">
      <view class="form__title">记录{{ curMealLabel }}</view>
      <view class="form__search">
        <input class="form__search-input" v-model="searchKey" placeholder="搜索食物名称" @input="onSearch" />
      </view>
      <scroll-view class="form__list" scroll-y>
        <view class="form__food" v-for="f in searchResults" :key="f.id" @tap="selectFood(f)">
          <text class="form__food-name">{{ f.name }}</text>
          <text class="form__food-cal">{{ f.calories }} kcal/100g</text>
        </view>
        <view class="form__food form__food--custom" @tap="selectCustom">
          <text class="form__food-name">+ 自定义食物</text>
        </view>
      </scroll-view>
      <view v-if="selectedFood">
        <view class="form__row">
          <text class="form__label">份量</text>
          <view class="form__chips">
            <text class="chip" v-for="p in portions" :key="p" :class="{ 'is-on': form.portion === p }" @tap="form.portion = p">{{ p }}g</text>
          </view>
        </view>
        <view class="form__row">
          <text class="form__label">拍照识别</text>
          <view class="form__chips">
            <text class="chip" @tap="takePhoto">📷 拍照识物</text>
          </view>
        </view>
        <view class="form__preview" v-if="form.photoPath">已识别：{{ selectedFood.name }} (模拟)</view>
        <view class="form__actions">
          <view class="form__btn form__btn--ghost" @tap="showForm = false">取消</view>
          <view class="form__btn" @tap="submit">确认添加</view>
        </view>
      </view>
    </view>

    <!-- 目标设置表单 -->
    <view class="mask" v-if="showTarget" @tap="showTarget = false"></view>
    <view class="form" v-if="showTarget">
      <view class="form__title">设置身材目标</view>
      <view class="form__label">目标类型</view>
      <view class="form__chips">
        <text class="chip" v-for="g in goals" :key="g.k" :class="{ 'is-on': targetForm.goal === g.k }" @tap="targetForm.goal = g.k">{{ g.label }}</text>
      </view>
      <view class="form__row">
        <view class="form__field">
          <text class="form__label">身高 cm</text>
          <input class="form__input" type="number" v-model="targetForm.height" />
        </view>
        <view class="form__field">
          <text class="form__label">体重 kg</text>
          <input class="form__input" type="number" v-model="targetForm.weight" />
        </view>
      </view>
      <view class="form__row">
        <view class="form__field">
          <text class="form__label">年龄</text>
          <input class="form__input" type="number" v-model="targetForm.age" />
        </view>
        <view class="form__field">
          <text class="form__label">性别</text>
          <view class="form__chips">
            <text class="chip" :class="{ 'is-on': targetForm.gender === 'male' }" @tap="targetForm.gender = 'male'">男</text>
            <text class="chip" :class="{ 'is-on': targetForm.gender === 'female' }" @tap="targetForm.gender = 'female'">女</text>
          </view>
        </view>
      </view>
      <view class="form__actions">
        <view class="form__btn form__btn--ghost" @tap="showTarget = false">取消</view>
        <view class="form__btn" @tap="saveTarget">保存</view>
      </view>
    </view>
    <qx-ai-fab />
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { dietRepo, dietTargetStore, waterStore } from '@/store/repositories'
import { dietDailyStat, calorieGap, recommendRecipe, dietAvoidList, calcFoodNutrition, calcTargetCalories } from '@/algorithms/calorie'
import { bus, EVENTS } from '@/utils/bus'
import { formatDate } from '@/utils/date'
import { FOOD_DATABASE, DIET_GOAL_MAP } from '@/constants'
import type { MealType, DietRecord, DietTarget, DietGoal, FoodItem } from '@/types'

const today = formatDate()
const records = ref<DietRecord[]>([])
const target = ref<DietTarget | null>(null)
const water = ref(waterStore.getByDate(today))

const showForm = ref(false)
const showTarget = ref(false)
const curMeal = ref<MealType>('breakfast')
const searchKey = ref('')
const searchResults = ref<FoodItem[]>([])
const selectedFood = ref<FoodItem | null>(null)

const form = ref({ portion: 100, photoPath: '' })
const targetForm = ref({ goal: 'lose' as DietGoal, height: 170, weight: 65, age: 28, gender: 'male' as 'male' | 'female' })

const meals = [
  { key: 'breakfast' as MealType, label: '早餐' },
  { key: 'lunch' as MealType, label: '午餐' },
  { key: 'dinner' as MealType, label: '晚餐' },
  { key: 'snack' as MealType, label: '加餐' }
]
const goals = Object.entries(DIET_GOAL_MAP).map(([k, v]) => ({ k: k as DietGoal, label: v.label }))
const portions = [50, 100, 150, 200, 300]

const stat = computed(() => dietDailyStat(today))
const gap = computed(() => calorieGap(today))
const recipes = computed(() => recommendRecipe(today))
const avoidList = computed(() => dietAvoidList())
const goalLabel = computed(() => target.value ? DIET_GOAL_MAP[target.value.goal].label : '未设置')
const curMealLabel = computed(() => meals.find((m) => m.key === curMeal.value)?.label || '')

const mealFoods = (meal: MealType) => records.value.filter((r) => r.meal === meal && r.date === today)
const mealCalories = (meal: MealType) => mealFoods(meal).reduce((s, r) => s + r.calories, 0)
const mealCount = (meal: MealType) => mealFoods(meal).length

const macroStyle = (k: 'carb' | 'protein' | 'fat') => {
  const pct = macroPct(k)
  return `width:${pct}%;background:${k === 'carb' ? '#E6A87D' : k === 'protein' ? '#7FB069' : '#E6C87D'}`
}
const macroPct = (k: 'carb' | 'protein' | 'fat') => {
  const ratio = target.value?.macroRatio[k] || 0.3
  const actual = k === 'carb' ? stat.value.totalCarb * 4 : k === 'protein' ? stat.value.totalProtein * 4 : stat.value.totalFat * 9
  const totalTarget = stat.value.targetCalories * ratio
  return totalTarget > 0 ? Math.min(100, Math.round(actual / totalTarget * 100)) : 0
}

const refresh = () => {
  records.value = dietRepo.find((r) => r.date === today)
  target.value = dietTargetStore.get()
  water.value = waterStore.getByDate(today)
}
onMounted(() => { refresh(); bus.on(EVENTS.DIET_CHANGE, refresh); bus.on(EVENTS.WATER_CHANGE, (w: any) => { if (w.date === today) water.value = w }) })
onShow(refresh)

const openForm = (meal: MealType) => {
  curMeal.value = meal
  selectedFood.value = null
  searchKey.value = ''
  searchResults.value = FOOD_DATABASE.slice(0, 20)
  form.value = { portion: 100, photoPath: '' }
  showForm.value = true
}

const openTargetForm = () => {
  if (target.value) {
    targetForm.value = { goal: target.value.goal, height: target.value.height, weight: target.value.weight, age: target.value.age, gender: target.value.gender }
  }
  showTarget.value = true
}

const onSearch = () => {
  if (!searchKey.value.trim()) { searchResults.value = FOOD_DATABASE.slice(0, 20); return }
  searchResults.value = FOOD_DATABASE.filter((f) => f.name.includes(searchKey.value))
}

const selectFood = (f: FoodItem) => {
  selectedFood.value = f
  form.value.portion = f.defaultPortion
}

const selectCustom = () => {
  selectedFood.value = { id: 'custom', name: searchKey.value || '自定义食物', calories: 100, carb: 15, protein: 5, fat: 3, defaultPortion: 100, category: 'other' }
  form.value.portion = 100
}

const takePhoto = () => {
  uni.chooseImage({
    count: 1,
    success: (res) => {
      form.value.photoPath = res.tempFilePaths[0]
      // 模拟 AI 拍照识别：随机匹配一个食物
      const random = FOOD_DATABASE[Math.floor(Math.random() * 15)]
      selectedFood.value = random
      form.value.portion = random.defaultPortion
      uni.showToast({ title: `AI 识别：${random.name}`, icon: 'success' })
    }
  })
}

const submit = () => {
  if (!selectedFood.value) { uni.showToast({ title: '请选择食物', icon: 'none' }); return }
  const nutrition = calcFoodNutrition(selectedFood.value.id, form.value.portion)
  const cal = nutrition?.calories ?? Math.round(selectedFood.value.calories * form.value.portion / 100)
  dietRepo.add({
    date: today, meal: curMeal.value,
    foodName: selectedFood.value.name, foodId: selectedFood.value.id === 'custom' ? undefined : selectedFood.value.id,
    portion: form.value.portion, calories: cal,
    carb: nutrition?.carb ?? Math.round(selectedFood.value.carb * form.value.portion / 100 * 10) / 10,
    protein: nutrition?.protein ?? Math.round(selectedFood.value.protein * form.value.portion / 100 * 10) / 10,
    fat: nutrition?.fat ?? Math.round(selectedFood.value.fat * form.value.portion / 100 * 10) / 10,
    fromPhoto: !!form.value.photoPath, photoPath: form.value.photoPath
  })
  uni.showToast({ title: '已记录', icon: 'success' })
  showForm.value = false
  refresh()
}

const saveTarget = () => {
  const { calories, macroRatio } = calcTargetCalories(targetForm.value as any)
  dietTargetStore.set({ ...targetForm.value, targetCalories: calories, macroRatio })
  uni.showToast({ title: '目标已更新', icon: 'success' })
  showTarget.value = false
  refresh()
}

const delFood = (id: string) => { dietRepo.remove(id); refresh() }
const addWater = (ml: number) => { water.value = waterStore.add(today, ml) }
</script>

<style lang="scss" scoped>
.page { min-height: 100vh; padding-bottom: 200rpx; }
.container { padding: 0 32rpx 32rpx; }

.diet-hero {
  display: flex; align-items: center; gap: 32rpx; background: linear-gradient(135deg, #E6A87D 0%, #D98C7F 100%);
  border-radius: 28rpx; padding: 32rpx; margin-bottom: 24rpx; color: #FFF;
  &__ring {
    width: 180rpx; height: 180rpx; border-radius: 50%;
    background: conic-gradient(#FFF 0%, #FFF var(--p, 50%), rgba(255,255,255,0.25) var(--p, 50%));
    display: flex; align-items: center; justify-content: center;
  }
  &__ring-inner { width: 140rpx; height: 140rpx; border-radius: 50%; background: #D98C7F; display: flex; flex-direction: column; align-items: center; justify-content: center; }
  &__num { font-size: 36rpx; font-weight: 700; }
  &__lbl { font-size: 20rpx; opacity: 0.9; }
  &__info { flex: 1; }
  &__score { font-size: 28rpx; font-weight: 500; }
  &__diff { font-size: 24rpx; margin-top: 8rpx; &.is-over { color: #FFE0DC; } }
  &__macro { display: flex; flex-direction: column; font-size: 22rpx; opacity: 0.9; margin-top: 8rpx; gap: 4rpx; }
}

.gap-row { display: flex; align-items: center; justify-content: space-around; padding: 16rpx 0; }
.gap-col { display: flex; flex-direction: column; align-items: center; }
.gap-val { font-size: 36rpx; font-weight: 600; color: #3C4A47; }
.gap-lbl { font-size: 22rpx; color: #7A8B87; margin-top: 4rpx; }
.gap-op { font-size: 28rpx; color: #B0BFBB; }
.gap-advice { font-size: 24rpx; color: #7A8B87; margin-top: 16rpx; line-height: 1.6; }
.deficit { color: #7FB069 !important; }
.surplus { color: #D98C7F !important; }

.meal {
  background: #FFF; border-radius: 24rpx; padding: 24rpx; margin-bottom: 20rpx;
  box-shadow: 0 8rpx 32rpx rgba(110, 155, 143, 0.08);
  &__head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16rpx; }
  &__title { font-size: 30rpx; font-weight: 600; color: #3C4A47; }
  &__cal { font-size: 22rpx; color: #7A8B87; margin-left: 12rpx; }
  &__add { font-size: 24rpx; color: #6E9B8F; background: #E8F0ED; padding: 8rpx 20rpx; border-radius: 20rpx; }
  &__empty { font-size: 24rpx; color: #B0BFBB; padding: 16rpx 0; }
}

.food {
  display: flex; align-items: center; padding: 16rpx 0; border-bottom: 1rpx solid #F0F4F4;
  &:last-child { border-bottom: none; }
  &__icon { font-size: 32rpx; margin-right: 16rpx; }
  &__main { flex: 1; }
  &__name { font-size: 28rpx; color: #3C4A47; }
  &__photo { font-size: 22rpx; margin-left: 8rpx; }
  &__meta { font-size: 22rpx; color: #7A8B87; margin-top: 4rpx; }
  &__del { color: #D98C7F; padding: 8rpx 12rpx; }
}

.water {
  &__progress { height: 24rpx; background: #F0F4F4; border-radius: 12rpx; overflow: hidden; }
  &__fill { height: 100%; background: linear-gradient(90deg, #8DA9C4, #6E9B8F); border-radius: 12rpx; transition: width 0.3s; }
  &__row { display: flex; justify-content: space-between; align-items: center; margin-top: 16rpx; }
  &__txt { font-size: 26rpx; color: #3C4A47; }
  &__btns { display: flex; gap: 12rpx; }
  &__btn { font-size: 22rpx; color: #6E9B8F; background: #E8F0ED; padding: 10rpx 20rpx; border-radius: 20rpx; }
}

.rec { font-size: 26rpx; color: #3C4A47; padding: 8rpx 0; line-height: 1.6; }
.avoid { display: flex; flex-wrap: wrap; gap: 12rpx;
  &__tag { font-size: 22rpx; color: #D98C7F; background: #FDF0EE; padding: 8rpx 16rpx; border-radius: 16rpx; }
  &__empty { font-size: 24rpx; color: #7A8B87; }
}

.target__row { display: flex; justify-content: space-between; padding: 12rpx 0; }
.target__lbl { font-size: 26rpx; color: #7A8B87; }
.target__val { font-size: 26rpx; color: #3C4A47; font-weight: 500; }
.more { font-size: 24rpx; color: #6E9B8F; }

.nutri__item { display: flex; align-items: center; padding: 12rpx 0; gap: 16rpx; }
.nutri__lbl { width: 120rpx; font-size: 26rpx; color: #3C4A47; }
.nutri__bar { flex: 1; height: 16rpx; background: #F0F4F4; border-radius: 8rpx; }
.nutri__fill { height: 100%; border-radius: 8rpx; transition: width 0.3s; }
.nutri__pct { width: 80rpx; text-align: right; font-size: 22rpx; color: #7A8B87; }

.link-item { font-size: 24rpx; color: #7A8B87; padding: 8rpx 0; }

.mask { position: fixed; inset: 0; background: rgba(60, 74, 71, 0.4); z-index: 100; }
.form {
  position: fixed; left: 0; right: 0; bottom: 0; background: #FFF;
  border-radius: 40rpx 40rpx 0 0; padding: 40rpx 32rpx; padding-bottom: calc(env(safe-area-inset-bottom) + 40rpx); z-index: 101;
  max-height: 80vh; display: flex; flex-direction: column;
  &__title { font-size: 34rpx; font-weight: 600; color: #3C4A47; text-align: center; margin-bottom: 24rpx; }
  &__search-input { width: 100%; height: 72rpx; background: #F4F8F8; border-radius: 36rpx; padding: 0 24rpx; font-size: 28rpx; box-sizing: border-box; }
  &__list { max-height: 400rpx; margin: 16rpx 0; }
  &__food { display: flex; justify-content: space-between; padding: 20rpx; border-bottom: 1rpx solid #F0F4F4; &--custom { color: #6E9B8F; } }
  &__food-name { font-size: 28rpx; color: #3C4A47; }
  &__food-cal { font-size: 24rpx; color: #7A8B87; }
  &__row { margin-top: 20rpx; display: flex; gap: 24rpx; }
  &__field { flex: 1; }
  &__label { font-size: 24rpx; color: #7A8B87; margin-bottom: 12rpx; display: block; }
  &__input { width: 100%; height: 72rpx; background: #F4F8F8; border-radius: 16rpx; padding: 0 24rpx; font-size: 28rpx; box-sizing: border-box; }
  &__chips { display: flex; flex-wrap: wrap; gap: 12rpx; }
  &__preview { font-size: 24rpx; color: #7FB069; margin-top: 16rpx; }
  &__actions { display: flex; gap: 16rpx; margin-top: 24rpx; }
  &__btn { flex: 1; padding: 24rpx; text-align: center; border-radius: 20rpx; font-size: 28rpx; background: linear-gradient(135deg, #9DBDB3, #6E9B8F); color: #FFF; &--ghost { background: #F4F8F8; color: #7A8B87; } }
}
.chip { padding: 10rpx 20rpx; background: #F4F8F8; border-radius: 24rpx; font-size: 24rpx; color: #7A8B87; &.is-on { background: #6E9B8F; color: #FFF; } }
</style>
