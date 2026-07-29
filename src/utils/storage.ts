/**
 * 轻序生活 - 本地存储统一抽象层
 * 基于 uni.storage，提供类型安全的读写、默认值兜底、批量操作
 */

type StorageKey = string

class Storage {
  /** 读取 */
  get<T>(key: StorageKey, defaultValue: T): T {
    try {
      const raw = uni.getStorageSync(key)
      if (raw === '' || raw === null || raw === undefined) return defaultValue
      return typeof raw === 'string' ? JSON.parse(raw) as T : raw as T
    } catch (e) {
      console.warn('[storage] read fail', key, e)
      return defaultValue
    }
  }

  /** 写入 */
  set<T>(key: StorageKey, value: T): void {
    try {
      uni.setStorageSync(key, JSON.stringify(value))
    } catch (e) {
      console.warn('[storage] write fail', key, e)
    }
  }

  /** 删除 */
  remove(key: StorageKey): void {
    try {
      uni.removeStorageSync(key)
    } catch (e) {
      console.warn('[storage] remove fail', key, e)
    }
  }

  /** 清空 */
  clear(): void {
    try {
      uni.clearStorageSync()
    } catch (e) {
      console.warn('[storage] clear fail', e)
    }
  }

  /** 是否存在 */
  has(key: StorageKey): boolean {
    try {
      const val = uni.getStorageSync(key)
      return val !== '' && val !== null && val !== undefined
    } catch {
      return false
    }
  }
}

export const storage = new Storage()
