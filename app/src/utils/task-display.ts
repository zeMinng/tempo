import type { TaskType, TempoTask } from '@/types/task'

const TYPE_NAMES: Record<TaskType, string> = {
  cycle: '周期性',
  frequency: '频次',
  remind: '提醒',
  once: '一次性',
  total: '累计',
}

export function typeName(type: TaskType): string {
  return TYPE_NAMES[type]
}

/** 主视觉环的比例：周期项按剩余天数，其余类型给固定满环语义 */
export function ringRatio(task: TempoTask): number {
  if (task.type === 'frequency' && task.quota) {
    const { done, target } = task.quota
    return target > 0 ? Math.min(1, done / target) : 0
  }
  if (task.type === 'total' && task.progress) {
    const { target, value } = task.progress
    return target > 0 ? Math.min(1, value / target) : 0
  }
  const total = task.totalDays ?? 0
  const left = task.daysLeft ?? 0
  return total > 0 ? Math.max(0, Math.min(left, total)) / total : 0
}

/** 环心文字：每类给最有信息量的那个数 */
export function ringText(task: TempoTask): { unit: string; value: string } {
  if (task.paused) {
    return { unit: '', value: '暂停' }
  }
  if (task.type === 'frequency' && task.quota) {
    return { unit: `/${task.quota.target}`, value: `${task.quota.done}` }
  }
  if (task.type === 'total' && task.progress) {
    return { unit: `/${task.progress.target}`, value: `${task.progress.value}` }
  }
  const left = task.daysLeft
  if (left === undefined) {
    return { unit: '', value: '—' }
  }
  if (left === 0) {
    return { unit: '', value: '今天' }
  }
  return { unit: left > 0 ? '天后' : '天前', value: `${Math.abs(left)}` }
}
