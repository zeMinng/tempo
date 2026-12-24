import type { TempoSupply } from '@/types/supply'
import type { TaskType, TempoTask } from '@/types/task'

/**
 * 首页把「任务」与「物件」抹平成同一种行数据：
 * 分段只管状态分区，分组只是同一批数据的读法，行本身不认识底下是任务还是物件。
 */
export type TypeKey = 'replace' | 'consume' | TaskType

export type Tone = 'overdue' | 'soon'

/** 三个行动状态分区，互斥且全覆盖 */
export type HomeTab = 'action' | 'progress' | 'upcoming'

/** 分组的四种读法 */
export type GroupMode = 'urgent' | 'type' | 'category' | 'place'

export interface HomeEntry {
  id: string
  kind: 'task' | 'supply'
  typeKey: TypeKey
  typeLabel: string
  title: string
  /** 完整两级类别，如「生活 / 家居」 */
  category: string
  /** 一级类别，分组用 */
  categoryRoot: string
  /** 位置，物件才有值，任务统一「未标注」 */
  place: string
  /** 要处理：状态文字 */
  stateText: string
  /** 正在进行：进度文字 */
  progressText: string
  /** 即将到期：日期文字 */
  dateText: string
  /** 0–1 的已推进比例，正在进行左侧的百分比 */
  ratio: number
  /** 还剩几天：负数逾期，undefined 表示没有期限 */
  daysLeft?: number
  tone?: Tone
  task?: TempoTask
  supply?: TempoSupply
}

export interface EntryGroup {
  key: string
  label: string
  rows: HomeEntry[]
}

export interface HomeBuckets {
  action: HomeEntry[]
  progress: HomeEntry[]
  upcoming: HomeEntry[]
}

/** 行内类型词用用户话，不露「周期性 / 频次性」这类模型说法 */
const TYPE_LABELS: Record<TypeKey, string> = {
  consume: '消耗',
  cycle: '周期',
  frequency: '频次',
  once: '一次性',
  remind: '提醒',
  replace: '更换',
  total: '累计',
}

/** 类型分组按「要动手的形态在前、只读的度量在后」排 */
const TYPE_ORDER: TypeKey[] = [
  'replace',
  'consume',
  'remind',
  'cycle',
  'frequency',
  'once',
  'total',
]

/** 类别分组先按这条常用序列走，表外的按名称排，未分类沉底 */
const CATEGORY_ORDER = ['生活', '健康', '交通', '植物', '学习', '证件', '饮食']

const NO_CATEGORY = '未分类'
const NO_PLACE = '未标注'

/** 没有期限的项排在所有有期限的项之后 */
const NO_DEADLINE = Number.MAX_SAFE_INTEGER

/** 物件还剩几天：更换型按「间隔 − 已用」，消耗型读预估剩余 */
export function remainingOf(supply: TempoSupply): number {
  if (supply.form === 'consume') {
    return supply.daysLeft ?? 0
  }
  return (supply.spanDays ?? 0) - (supply.usedDays ?? 0)
}

export function displayCategory(category?: string): string {
  return (
    category
      ?.split('›')
      .map((part) => part.trim())
      .join(' / ') || NO_CATEGORY
  )
}

