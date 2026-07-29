<template>
  <view class="qx-empty">
    <view class="qx-empty__icon">{{ icon }}</view>
    <view class="qx-empty__text">{{ text }}</view>
    <view class="qx-empty__sub" v-if="subText">{{ subText }}</view>
    <view class="qx-empty__btn" v-if="btnText" @tap="$emit('action')">{{ btnText }}</view>
  </view>
</template>

<script setup lang="ts">
defineProps<{
  icon?: string
  text?: string
  subText?: string
  btnText?: string
}>()

defineEmits<{ action: [] }>()
</script>

<style lang="scss" scoped>
.qx-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 80rpx 40rpx;

  &__icon {
    font-size: 96rpx;
    opacity: 0.5;
    margin-bottom: 24rpx;
  }

  &__text {
    font-size: 28rpx;
    color: #7A8B87;
    margin-bottom: 8rpx;
  }

  &__sub {
    font-size: 24rpx;
    color: #B0BFBB;
    text-align: center;
    line-height: 1.6;
  }

  &__btn {
    margin-top: 32rpx;
    padding: 16rpx 48rpx;
    background: #6E9B8F;
    color: #FFFFFF;
    border-radius: 40rpx;
    font-size: 26rpx;
  }
}
</style>
