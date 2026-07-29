<template>
  <view class="qx-ai-fab" v-if="!visible">
    <view class="qx-ai-fab__btn" @tap="openPanel">
      <text class="qx-ai-fab__icon">🌿</text>
    </view>
  </view>

  <!-- AI 面板 -->
  <view class="qx-ai-mask" v-if="visible" @tap="closePanel"></view>
  <view class="qx-ai-panel" :class="{ 'qx-ai-panel--show': visible }" v-if="visible">
    <view class="qx-ai-panel__head">
      <view class="qx-ai-panel__title">
        <text class="qx-ai-panel__avatar">🌿</text>
        <view>
          <view class="qx-ai-panel__name">轻序 AI 助手</view>
          <view class="qx-ai-panel__status">在线 · 随时陪伴</view>
        </view>
      </view>
      <view class="qx-ai-panel__close" @tap="closePanel">✕</view>
    </view>

    <scroll-view class="qx-ai-panel__body" scroll-y :scroll-top="scrollTop" :scroll-with-animation="true">
      <view class="qx-ai-panel__welcome" v-if="messages.length === 0">
        <text class="qx-ai-panel__welcome-icon">🍃</text>
        <view class="qx-ai-panel__welcome-text">{{ greeting }}</view>
        <view class="qx-ai-panel__welcome-sub">可以问我数据、调整日程、优化规划，或只是聊聊天。</view>
      </view>
      <view v-for="msg in messages" :key="msg.id" class="qx-ai-msg" :class="'qx-ai-msg--' + msg.role">
        <view class="qx-ai-msg__avatar" v-if="msg.role === 'ai'">🌿</view>
        <view class="qx-ai-msg__bubble">{{ msg.content }}</view>
      </view>
      <view class="qx-ai-msg qx-ai-msg--ai" v-if="thinking">
        <view class="qx-ai-msg__avatar">🌿</view>
        <view class="qx-ai-msg__bubble qx-ai-msg__bubble--typing">
          <text class="qx-ai-dot"></text><text class="qx-ai-dot"></text><text class="qx-ai-dot"></text>
        </view>
      </view>
      <view class="qx-ai-panel__quick" v-if="messages.length === 0">
        <view class="qx-ai-chip" v-for="q in quickActions" :key="q" @tap="sendQuick(q)">{{ q }}</view>
      </view>
    </scroll-view>

    <view class="qx-ai-panel__input">
      <input
        class="qx-ai-panel__input-field"
        v-model="inputText"
        placeholder="想说什么，慢慢说..."
        confirm-type="send"
        @confirm="send"
      />
      <view class="qx-ai-panel__send" @tap="send">发送</view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, nextTick } from 'vue'
import { aiService } from '@/service/ai'
import { profileStore } from '@/store/repositories'
import type { AIChatMessage } from '@/types'

const visible = ref(false)
const inputText = ref('')
const thinking = ref(false)
const messages = ref<AIChatMessage[]>([])
const scrollTop = ref(0)

const greeting = computed(() => {
  const h = new Date().getHours()
  const name = profileStore.get().nickname
  if (h < 6) return `${name}，夜深了，记得照顾好自己。`
  if (h < 11) return `早上好，${name}，新的一天慢慢开始。`
  if (h < 14) return `中午好，${name}，记得好好吃饭。`
  if (h < 18) return `下午好，${name}，喝口水休息一下吧。`
  if (h < 22) return `晚上好，${name}，今天辛苦了。`
  return `${name}，该准备休息了。`
})

const quickActions = [
  '帮我优化今天的日程',
  '今天积分情况怎么样',
  '今天饮食热量达标了吗',
  '我有点累，想聊聊',
  '本月复盘报告'
]

const openPanel = () => {
  visible.value = true
  if (messages.value.length === 0) {
    messages.value = aiService.history()
  }
  scrollBottom()
}

const closePanel = () => {
  visible.value = false
}

const sendQuick = (text: string) => {
  inputText.value = text
  send()
}

const send = async () => {
  const text = inputText.value.trim()
  if (!text || thinking.value) return
  aiService.saveMessage('user', text)
  messages.value = aiService.history()
  inputText.value = ''
  thinking.value = true
  scrollBottom()

  // 模拟思考延迟
  await new Promise((r) => setTimeout(r, 500 + Math.random() * 400))
  const reply = aiService.reply(text)
  aiService.saveMessage('ai', reply.content, reply.action)
  messages.value = aiService.history()
  thinking.value = false
  scrollBottom()
}

const scrollBottom = () => {
  nextTick(() => {
    scrollTop.value = 99999
  })
}
</script>

<style lang="scss" scoped>
/* 悬浮按钮 */
.qx-ai-fab {
  position: fixed;
  right: 32rpx;
  bottom: calc(env(safe-area-inset-bottom) + 180rpx);
  z-index: 9999;
  /* #ifdef H5 */
  bottom: calc(env(safe-area-inset-bottom) + 140px);
  /* #endif */

  &__btn {
    width: 104rpx;
    height: 104rpx;
    border-radius: 50%;
    background: linear-gradient(135deg, #9DBDB3 0%, #6E9B8F 100%);
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 12rpx 40rpx rgba(110, 155, 143, 0.45);
    animation: qxFloat 3s ease-in-out infinite;
  }

  &__icon {
    font-size: 48rpx;
  }
}

@keyframes qxFloat {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-8rpx); }
}

