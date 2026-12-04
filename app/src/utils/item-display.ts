import type { TempoItem } from '@/types/item'

/** 下次到期日拆成日期块的两行；兼容「12月4日」与「2026-12-04」两种写法 */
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

/** 标题下的一行小字：循环项给周期，固定到期项给截止日 */
export function metaText(item: TempoItem): string {
  if (item.type === 'deadline') {
    const end = item.periodEnd ?? ''
    return [`截止 ${end}`, item.tags ?? item.category].filter(Boolean).join(' · ')
  }
  const [cycle] = (item.cycle ?? item.cycleLabel ?? '').split('（')
  return [cycle, item.tags ?? item.category].filter(Boolean).join(' · ')
}
