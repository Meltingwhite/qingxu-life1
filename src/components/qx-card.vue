<template>
  <view class="qx-card" :class="{ 'qx-card--tap': tap }" :style="customStyle" @tap="onTap">
    <view class="qx-card__head" v-if="title || $slots.extra">
      <view class="qx-card__title">
        <text v-if="icon" class="qx-card__icon">{{ icon }}</text>
        <text>{{ title }}</text>
      </view>
      <view class="qx-card__extra">
        <slot name="extra"></slot>
      </view>
    </view>
    <view class="qx-card__body">
      <slot></slot>
    </view>
  </view>
</template>

<script setup lang="ts">
const props = defineProps<{
  title?: string
  icon?: string
  tap?: boolean
  customStyle?: string
}>()

const emit = defineEmits<{ tap: [] }>()

const onTap = () => {
  if (props.tap) emit('tap')
}
</script>

<style lang="scss" scoped>
.qx-card {
  background: #FFFFFF;
  border-radius: 28rpx;
  padding: 28rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 8rpx 32rpx rgba(110, 155, 143, 0.08);
  transition: transform 0.2s ease;

  &--tap:active {
    transform: scale(0.98);
  }

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 20rpx;
  }

  &__title {
    font-size: 30rpx;
    font-weight: 600;
    color: #3C4A47;
    display: flex;
    align-items: center;
    gap: 12rpx;
  }

  &__icon {
    font-size: 32rpx;
  }

  &__extra {
    font-size: 24rpx;
    color: #7A8B87;
  }

  &__body {
    width: 100%;
  }
}
</style>