export function categoryRoot(category?: string): string {
  return category?.split('›')[0]?.trim() || NO_CATEGORY
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

/** 只回答「哪天到期」，与左侧倒数分工 */
function dateOf(offsetDays: number): string {
  const day = new Date()
  day.setDate(day.getDate() + offsetDays)
  return `${day.getMonth() + 1}月${day.getDate()}日`
}

/** 红只给逾期，琥珀给一周内 */
function toneOf(daysLeft?: number): Tone | undefined {
  if (daysLeft === undefined) {
    return undefined
  }
  if (daysLeft < 0) {
    return 'overdue'
  }
  return daysLeft <= 7 ? 'soon' : undefined
}

function taskStateText(task: TempoTask): string {
  if (task.paused) {
    return '已暂停'
  }
  if (task.type === 'frequency' && task.quota) {
    return `${task.quota.period} ${task.quota.done}/${task.quota.target}`
  }
  if (task.type === 'total' && task.progress) {
    return `${task.progress.value}/${task.progress.target} ${task.progress.unit}`
  }
  return task.stateLabel
}

function taskProgressText(task: TempoTask): string {
  if (task.paused) {
    return '已暂停'
  }
  if (task.type === 'cycle' || task.type === 'once') {
    const left = task.daysLeft ?? 0
    if (left < 0) {
      return `逾期 ${-left} 天`
    }
    if (left === 0) {
      return '今天到期'
    }
    return `还剩 ${left} 天`
  }
  if (task.type === 'remind') {
    return task.lastDone ? `上次 ${task.lastDone}` : '未开始'
  }
  return taskStateText(task)
}

function taskDateText(task: TempoTask): string {
  if (task.type === 'frequency') {
    return task.quota?.resetAt ?? ''
  }
  if (task.type === 'total') {
    return ''
  }
  if (task.type === 'remind') {
    return task.remind ?? ''
  }
  /* 倒数是唯一真源：日期由它推出来，别读库里那份可能过期的 nextDue */
  if (task.daysLeft !== undefined) {
    return dateOf(task.daysLeft)
  }
  return task.nextDue ?? ''
}

function taskRatio(task: TempoTask): number {
  if (task.type === 'frequency' && task.quota) {
    return task.quota.target > 0 ? clamp01(task.quota.done / task.quota.target) : 0
  }
  if (task.type === 'total' && task.progress) {
    return task.progress.target > 0 ? clamp01(task.progress.value / task.progress.target) : 0
  }
  const total = task.totalDays ?? 0
  if (total > 0 && task.daysLeft !== undefined) {
    return clamp01((total - task.daysLeft) / total)
  }
  return 0
}

function supplyStateText(supply: TempoSupply): string {
  if (supply.paused) {
    return '已暂停'
  }
  const left = remainingOf(supply)
  const consume = supply.form === 'consume'
  if (left < 0) {
    return consume ? '该补货' : `逾期 ${-left} 天`
  }
  if (left === 0) {
    return consume ? '今天用完' : '今天更换'
  }
  return consume ? `约剩 ${left} 天` : `还剩 ${left} 天`
}

function supplyProgressText(supply: TempoSupply): string {
  if (supply.paused) {
    return '已暂停'
  }
  if (supply.form === 'replace' && supply.usedDays !== undefined) {
    return `已用 ${supply.usedDays} 天`
  }
  const left = remainingOf(supply)
  return left <= 0 ? '该补货' : `约剩 ${left} 天`
}

/** 物件只剩日期：更换型与任务同一口径，消耗型补一句「用完」，否则看不出是补货点 */
function supplyDateText(supply: TempoSupply): string {
  const left = remainingOf(supply)
  if (supply.form === 'consume') {
    return left === 0 ? '今天用完' : `${dateOf(left)}用完`
  }
  return left === 0 ? '今天到期' : dateOf(left)
}

function supplyRatio(supply: TempoSupply): number {
  const span = supply.spanDays ?? 0
  if (span <= 0) {
    return 0
  }
  const used = supply.form === 'consume' ? span - (supply.daysLeft ?? 0) : (supply.usedDays ?? 0)
  return clamp01(used / span)
}

export function buildTaskEntry(task: TempoTask): HomeEntry {
  const left = task.daysLeft
  return {
    category: displayCategory(task.category),
    categoryRoot: categoryRoot(task.category),
    dateText: taskDateText(task),
    daysLeft: left,
    id: `task-${task.id}`,
    kind: 'task',
    place: NO_PLACE,
    progressText: taskProgressText(task),
    ratio: taskRatio(task),
    stateText: taskStateText(task),
    task,
    title: task.title,
    tone: toneOf(left),
    typeKey: task.type,
    typeLabel: TYPE_LABELS[task.type],
  }
}

export function buildSupplyEntry(supply: TempoSupply): HomeEntry {
  const left = remainingOf(supply)
  return {
    category: displayCategory(supply.category),
    categoryRoot: categoryRoot(supply.category),
    dateText: supplyDateText(supply),
    daysLeft: left,
    id: `supply-${supply.id}`,
    kind: 'supply',
    place: supply.place || NO_PLACE,
    progressText: supplyProgressText(supply),
    ratio: supplyRatio(supply),
    stateText: supplyStateText(supply),
    supply,
    title: supply.title,
    tone: toneOf(left),
    typeKey: supply.form === 'consume' ? 'consume' : 'replace',
    typeLabel: supply.form === 'consume' ? TYPE_LABELS.consume : TYPE_LABELS.replace,
  }
}

function sortByUrgency(rows: HomeEntry[]): HomeEntry[] {
  const copy = [...rows]
  // eslint-disable-next-line unicorn/no-array-sort -- 已复制一份，不动调用方的数组
  copy.sort((left, right) => (left.daysLeft ?? NO_DEADLINE) - (right.daysLeft ?? NO_DEADLINE))
  return copy
}

/** 有期限的项按剩余天数落到三段：到点要动、一周内、还在跑 */
function tabByDays(left: number): HomeTab {
  if (left <= 0) {
    return 'action'
  }
  return left <= 7 ? 'upcoming' : 'progress'
}

/** 物件的分区判定，单独一个函数好让三段口径一眼可比 */
function tabOfSupply(supply: TempoSupply): HomeTab | null {
  // 档案型没有时效，永远不进首页
  if (supply.form === 'archive') {
    return null
  }
  if (supply.paused) {
    return 'progress'
  }
  const left = remainingOf(supply)
  if (left <= 0) {
    return 'action'
  }
  // 消耗品还有囤货就不催补货，留在正在进行
  if (left <= 7 && !(supply.form === 'consume' && (supply.stock ?? 0) > 0)) {
    return 'upcoming'
  }
  return 'progress'
}

/** 任务的分区判定：提醒与今天的额度才算「要动」，其余都在跑 */
function tabOfTask(task: TempoTask): HomeTab | null {
  if (task.completed) return null
  if (task.paused) {
    return 'progress'
  }
  switch (task.type) {
    case 'total': {
      return 'progress'
    }
    case 'frequency': {
      const { quota } = task
      const dueToday = quota && quota.period === '今天' && quota.done < quota.target
      return dueToday ? 'action' : 'progress'
    }
    case 'remind': {
      // 提醒做完就离场，没有进度可言
      return task.completed ? null : (task.daysLeft ?? 0) <= 0 ? 'action' : null
    }
    case 'once': {
      return task.completed ? null : tabByDays(task.daysLeft ?? 0)
    }
    default: {
      return tabByDays(task.daysLeft ?? 0)
    }
  }
}

/**
 * 三个分区一次算清：物件与任务先各自判定分区，再统一成同一种行数据。
 * 判定互斥且全覆盖，因此分段角标数恒等于列表条数，不会出现同一项在三处出现或哪都不出现。
 */
export function buildBuckets(tasks: TempoTask[], supplies: TempoSupply[]): HomeBuckets {
  const linked = new Set(supplies.map((supply) => supply.taskId).filter(Boolean))
  const buckets: HomeBuckets = { action: [], progress: [], upcoming: [] }

  for (const supply of supplies) {
    const tab = tabOfSupply(supply)
    if (tab) {
      buckets[tab].push(buildSupplyEntry(supply))
    }
  }

  for (const task of tasks) {
    // 与物件一对一的周期任务由物件代表，不重复出行
    const tab = linked.has(task.id) ? null : tabOfTask(task)
    if (tab) {
      buckets[tab].push(buildTaskEntry(task))
    }
  }

  return {
    action: sortByUrgency(buckets.action),
    progress: sortByUrgency(buckets.progress),
    upcoming: sortByUrgency(buckets.upcoming),
  }
}

interface GroupHead {
  key: string
  label: string
  order: number
}

/** 常用类别按固定序列，表外的按名称排在后面，未分类始终沉底 */
function categoryOrderOf(name: string): number {
  const index = CATEGORY_ORDER.indexOf(name)
  if (index !== -1) {
    return index
  }
  return name === NO_CATEGORY ? 999 : CATEGORY_ORDER.length
}

function groupHeadOf(entry: HomeEntry, mode: GroupMode): GroupHead {
  if (mode === 'type') {
    return {
      key: entry.typeKey,
      label: entry.typeLabel,
      order: TYPE_ORDER.indexOf(entry.typeKey),
    }
  }
  if (mode === 'category') {
    const name = entry.categoryRoot
    return { key: name, label: name, order: categoryOrderOf(name) }
  }
  if (mode === 'place') {
    return {
      key: entry.place,
      label: entry.place,
      order: entry.place === NO_PLACE ? 999 : 0,
    }
  }

  const left = entry.daysLeft
  if (left === undefined) {
    return { key: 'undated', label: '无期限', order: 4 }
  }
  if (left < 0) {
    return { key: 'overdue', label: '已逾期', order: 0 }
  }
  if (left === 0) {
    return { key: 'today', label: '今天', order: 1 }
  }
  if (left <= 7) {
    return { key: 'soon', label: '七天内', order: 2 }
  }
  return { key: 'later', label: '八天以上', order: 3 }
}

/** 四种读法产出同一种结构：组头 + 行；组内按紧急度，组间按固定序列 */
export function groupEntries(rows: HomeEntry[], mode: GroupMode): EntryGroup[] {
  const buckets = new Map<string, { label: string; order: number; rows: HomeEntry[] }>()

  for (const entry of sortByUrgency(rows)) {
    const head = groupHeadOf(entry, mode)
    const bucket = buckets.get(head.key) ?? { label: head.label, order: head.order, rows: [] }
    bucket.rows.push(entry)
    buckets.set(head.key, bucket)
  }

  const ordered = [...buckets.entries()].map(([key, bucket]) => ({ key, ...bucket }))
  // eslint-disable-next-line unicorn/no-array-sort -- 已复制一份，不动 buckets
  ordered.sort((left, right) =>
    left.order === right.order
      ? left.label.localeCompare(right.label, 'zh')
      : left.order - right.order,
  )

  return ordered.map((bucket) => ({ key: bucket.key, label: bucket.label, rows: bucket.rows }))
}

/** 行左侧那块数字：正在进行给百分比，即将到期给倒数，要处理不占位 */
export function leadOf(tab: HomeTab, entry: HomeEntry): { unit: string; value: string } {
  if (tab === 'progress') {
    /* 一次性任务没有「推进了多少」这个概念，硬画一个 0% 会看着像坏了 */
    if (entry.task?.type === 'once') {
      return { unit: '', value: '—' }
    }
    return { unit: '%', value: `${Math.round(entry.ratio * 100)}` }
  }
  if (tab === 'upcoming') {
    const left = entry.daysLeft
    return left === undefined ? { unit: '', value: '—' } : { unit: '天', value: `${left}` }
  }
  return { unit: '', value: '' }
}
