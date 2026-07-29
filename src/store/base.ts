/**
 * 轻序生活 - 通用 Repository 基类
 * 统一列表数据的增删改查、事件通知、跨模块同步入口
 */

import { storage } from '@/utils/storage'
import { bus } from '@/utils/bus'
import { genId } from '@/utils/date'

export class BaseRepository<T extends { id: string; createdAt?: number }> {
  constructor(
    private readonly key: string,
    private readonly event: string
  ) {}

  /** 读取全部 */
  all(): T[] {
    return storage.get<T[]>(this.key, [])
  }

  /** 保存全部 */
  private saveAll(list: T[]): void {
    storage.set(this.key, list)
    bus.emit(this.event, list)
    bus.emit('home:refresh')
  }

  /** 新增 */
  add(item: Omit<T, 'id' | 'createdAt'> & Partial<Pick<T, 'id' | 'createdAt'>>): T {
    const list = this.all()
    const full = {
      ...item,
      id: item.id || genId(this.key),
      createdAt: item.createdAt || Date.now()
    } as T
    list.push(full)
    this.saveAll(list)
    return full
  }

  /** 批量新增 */
  addBatch(items: Array<Omit<T, 'id' | 'createdAt'> & Partial<Pick<T, 'id' | 'createdAt'>>>): T[] {
    const list = this.all()
    const fullList = items.map((item) => ({
      ...item,
      id: item.id || genId(this.key),
      createdAt: item.createdAt || Date.now()
    } as T))
    list.push(...fullList)
    this.saveAll(list)
    return fullList
  }

  /** 按 id 更新 */
  update(id: string, patch: Partial<T>): T | null {
    const list = this.all()
    const idx = list.findIndex((x) => x.id === id)
    if (idx === -1) return null
    list[idx] = { ...list[idx], ...patch, updatedAt: Date.now() } as T
    this.saveAll(list)
    return list[idx]
  }

  /** 条件更新 */
  updateWhere(predicate: (x: T) => boolean, patch: Partial<T>): number {
    const list = this.all()
    let count = 0
    for (let i = 0; i < list.length; i++) {
      if (predicate(list[i])) {
        list[i] = { ...list[i], ...patch } as T
        count++
      }
    }
    if (count > 0) this.saveAll(list)
    return count
  }

  /** 删除 */
  remove(id: string): boolean {
    const list = this.all()
    const next = list.filter((x) => x.id !== id)
    if (next.length === list.length) return false
    this.saveAll(next)
    return true
  }

  /** 按 id 查找 */
  findById(id: string): T | undefined {
    return this.all().find((x) => x.id === id)
  }

  /** 条件查找 */
  find(predicate: (x: T) => boolean): T[] {
    return this.all().filter(predicate)
  }

  /** 条件查找首个 */
  findOne(predicate: (x: T) => boolean): T | undefined {
    return this.all().find(predicate)
  }

  /** 清空 */
  clear(): void {
    this.saveAll([])
  }

  /** 直接覆盖（用于批量导入/同步） */
  replaceAll(list: T[]): void {
    this.saveAll(list)
  }
}
