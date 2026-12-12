import type { ItemType, TempoItem } from '@/types/item'

const TYPE_NAMES: Record<ItemType, string> = {
  cycle: '周期性',
  frequency: '频次',
  remind: '提醒',
  once: '一次性',
  total: '累计',
}

export function typeName(type: ItemType): string {
  return TYPE_NAMES[type]
}

/** 主视觉环的比例：周期项按剩余天数，其余类型给固定满环语义 */
export function ringRatio(item: TempoItem): number {
  if (item.type === 'frequency' && item.quota) {
    const { done, target } = item.quota
    return target > 0 ? Math.min(1, done / target) : 0
  }
  if (item.type === 'total' && item.progress) {
    const { target, value } = item.progress
    return target > 0 ? Math.min(1, value / target) : 0
  }
  const total = item.totalDays ?? 0
  const left = item.daysLeft ?? 0
  return total > 0 ? Math.max(0, Math.min(left, total)) / total : 0
}

/** 环心文字：每类给最有信息量的那个数 */
export function ringText(item: TempoItem): { unit: string; value: string } {
  if (item.paused) {
    return { unit: '', value: '暂停' }
  }
  if (item.type === 'frequency' && item.quota) {
    return { unit: `/${item.quota.target}`, value: `${item.quota.done}` }
  }
  if (item.type === 'total' && item.progress) {
    return { unit: `/${item.progress.target}`, value: `${item.progress.value}` }
  }
  const left = item.daysLeft
  if (left === undefined) {
    return { unit: '', value: '—' }
  }
  if (left === 0) {
    return { unit: '', value: '今天' }
  }
  return { unit: left > 0 ? '天后' : '天前', value: `${Math.abs(left)}` }
}