/* 遮罩 */
.qx-ai-mask {
  position: fixed;
  inset: 0;
  background: rgba(60, 74, 71, 0.35);
  z-index: 10000;
}

/* 面板 */
.qx-ai-panel {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  height: 80vh;
  background: #F4F8F8;
  border-radius: 40rpx 40rpx 0 0;
  z-index: 10001;
  display: flex;
  flex-direction: column;
  animation: qxSlideUp 0.3s ease;

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 32rpx;
    background: #FFFFFF;
    border-radius: 40rpx 40rpx 0 0;
    box-shadow: 0 4rpx 16rpx rgba(110, 155, 143, 0.06);
  }

  &__title {
    display: flex;
    align-items: center;
    gap: 16rpx;
  }

  &__avatar {
    width: 72rpx;
    height: 72rpx;
    border-radius: 50%;
    background: #E8F0ED;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 40rpx;
  }

  &__name {
    font-size: 30rpx;
    font-weight: 600;
    color: #3C4A47;
  }

  &__status {
    font-size: 22rpx;
    color: #7FB069;
    margin-top: 4rpx;
  }

  &__close {
    font-size: 36rpx;
    color: #B0BFBB;
    padding: 12rpx;
  }

  &__body {
    flex: 1;
    padding: 24rpx;
    overflow-y: auto;
  }

  &__welcome {
    text-align: center;
    padding: 60rpx 40rpx;
  }

  &__welcome-icon {
    font-size: 80rpx;
    display: block;
    margin-bottom: 24rpx;
  }

  &__welcome-text {
    font-size: 32rpx;
    color: #3C4A47;
    font-weight: 500;
    margin-bottom: 12rpx;
  }

  &__welcome-sub {
    font-size: 24rpx;
    color: #7A8B87;
    line-height: 1.6;
  }

  &__quick {
    display: flex;
    flex-wrap: wrap;
    gap: 16rpx;
    padding: 24rpx 0;
    justify-content: center;
  }

  &__input {
    display: flex;
    align-items: center;
    padding: 20rpx 24rpx;
    background: #FFFFFF;
    gap: 16rpx;
    padding-bottom: calc(env(safe-area-inset-bottom) + 20rpx);
  }

  &__input-field {
    flex: 1;
    height: 72rpx;
    background: #F4F8F8;
    border-radius: 36rpx;
    padding: 0 28rpx;
    font-size: 28rpx;
  }

  &__send {
    padding: 0 32rpx;
    height: 72rpx;
    line-height: 72rpx;
    background: linear-gradient(135deg, #9DBDB3 0%, #6E9B8F 100%);
    color: #FFFFFF;
    border-radius: 36rpx;
    font-size: 28rpx;
  }
}

@keyframes qxSlideUp {
  from { transform: translateY(100%); }
  to { transform: translateY(0); }
}

.qx-ai-chip {
  padding: 12rpx 24rpx;
  background: #FFFFFF;
  border-radius: 32rpx;
  font-size: 24rpx;
  color: #6E9B8F;
  border: 1rpx solid #E8F0ED;
}

/* 消息 */
.qx-ai-msg {
  display: flex;
  margin-bottom: 24rpx;
  align-items: flex-start;

  &--user {
    flex-direction: row-reverse;
  }

  &__avatar {
    width: 64rpx;
    height: 64rpx;
    border-radius: 50%;
    background: #E8F0ED;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 32rpx;
    flex-shrink: 0;
  }

  &__bubble {
    max-width: 72%;
    padding: 20rpx 24rpx;
    border-radius: 24rpx;
    font-size: 28rpx;
    line-height: 1.6;
    white-space: pre-wrap;
    word-break: break-word;
  }

  &--ai .qx-ai-msg__bubble {
    background: #FFFFFF;
    color: #3C4A47;
    margin-left: 16rpx;
    border-top-left-radius: 8rpx;
  }

  &--user .qx-ai-msg__bubble {
    background: linear-gradient(135deg, #9DBDB3 0%, #6E9B8F 100%);
    color: #FFFFFF;
    margin-right: 16rpx;
    border-top-right-radius: 8rpx;
  }

  &__bubble--typing {
    display: flex;
    gap: 8rpx;
    align-items: center;
  }
}

.qx-ai-dot {
  width: 12rpx;
  height: 12rpx;
  background: #9DBDB3;
  border-radius: 50%;
  animation: qxBlink 1.4s infinite both;
}
.qx-ai-dot:nth-child(2) { animation-delay: 0.2s; }
.qx-ai-dot:nth-child(3) { animation-delay: 0.4s; }

@keyframes qxBlink {
  0%, 80%, 100% { opacity: 0.3; }
  40% { opacity: 1; }
}
</style>
