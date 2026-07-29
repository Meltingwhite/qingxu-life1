<template>
  <view class="page">
    <qx-nav-bar title="情绪疏导" />
    <view class="container">
      <!-- 今日心情 -->
      <view class="emo-hero">
        <view class="emo-hero__icon">{{ todayRecord ? MOOD_MAP[todayRecord.mood].emoji : '🌿' }}</view>
        <view class="emo-hero__title">{{ todayRecord ? MOOD_MAP[todayRecord.mood].label : '今天感觉如何？' }}</view>
        <view class="emo-hero__pick">
          <view
            class="emo-hero__emoji"
            v-for="m in moods"
            :key="m.key"
            :class="{ 'is-on': todayRecord?.mood === m.key }"
            @tap="pickMood(m.key)"
          >{{ m.emoji }}</view>
        </view>
      </view>

      <!-- 情绪日记 -->
      <qx-card title="今日情绪日记" icon="📝">
        <textarea
          class="diary"
          v-model="diary"
          placeholder="今天发生了什么？写下来，让情绪有个出口..."
          :maxlength="500"
          :auto-height="true"
        />
        <view class="diary-btn" @tap="saveDiary">保存日记</view>
      </qx-card>

      <!-- AI 疏导对话 -->
      <qx-card title="AI 心理疏导" icon="💫">
        <view class="chat">
          <view class="chat__msg chat__msg--ai" v-for="m in chats" :key="m.id">
            <view class="chat__avatar">🌿</view>
            <view class="chat__bubble">{{ m.content }}</view>
          </view>
        </view>
        <view class="chat__input">
          <input class="chat__field" v-model="chatInput" placeholder="想说什么..." confirm-type="send" @confirm="sendChat" />
          <view class="chat__send" @tap="sendChat">发送</view>
        </view>
        <view class="chat__quick">
          <text class="chat__chip" v-for="q in quickQs" :key="q" @tap="chatInput = q; sendChat()">{{ q }}</text>
        </view>
      </qx-card>

      <!-- 情绪趋势 -->
      <qx-card title="近 14 天情绪趋势" icon="📈">
        <view class="trend">
          <view class="trend__bar" v-for="d in trend14" :key="d.date">
            <view class="trend__fill" :style="{ height: (d.score / 5 * 100) + '%', background: d.color }"></view>
            <text class="trend__lbl">{{ d.date.slice(8) }}</text>
          </view>
        </view>
        <view class="trend-stat">
          <text>平均心情分：{{ avgScore }}/5</text>
          <text>低落天数：{{ badDays }}</text>
        </view>
      </qx-card>

      <!-- 个性化调节方案 -->
      <qx-card title="AI 情绪调节方案" icon="🌿">
        <view class="advice">{{ advice }}</view>
      </qx-card>

      <!-- 联动说明 -->
      <qx-card title="数据联动" icon="🔗">
        <view class="link-item">· 情绪数据纳入「月度复盘」情绪维度</view>
        <view class="link-item">· 长期低落将联动「作息/运动」模块给出调节建议</view>
        <view class="link-item">· 情绪日记可作为 AI 助手上下文参考</view>
      </qx-card>
    </view>
    <qx-ai-fab />
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { emotionRepo, emotionChatRepo } from '@/store/repositories'
import { aiService } from '@/service/ai'
import { bus, EVENTS } from '@/utils/bus'
import { formatDate, recentDays } from '@/utils/date'
import { MOOD_MAP } from '@/constants'
import type { Mood, EmotionRecord, EmotionChat } from '@/types'

const today = formatDate()
const records = ref<EmotionRecord[]>([])
const chats = ref<EmotionChat[]>([])
const diary = ref('')
const chatInput = ref('')

const moods = Object.entries(MOOD_MAP).map(([k, v]) => ({ key: k as Mood, emoji: v.emoji, label: v.label, color: v.color }))
const todayRecord = computed(() => records.value.find((r) => r.date === today))

const quickQs = ['我今天有点累', '感觉压力很大', '情绪低落想聊聊', '怎么缓解焦虑']

const trend14 = computed(() => {
  return recentDays(14).map((d) => {
    const r = records.value.find((x) => x.date === d)
    return { date: d, score: r?.score || 0, color: r ? MOOD_MAP[r.mood].color : '#F0F4F4' }
  }).filter((x) => x.score > 0)
})

const avgScore = computed(() => {
  const list = trend14.value
  return list.length ? (list.reduce((s, x) => s + x.score, 0) / list.length).toFixed(1) : '0'
})

const badDays = computed(() => trend14.value.filter((x) => x.score <= 2).length)

const advice = computed(() => {
  const avg = parseFloat(avgScore.value)
  if (badDays.value >= 5) return '近期情绪持续偏低，建议增加户外活动与社交，必要时寻求专业心理咨询帮助。结合作息调整，保证充足睡眠。'
  if (avg >= 4) return '情绪状态良好，保持当前的自我觉察与放松习惯。可尝试记录感恩小事，强化正向情绪。'
  if (avg >= 3) return '情绪基本平稳，可加入每日 5 分钟冥想或深呼吸练习，进一步稳定情绪基线。'
  return '情绪有些波动，建议每天花 10 分钟写情绪日记，配合 AI 疏导释放压力，规律作息。'
})

