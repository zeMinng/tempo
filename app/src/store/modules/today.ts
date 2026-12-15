import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'

import { SEED_ITEMS, SEED_THINGS } from '@/config/seeds'
import type { ItemDraft, TempoItem, TempoRecord, TempoThing, ThingDraft } from '@/types/item'

/** 今天的 YYYY-MM-DD，日历与记录共用同一个自然日口径 */
function todayKey(): string {
  const now = new Date()
  const month = `${now.getMonth() + 1}`.padStart(2, '0')
  const day = `${now.getDate()}`.padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

function stamp(): string {
  const now = new Date()
  const hour = `${now.getHours()}`.padStart(2, '0')
  const minute = `${now.getMinutes()}`.padStart(2, '0')
  return `${hour}:${minute}`
}

/** 完成日 + N 天；假数据阶段直接按实际日期推 */
function addDays(days: number): string {
  const day = new Date()
  day.setDate(day.getDate() + days)
  return `${day.getMonth() + 1}月${day.getDate()}日`
}

/** YYYY-MM-DD 解析成当天零点：新建表单传的是纯日期，不能走 Date 的字符串解析 */
function toDate(iso?: string): Date | null {
  if (!iso) {
    return null
  }
  const parts = iso.split('-').map(Number)
  if (parts.length !== 3 || parts.some((part) => !Number.isFinite(part))) {
    return null
  }
  return new Date(parts[0], parts[1] - 1, parts[2])
}

/** 某个纯日期到今天隔了几天，未来日期按 0 处理（新建时不该出现负数已用天数） */
function daysSince(iso?: string): number {
  const from = toDate(iso)
  if (!from) {
    return 0
  }
  const now = new Date()
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const diff = Math.round((todayStart.getTime() - from.getTime()) / 86_400_000)
  return Math.max(0, diff)
}

/** 到某个纯日期还剩几天，负数是已过期；没填就是不设期限 */
function daysUntil(iso?: string): number | undefined {
  const to = toDate(iso)
  if (!to) {
    return undefined
  }
  const now = new Date()
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((to.getTime() - todayStart.getTime()) / 86_400_000)
}

/** 日期戳 → `9月12日`，详情页展示口径 */
function shortOf(iso?: string): string {
  const date = toDate(iso)
  return date ? `${date.getMonth() + 1}月${date.getDate()}日` : ''
}

/** 新建 id 先按时间戳生成，接口接上后由后端返回 */
function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`
}

/** 一句话倒计时：逾期、今天、还剩，只在这一处拼 */
function deadlineLabel(left: number | undefined): string {
  if (left === undefined) {
    return '待处理'
  }
  if (left < 0) {
    return `逾期 ${-left} 天`
  }
  return left === 0 ? '今天到期' : `还剩 ${left} 天`
}

/** 草稿 → 物件：档案只存参数，更换按间隔推已用，消耗按单件天数推剩余 */
function thingFrom(draft: ThingDraft): TempoThing {
  const attrs = (draft.attrs ?? []).filter((attr) => attr.label || attr.value)
  const base = {
    attrs,
    category: draft.category,
    categoryCode: draft.categoryCode,
    form: draft.form,
    id: newId('th'),
    note: draft.note,
    place: draft.place,
    placeCode: draft.placeCode,
    title: draft.title.trim(),
  }

  if (draft.form === 'archive') {
    return base
  }

  if (draft.form === 'replace') {
    return {
      ...base,
      lastAt: shortOf(draft.lastAt) || '今天',
      spanDays: Math.max(1, Math.round(draft.replaceDays ?? 90)),
      usedDays: daysSince(draft.lastAt),
    }
  }

  const span = Math.max(1, Math.round(draft.daysPerUnit ?? 30))
  const used = daysSince(draft.lastAt)
  return {
    ...base,
    channel: draft.channel,
    daysLeft: span - used,
    lastAt: shortOf(draft.lastAt) || '今天',
    lastPrice: draft.price,
    price: draft.price,
    spanDays: span,
    spec: draft.spec,
    stock: Math.max(0, Math.round(draft.stock ?? 0)),
    usedDays: used,
  }
}

/** 草稿 → 事项：五类各自补齐必需结构，缺字段会被首页算成「无期限」 */
function itemFrom(draft: ItemDraft): TempoItem {
  const fields = (draft.fields ?? []).filter((field) => field.label || field.value)
  const base = {
    category: draft.category,
    categoryCode: draft.categoryCode,
    createdAt: todayKey(),
    fields,
    id: newId('it'),
    note: draft.note,
    title: draft.title.trim(),
    type: draft.type,
  }

  if (draft.type === 'frequency') {
    const target = Math.max(1, Math.round(draft.quotaTarget ?? 1))
    const period = draft.quotaPeriod || '本周'
    return {
      ...base,
      cycleLabel: `0/${target} 次`,
      quota: { done: 0, period, target },
      stateLabel: `${period} 0/${target}`,
    }
  }

  if (draft.type === 'remind') {
    const when =
      [shortOf(draft.remindDate) || '今天', draft.remindTime].filter(Boolean).join(' ') || '今天'
    return { ...base, cycleLabel: when, remind: when, stateLabel: '待办' }
  }

  if (draft.type === 'total') {
    const target = Math.max(1, Math.round(draft.totalTarget ?? 1))
    const unit = draft.totalUnit || '次'
    return {
      ...base,
      cycleLabel: `0/${target} ${unit}`,
      progress: { target, unit, value: 0 },
      stateLabel: `0/${target} ${unit}`,
    }
  }

  if (draft.type === 'once') {
    const left = daysUntil(draft.deadline)
    return {
      ...base,
      cycleLabel: left === undefined ? '不设期限' : '一次性',
      daysLeft: left,
      nextDue: shortOf(draft.deadline),
      stateLabel: deadlineLabel(left),
    }
  }

  const total = Math.max(1, Math.round(draft.cycleDays ?? 7))
  return {
    ...base,
    cycle: `每 ${total} 天`,
    cycleLabel: `每 ${total} 天`,
    daysLeft: total,
    firstDate: todayKey(),
    nextDue: addDays(total),
    stateLabel: `${total} 天后`,
    totalDays: total,
  }
}

/** 物件剩余天数由 utils/home-entry 统一算，store 不再自己推一遍 */
function togglePause(item: TempoItem) {
  item.paused = !item.paused
  item.stateLabel = item.paused ? '已暂停' : '今天'
}

/** 物件的暂停与事项同义：只影响首页分区，不动时间轴 */
function toggleThingPause(thing: TempoThing) {
  thing.paused = !thing.paused
}

/**
 * 完成一次 = 写一条记录（这里只落在内存），事项本身按类型更新：
 * 周期项顺延并留在节律面板，频次累计推进额度，提醒与一次性做完离场
 */
function finish(item: TempoItem) {
  const at = stamp()
  item.doneAt = at
  item.lastDone = `今天 ${at}`

  if (item.type === 'cycle') {
    const total = item.totalDays ?? 7
    item.daysLeft = total
    item.nextDue = addDays(total)
    item.stateLabel = `${total} 天后`
    return
  }

  if (item.type === 'frequency' && item.quota) {
    item.quota.done += 1
    item.stateLabel = `${item.quota.period} ${item.quota.done}/${item.quota.target}`
    return
  }

  if (item.type === 'total' && item.progress) {
    item.progress.value += 1
    item.stateLabel = `${item.progress.value}/${item.progress.target} ${item.progress.unit}`
    return
  }

  item.stateLabel = '已完成'
}

/** 跳过本次：写一条 skipped 记录并顺延，不填执行字段 */
function skip(item: TempoItem) {
  if (item.type !== 'cycle') {
    return
  }
  const total = item.totalDays ?? 7
  item.daysLeft = total
  item.nextDue = addDays(total)
  item.stateLabel = `${total} 天后`
}

/** 今天看板的静态数据与操作；接口接入后由 /app/dashboard/today 替换初始值 */
export const useTodayStore = defineStore('today', () => {
  /** 唯一数据源：首页三段都从这里派生，不各自维护列表 */
  const items = ref<TempoItem[]>(SEED_ITEMS.map((draft) => itemFrom(draft)))
  /**
   * 物件：首页第一、二层的数据源。更换型与周期性事项一对一（itemId 指回去），
   * 消耗型只在这里，不生成固定事项
   */
  // Personal archives now live in /app/profile and must never use the shared demo snapshot.
  const things = ref<TempoThing[]>(SEED_THINGS.filter((draft) => draft.form !== 'archive').map((draft) => thingFrom(draft)))

  /** 今天已完成，写进日历记录用；按时间倒序 */
  const doneList = computed(() =>
    [...items.value]
      .filter((row) => Boolean(row.doneAt))
      // eslint-disable-next-line unicorn/no-array-sort -- 已复制一份，不动调用方的数组
      .sort((left, right) => (right.doneAt ?? '').localeCompare(left.doneAt ?? '')),
  )

  /** 历史记录：日历回看只读这一份，事项后来怎么改都不影响已写入的快照 */
  const records = ref<TempoRecord[]>([])

  /** 今天完成的项实时转成记录，日历里立刻能看到 */
  const todayRecords = computed<TempoRecord[]>(() =>
    doneList.value.map((row) => ({
      category: row.category,
      date: todayKey(),
      fields: row.lastLog?.fields,
      id: `today-${row.id}`,
      status: 'done' as const,
      time: row.doneAt ?? '',
      title: row.title,
      type: row.type,
    })),
  )

  /** 某天的记录：今天取实时数据，历史取快照，按时间倒序 */
  function recordsOf(date: string): TempoRecord[] {
    const merged = date === todayKey() ? [...todayRecords.value] : []
    merged.push(...records.value.filter((row) => row.date === date))
    // eslint-disable-next-line unicorn/no-array-sort -- merged 是新数组，可以原地排
    return merged.sort((left, right) => right.time.localeCompare(left.time))
  }

  /** 月历打点用：历史日期 + 今天 */
  const recordDates = computed<Set<string>>(() => {
    const set = new Set(records.value.map((row) => row.date))
    set.add(todayKey())
    return set
  })

  /**
   * 接口未通前先用本地缓存兜住新建的数据，否则热启动就没了。
   * 种子数据换过一轮就要抬版本号，否则旧快照会把上一版内容灌回首页。
   */
  const SNAPSHOT_KEY = 'tempo:snapshot:v5'

  interface Snapshot {
    items: TempoItem[]
    things: TempoThing[]
    records: TempoRecord[]
  }

  function readSnapshot(): Snapshot | null {
    try {
      const raw = uni.getStorageSync(SNAPSHOT_KEY) as Snapshot | string | ''
      if (!raw) {
        return null
      }
      const parsed = typeof raw === 'string' ? (JSON.parse(raw) as Snapshot) : raw
      return Array.isArray(parsed?.items) && Array.isArray(parsed?.things) ? parsed : null
    } catch {
      return null
    }
  }

  const snapshot = readSnapshot()
  if (snapshot) {
    items.value = snapshot.items
    // Drop pre-server archive demos/local samples instead of migrating them to a real account.
    things.value = snapshot.things.filter((thing) => thing.form !== 'archive')
    records.value = Array.isArray(snapshot.records) ? snapshot.records : []
    if (things.value.length !== snapshot.things.length) {
      try {
        uni.setStorageSync(SNAPSHOT_KEY, JSON.stringify({ ...snapshot, things: things.value }))
      } catch {
        /* Cleanup is best effort; archived samples are still excluded from in-memory state. */
      }
    }
  }

  watch(
    [items, things, records],
    () => {
      try {
        uni.setStorageSync(
          SNAPSHOT_KEY,
          JSON.stringify({ items: items.value, records: records.value, things: things.value }),
        )
      } catch {
        /* 超出单键容量时先不落盘，下一次变更会再写一遍 */
      }
    },
    { deep: true },
  )

  /** 一次动作写一条事件；接口接上后换成 POST /app/things/{id}/logs */
  function writeThingRecord(thing: TempoThing, at: string) {
    records.value.push({
      category: thing.category,
      date: todayKey(),
      id: `thing-${thing.id}-${at}`,
      status: 'done',
      time: at,
      title: thing.title,
      type: thing.form === 'consume' ? 'once' : 'cycle',
    })
  }

  /** 换了：已用天数归零，关联的周期事项一起顺延 */
  function replaceThing(thing: TempoThing) {
    const at = stamp()
    thing.usedDays = 0
    thing.doneAt = at
    thing.lastAt = '今天'

    const item = thing.itemId ? items.value.find((row) => row.id === thing.itemId) : undefined
    if (item) {
      item.daysLeft = item.totalDays ?? 0
      item.lastDone = `今天 ${at}`
      item.stateLabel = `${item.totalDays ?? 0} 天后`
    }
    writeThingRecord(thing, at)
  }

  /** 用完了：剩余归零并扣掉一件，留在第一层等补货 */
  function finishThing(thing: TempoThing) {
    const at = stamp()
    thing.daysLeft = 0
    thing.stock = Math.max(0, (thing.stock ?? 0) - 1)
    thing.lastAt = '今天'
    writeThingRecord(thing, at)
  }

  /** 又买了一瓶：库存加一，按单件天数重新计时 */
  function restockThing(thing: TempoThing) {
    const at = stamp()
    thing.stock = (thing.stock ?? 0) + 1
    thing.daysLeft = thing.spanDays ?? 0
    thing.doneAt = at
    thing.lastAt = '今天'
    writeThingRecord(thing, at)
  }

  /**
   * 新建物件：页面只给天数与日期，已用天数、剩余天数、展示文案全在 thingFrom 里换算，
   * 保证新物件与种子数据同一口径，buildBuckets 不需要为新数据单开分支。
   */
  function addThing(draft: ThingDraft): TempoThing {
    const thing = thingFrom(draft)
    things.value.unshift(thing)
    return thing
  }

  /**
   * 新建事项：五类各自补齐必需的进度结构，
   * 缺字段的事项在首页会被算成「无期限」，所以 itemFrom 一律给全。
   */
  function addItem(draft: ItemDraft): TempoItem {
    const item = itemFrom(draft)
    items.value.unshift(item)
    return item
  }

  function findById(id: string): TempoItem | null {
    return items.value.find((row) => row.id === id) ?? null
  }

  function findThingById(id: string): TempoThing | null {
    return things.value.find((row) => row.id === id) ?? null
  }

  return {
    addItem,
    addThing,
    findById,
    findThingById,
    finish,
    finishThing,
    items,
    recordDates,
    recordsOf,
    replaceThing,
    restockThing,
    skip,
    things,
    togglePause,
    toggleThingPause,
  }
})
