/**
 * 轻序生活 - Store 初始化
 * 应用启动时：标记初始化、注入示例数据、注册跨模块同步监听
 */

import { storage } from '@/utils/storage'
import { STORAGE_KEYS } from '@/constants'
import { profileStore } from './repositories'
import { crossSync } from '@/service/sync'
import { seedAll } from '@/service/seed'

let inited = false

export function initStore(): void {
  if (inited) return
  inited = true

  // 确保用户配置存在
  profileStore.get()

  const flag = storage.get<boolean>(STORAGE_KEYS.INIT_FLAG, false)
  if (!flag) {
    // 注入示例数据，让首次进入即可看到完整闭环效果
    seedAll()
    storage.set(STORAGE_KEYS.INIT_FLAG, true)
  }

  // 注册跨模块数据同步监听（核心闭环）
  crossSync.registerListeners()
}