const refresh = () => {
  records.value = emotionRepo.all().sort((a, b) => a.date.localeCompare(b.date))
  chats.value = emotionChatRepo.all().slice(-10)
  if (todayRecord.value) diary.value = todayRecord.value.diary || ''
}
onMounted(() => { refresh(); bus.on(EVENTS.EMOTION_CHANGE, refresh) })
onShow(refresh)

const pickMood = (mood: Mood) => {
  const exist = records.value.find((r) => r.date === today)
  if (exist) {
    emotionRepo.update(exist.id, { mood, score: MOOD_MAP[mood].score })
  } else {
    emotionRepo.add({ date: today, mood, score: MOOD_MAP[mood].score })
  }
  refresh()
}

const saveDiary = () => {
  const exist = records.value.find((r) => r.date === today)
  if (exist) {
    emotionRepo.update(exist.id, { diary: diary.value })
  } else {
    emotionRepo.add({ date: today, mood: 'normal', score: 3, diary: diary.value })
  }
  uni.showToast({ title: '日记已保存', icon: 'success' })
  refresh()
}

const sendChat = () => {
  const text = chatInput.value.trim()
  if (!text) return
  emotionChatRepo.add({ role: 'user', content: text, ts: Date.now() })
  // 复用 AI 服务的情绪疏导能力
  const reply = aiService.reply(text)
  emotionChatRepo.add({ role: 'ai', content: reply.content, ts: Date.now() })
  chatInput.value = ''
  refresh()
}
</script>

<style lang="scss" scoped>
.page { min-height: 100vh; padding-bottom: 200rpx; }
.container { padding: 0 32rpx 32rpx; }

.emo-hero {
  text-align: center; padding: 32rpx 0;
  &__icon { font-size: 96rpx; }
  &__title { font-size: 32rpx; color: #3C4A47; font-weight: 500; margin: 12rpx 0 24rpx; }
  &__pick { display: flex; justify-content: center; gap: 24rpx; }
  &__emoji {
    font-size: 56rpx; opacity: 0.5; transition: all 0.2s;
    &.is-on { opacity: 1; transform: scale(1.2); }
  }
}

.diary {
  width: 100%; min-height: 160rpx; padding: 20rpx; background: #F4F8F8;
  border-radius: 20rpx; font-size: 28rpx; line-height: 1.7; box-sizing: border-box;
}
.diary-btn {
  margin-top: 16rpx; padding: 20rpx; text-align: center;
  background: linear-gradient(135deg, #A89BC4, #8DA9C4); color: #FFF; border-radius: 20rpx; font-size: 28rpx;
}

.chat {
  max-height: 480rpx; overflow-y: auto; margin-bottom: 16rpx;
  &__msg { display: flex; margin-bottom: 16rpx; align-items: flex-start; }
  &__avatar { width: 56rpx; height: 56rpx; border-radius: 50%; background: #E8F0ED; display: flex; align-items: center; justify-content: center; font-size: 28rpx; flex-shrink: 0; }
  &__bubble { margin-left: 16rpx; background: #F4F8F8; padding: 16rpx 20rpx; border-radius: 20rpx; border-top-left-radius: 8rpx; font-size: 26rpx; color: #3C4A47; line-height: 1.6; max-width: 80%; }
  &__input { display: flex; gap: 12rpx; }
  &__field { flex: 1; height: 72rpx; background: #F4F8F8; border-radius: 36rpx; padding: 0 24rpx; font-size: 28rpx; }
  &__send { padding: 0 28rpx; height: 72rpx; line-height: 72rpx; background: #6E9B8F; color: #FFF; border-radius: 36rpx; font-size: 26rpx; }
  &__quick { display: flex; flex-wrap: wrap; gap: 12rpx; margin-top: 16rpx; }
  &__chip { font-size: 22rpx; color: #6E9B8F; background: #E8F0ED; padding: 8rpx 16rpx; border-radius: 20rpx; }
}

.trend {
  display: flex; align-items: flex-end; height: 220rpx; gap: 8rpx; padding: 16rpx 0;
  &__bar { flex: 1; display: flex; flex-direction: column; align-items: center; height: 100%; justify-content: flex-end; }
  &__fill { width: 60%; border-radius: 8rpx 8rpx 0 0; min-height: 8rpx; }
  &__lbl { font-size: 18rpx; color: #B0BFBB; margin-top: 8rpx; }
}
.trend-stat { display: flex; justify-content: space-around; margin-top: 16rpx; font-size: 24rpx; color: #7A8B87; }

.advice { font-size: 26rpx; color: #3C4A47; line-height: 1.8; }
.link-item { font-size: 24rpx; color: #7A8B87; padding: 8rpx 0; }
</style>
