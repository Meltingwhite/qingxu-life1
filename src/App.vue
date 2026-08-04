<script setup lang="ts">
import { onLaunch, onShow, onHide } from '@dcloudio/uni-app'
import { initStore } from '@/store/init'
import { reminderService } from '@/service/reminder'
import { profileStore } from '@/store/repositories'

onLaunch(() => {
  // 应用启动：初始化本地存储、监听同步、提醒服务
  initStore()
  reminderService.start()

  // 首次登录引导检测
  if (!profileStore.isOnboarded()) {
    // 延迟跳转，确保首页已加载
    setTimeout(() => {
      uni.redirectTo({ url: '/pages/onboarding/onboarding' })
    }, 100)
  }
})

onShow(() => {
  // 应用回到前台：刷新提醒
  reminderService.refresh()
})

onHide(() => {
  // 应用切到后台
})
</script>

<style lang="scss">
@import '@/uni.scss';

/* 全局基础重置 */
page {
  background-color: $qx-bg;
  color: $qx-text;
  font-family: 'PingFang SC', 'Helvetica Neue', Helvetica, Arial, sans-serif;
  font-size: 28rpx;
  line-height: 1.6;
}

view, text, button, input, textarea, scroll-view {
  box-sizing: border-box;
}

/* 去除按钮默认样式 */
button {
  margin: 0;
  padding: 0;
  background: transparent;
  border: none;
  line-height: normal;
  font-size: inherit;
  color: inherit;
}
button::after {
  border: none;
}

/* 全局滚动 */
::-webkit-scrollbar {
  width: 0;
  height: 0;
  display: none;
}

/* 通用动画：克制柔光 */
.qx-fade-enter-active, .qx-fade-leave-active {
  transition: opacity 0.28s ease;
}
.qx-fade-enter-from, .qx-fade-leave-to {
  opacity: 0;
}

/* 安全区域 */
.qx-safe-bottom {
  padding-bottom: calc(env(safe-area-inset-bottom) + 20rpx);
}
.qx-safe-top {
  padding-top: calc(env(safe-area-inset-top) + 20rpx);
}
</style>
