import type { ItemType, TempoItem } from '@/types/item'

/** 下次到期日拆成日期块的两行；兼容「12月5日」与「2026-12-05」两种写法 */
export function dueParts(item: TempoItem): { day: string; month: string } {
  const text = item.nextDue ?? ''

  const cn = text.match(/(?<month>\d{1,2})月(?<day>\d{1,2})日/)
  if (cn?.groups) {
    return { day: cn.groups.day, month: `${cn.groups.month}月` }
  }

  const iso = text.match(/(?<y>\d{4})-(?<month>\d{2})-(?<day>\d{2})/)
  if (iso?.groups) {
    return { day: iso.groups.day, month: `${Number(iso.groups.month)}月` }
  }

  return { day: '--', month: '' }
}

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

/** 周期规则去掉括号注脚，如「每 7 天（间隔天数）」→「每 7 天」 */
export function shortCycle(item: TempoItem): string {
  const [head] = (item.cycle ?? item.cycleLabel ?? '').split('（')
  return head ?? ''
}

/** 卡片副标题：不同类型给不同的第二信息，控制在 8 字以内 */
export function metaText(item: TempoItem): string {
  switch (item.type) {
    case 'frequency': {
      const { quota } = item
      return quota ? `${quota.period} ${quota.done}/${quota.target}` : '频次'
    }
    case 'total': {
      const { progress } = item
      return progress ? `${progress.value}/${progress.target} ${progress.unit}` : '累计'
    }
    case 'remind': {
      return item.lastDone ? `上次 ${item.lastDone}` : '未开始'
    }
    case 'once': {
      return item.periodEnd ? `截止 ${item.periodEnd}` : '单次'
    }
    default: {
      return shortCycle(item)
    }
  }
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

/** 状态色：逾期红、完成灰、其余黑 */
export function stateTone(item: TempoItem): 'overdue' | 'done' | 'today' | 'normal' {
  if (item.stateLabel === '已完成') {
    return 'done'
  }
  if ((item.daysLeft ?? 0) < 0) {
    return 'overdue'
  }
  if (item.stateLabel === '今天') {
    return 'today'
  }
  return 'normal'
}
