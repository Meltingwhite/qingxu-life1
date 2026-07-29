<template>
  <view class="qx-nav" :style="{ paddingTop: statusBarHeight + 'px' }">
    <view class="qx-nav__bar">
      <view class="qx-nav__left" @tap="onBack" v-if="showBack">
        <text class="qx-nav__back">‹</text>
      </view>
      <view class="qx-nav__title">{{ title }}</view>
      <view class="qx-nav__right">
        <slot name="right"></slot>
      </view>
    </view>
  </view>
  <!-- 占位高度 -->
  <view :style="{ height: (statusBarHeight + 44) + 'px' }"></view>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps<{
  title: string
  showBack?: boolean
}>()

const emit = defineEmits<{ back: [] }>()

const statusBarHeight = ref(20)
try {
  const sys = uni.getSystemInfoSync()
  statusBarHeight.value = sys.statusBarHeight || 20
} catch (e) {
  statusBarHeight.value = 20
}

const onBack = () => {
  emit('back')
  uni.navigateBack({ delta: 1, fail: () => uni.switchTab({ url: '/pages/home/home' }) })
}
</script>

<style lang="scss" scoped>
.qx-nav {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 100;
  background: linear-gradient(180deg, #E8F0ED 0%, #F4F8F8 100%);

  &__bar {
    height: 88rpx;
    display: flex;
    align-items: center;
    padding: 0 24rpx;
    position: relative;
  }

  &__left {
    width: 64rpx;
    height: 64rpx;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  &__back {
    font-size: 56rpx;
    color: #3C4A47;
    line-height: 1;
  }

  &__title {
    flex: 1;
    text-align: center;
    font-size: 34rpx;
    font-weight: 600;
    color: #3C4A47;
    letter-spacing: 2rpx;
  }

  &__right {
    min-width: 64rpx;
    display: flex;
    align-items: center;
    justify-content: flex-end;
  }
}
</style>
