<template>
  <view class="page">
    <view class="overview">
      <view class="metric">
        <text class="metric-label">逾期</text>
        <text :class="['metric-num', overdueCount ? 'is-late' : '']">{{ overdueCount }}</text>
      </view>
      <view class="metric">
        <text class="metric-label">今天</text>
        <text class="metric-num">{{ dueTodayCount }}</text>
      </view>
      <view class="metric">
        <text class="metric-label">本周完成</text>
        <text class="metric-num">{{ weekDone }}</text>
      </view>
      <view class="metric metric-tail">
        <text class="metric-label">连续</text>
        <text class="metric-num">{{ streakDays }}</text>
        <text class="metric-label">天</text>
      </view>
    </view>

    <view class="tabs">
      <wd-tabs v-model="activeTab" swipeable animated color="#171717" inactive-color="#9a9a97">
        <!-- 今天要处理：行式，能原地完成 -->
        <wd-tab
          :title="tabTitles.action"
          :badge-props="tabBadges.action"
          name="action"
          :lazy="false"
        >
          <view class="tab-body">
            <wd-cell-group v-if="todayActions.length" insert custom-style="margin: 0">
              <TodayEntry
                v-for="(entry, index) in todayActions"
                :key="entry.id"
                :action="entry.action"
                :border="index > 0"
                :category="entry.category"
                :meta="entry.meta"
                :tone="entry.tone"
                :title="entry.title"
                :value="entry.value"
                @action="handleEntry(entry)"
                @open="openEntry(entry)"
              />
            </wd-cell-group>
            <view v-else class="panel empty-panel">
              <text class="empty-text">今天没有要处理的事</text>
            </view>
          </view>
        </wd-tab>

        <!-- 正在进行：两列格子，看进度不催动作 -->
        <wd-tab
          :title="tabTitles.progress"
          :badge-props="tabBadges.progress"
          name="progress"
          :lazy="false"
        >
          <view class="tab-body">
            <view v-if="inProgress.length" class="grid">
              <view v-for="entry in inProgress" :key="entry.id" class="grid-item">
                <view class="card" hover-class="card-hover" @click="openEntry(entry)">
                  <view class="card-head">
                    <view class="card-copy">
                      <text class="card-title">{{ entry.title }}</text>
                      <text v-if="entry.category" class="card-cat">{{ entry.category }}</text>
                    </view>
                    <view class="card-ring">
                      <ProgressRing
                        :label="percentOf(entry)"
                        :ratio="progressRatio(entry)"
                        :size="80"
                        unit-text="%"
                      />
                    </view>
                  </view>
                  <text :class="['card-value', entry.tone ? `is-${entry.tone}` : '']">{{
                    entry.value
                  }}</text>
                </view>
              </view>
            </view>
            <view v-else class="panel empty-panel">
              <text class="empty-text">还没有正在进行的事</text>
            </view>
          </view>
        </wd-tab>

        <!-- 即将到期：左侧只留倒数，右侧点进详情 -->
        <wd-tab
          :title="tabTitles.upcoming"
          :badge-props="tabBadges.upcoming"
          name="upcoming"
          :lazy="false"
        >
          <view class="tab-body">
            <wd-cell-group v-if="upcoming.length" insert custom-style="margin: 0">
              <TodayEntry
                v-for="(entry, index) in upcoming"
                :key="entry.id"
                :border="index > 0"
                link
                :category="entry.category"
                :meta="entry.meta"
                :title="entry.title"
                @open="openEntry(entry)"
              >
                <template #leading>
                  <text class="lead-days">{{ urgency(entry) }}</text>
                  <text class="lead-unit">天</text>
                </template>
              </TodayEntry>
            </wd-cell-group>
            <view v-else class="panel empty-panel">
              <text class="empty-text">未来七天没有到期</text>
            </view>
          </view>
        </wd-tab>

        <!-- 今天已完成：只读行，点不动；要开放时连同 tabTitles.done 一起打开 -->
        <!--
        <wd-tab
            :title="tabTitles.done"
            :badge-props="tabBadges.done"
            name="done"
            :lazy="false"
          >
          <view class="tab-body">
            <wd-cell-group v-if="doneRows.length" insert custom-style="margin: 0">
              <TodayEntry
                v-for="(row, index) in doneRows"
                :key="row.id"
                :border="index > 0"
                :title="row.title"
                :value="row.meta"
                readonly
              >
                <template #leading>
                  <text class="lead-time">{{ row.time }}</text>
                </template>
              </TodayEntry>
            </wd-cell-group>
            <view v-else class="panel empty-panel">
              <text class="empty-text">今天还没有完成记录</text>
            </view>
          </view>
        </wd-tab>
        -->
      </wd-tabs>
    </view>

    <!-- 物件面板：一屏内完成一次处理 -->
    <wd-popup v-model="sheetVisible" position="bottom" round safe-area-inset-bottom>
      <view v-if="activeThing" class="sheet">
        <text class="sheet-title">{{ activeThing.title }}</text>
        <text class="sheet-sub">{{ sheetSub }}</text>

        <view class="panel sheet-panel">
          <wd-cell-group size="large">
            <wd-cell
              v-for="(cell, index) in sheetCells"
              :key="cell.label"
              :border="index > 0"
              :title="cell.label"
              :value="cell.value"
            />
          </wd-cell-group>
        </view>

        <text class="sheet-note">{{ sheetNote }}</text>

        <view class="sheet-foot">
          <wd-button
            v-if="activeThing.form === 'replace'"
            block
            size="large"
            type="primary"
            @click="doReplace"
          >
            换了
          </wd-button>
          <template v-else>
            <wd-button block size="large" variant="plain" @click="doFinish">用完了</wd-button>
            <wd-button block size="large" type="primary" @click="doRestock">又买了一瓶</wd-button>
          </template>
        </view>
      </view>
    </wd-popup>

    <wd-toast selector="today-home" />
  </view>
</template>

<script setup lang="ts">
import { onShow } from '@dcloudio/uni-app'
import { useToast } from '@wot-ui/ui'
import { storeToRefs } from 'pinia'
import { computed, ref } from 'vue'

import ProgressRing from '@/components/ProgressRing.vue'
import TodayEntry from '@/components/TodayEntry.vue'
import { useAuthGuard } from '@/composables/use-auth-guard'
import { useTodayStore } from '@/stores/today'
import type { TempoItem, TempoThing } from '@/types/item'
import { typeName } from '@/utils/item-display'

/** 首页筛选用的类型口径：物件按形态，事项按进度模型 */
type TypeKey = 'replace' | 'consume' | 'cycle' | 'frequency' | 'total' | 'remind' | 'once'

interface HomeEntry {
  id: string
  kind: 'item' | 'thing'
  typeKey: TypeKey
  title: string
  category: string
  meta: string
  value: string
  tone?: 'overdue' | 'soon'
  action?: string
  item?: TempoItem
  thing?: TempoThing
}

type TabKey = 'action' | 'progress' | 'upcoming' | 'done'

const WEEK_LABELS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

useAuthGuard()

const today = useTodayStore()
const toast = useToast('today-home')
const { doneList, doneThings, items, things } = storeToRefs(today)

/** 四个分段对应四种看法：要动手的、正在跑的、快到的、已经做完的 */
const activeTab = ref<TabKey>('action')

const todayLabel = computed(() => {
  const now = new Date()
  return `${now.getMonth() + 1}月${now.getDate()}日 · ${WEEK_LABELS[now.getDay()]}`
})

/** 原生导航栏标题跟着日期走，每次回到首页重设一次，跨零点也不会停在昨天 */
onShow(() => {
  uni.setNavigationBarTitle({ title: todayLabel.value })
})

const linkedItemIds = computed(
  () =>
    new Set(things.value.map((thing) => thing.itemId).filter((id): id is string => Boolean(id))),
)

function displayCategory(category?: string): string {
  return (
    category
      ?.split('›')
      .map((part) => part.trim())
      .join(' / ') || '未分类'
  )
}

function itemValue(item: TempoItem): string {
  if (item.paused) {
    return '已暂停'
  }
  if (item.type === 'frequency' && item.quota) {
    return `${item.quota.period} ${item.quota.done}/${item.quota.target}`
  }
  if (item.type === 'total' && item.progress) {
    return `${item.progress.value}/${item.progress.target} ${item.progress.unit}`
  }
  return item.stateLabel
}

/** 红只给逾期，琥珀给今天到期与一周内，其余保持墨色 */
function itemTone(item: TempoItem): HomeEntry['tone'] {
  const left = item.daysLeft
  if (left === undefined) {
    return undefined
  }
  if (left < 0) {
    return 'overdue'
  }
  if (left <= 7 && (item.type === 'cycle' || item.type === 'once')) {
    return 'soon'
  }
  return undefined
}

function itemEntry(item: TempoItem, action?: string): HomeEntry {
  return {
    action,
    category: displayCategory(item.category),
    id: `item-${item.id}`,
    item,
    kind: 'item',
    typeKey: item.type,
    meta: typeName(item.type),
    title: item.title,
    tone: itemTone(item),
    value: itemValue(item),
  }
}

function thingEntry(thing: TempoThing, action?: string): HomeEntry {
  const left = today.remainingOf(thing)
  const consume = thing.form === 'consume'
  let value = `还剩 ${left} 天`
  if (thing.paused) {
    value = '已暂停'
  } else if (consume) {
    value = left <= 0 ? '该补货' : `约剩 ${left} 天`
  } else if (left < 0) {
    value = `逾期 ${-left} 天`
  } else if (left === 0) {
    value = '今天更换'
  }

  let tone: HomeEntry['tone'] = undefined
  if (left < 0) {
    tone = 'overdue'
  } else if (left <= 7) {
    tone = 'soon'
  }

  return {
    action,
    category: displayCategory(thing.category),
    id: `thing-${thing.id}`,
    kind: 'thing',
    meta: consume ? '消耗' : '更换',
    typeKey: consume ? 'consume' : 'replace',
    thing,
    title: thing.title,
    tone,
    value,
  }
}

/** 排序只看「离动手还有多久」，逾期为负，数字越小越靠前 */
function urgency(entry: HomeEntry): number {
  if (entry.thing) {
    return today.remainingOf(entry.thing)
  }
  const { item } = entry
  if (!item) {
    return 0
  }
  if (item.type === 'frequency' || item.type === 'total') {
    return 0
  }
  return item.daysLeft ?? 0
}

function byUrgency(left: HomeEntry, right: HomeEntry): number {
  return urgency(left) - urgency(right)
}

/** 不改原数组的排序；ES2023 的 toSorted 在 TS 4.9 与旧微信内核里都没有 */
function sortBy<T>(rows: T[], compare: (left: T, right: T) => number): T[] {
  const copy = [...rows]
  // eslint-disable-next-line unicorn/no-array-sort -- 已复制一份，不动调用方的数组
  copy.sort(compare)
  return copy
}

/** 合并物件与五类事项，关联的周期事项只显示其物件 */
const todayActions = computed<HomeEntry[]>(() => {
  const dueThings = things.value
    .filter(
      (thing) =>
        thing.form !== 'archive' && !thing.paused && !thing.doneAt && today.remainingOf(thing) <= 0,
    )
    .map((thing) => thingEntry(thing, '处理'))

  const dueItems = items.value
    .filter((item) => {
      if (item.paused || linkedItemIds.value.has(item.id)) {
        return false
      }
      if (item.type === 'cycle' || item.type === 'once') {
        return !item.doneAt && (item.daysLeft ?? 99) <= 0
      }
      if (item.type === 'frequency') {
        return item.quota?.period === '今天' && item.quota.done < item.quota.target
      }
      return item.type === 'remind' && !item.doneAt
    })
    .map((item) => itemEntry(item, '完成'))

  return sortBy([...dueThings, ...dueItems], byUrgency)
})

/** 逾期与今天的拆分，比「待处理」这个总数更能说明现在该先动哪一个 */
const overdueCount = computed(() => todayActions.value.filter((row) => urgency(row) < 0).length)
const dueTodayCount = computed(() => todayActions.value.filter((row) => urgency(row) === 0).length)

/** 连续有完成的天数：今天还没完成就从昨天往前数，断一天就停 */
const streakDays = computed(() => {
  let cursor = new Date()
  if (!hasDone(cursor)) {
    cursor.setDate(cursor.getDate() - 1)
  }
  let streak = 0
  for (let step = 0; step < 60; step += 1) {
    if (!hasDone(cursor)) {
      break
    }
    streak += 1
    cursor = new Date(cursor)
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
})

function hasDone(day: Date): boolean {
  return today.recordsOf(toKey(day)).some((row) => row.status === 'done')
}

/** 正在使用的物件与常驻进度项，预览优先覆盖不同形态和进度类型 */
const inProgress = computed<HomeEntry[]>(() => {
  const thingRows = sortBy(
    things.value.filter((thing) => {
      if (thing.form === 'archive') {
        return false
      }
      if (thing.paused) {
        return true
      }
      const left = today.remainingOf(thing)
      return left > 7 || (left > 0 && (thing.stock ?? 0) > 0)
    }),
    (left, right) => today.remainingOf(left) - today.remainingOf(right),
  ).map((thing) => {
    const entry = thingEntry(thing)
    if (thing.paused) {
      return entry
    }
    if (thing.form === 'replace' && thing.usedDays !== undefined) {
      entry.value = `已用 ${thing.usedDays} 天`
    } else if (thing.form === 'consume' && (thing.stock ?? 0) > 0) {
      entry.value += ` · 囤 ${thing.stock} 件`
    }
    return entry
  })

  const itemRows = sortBy(
    items.value
      .filter((item) => {
        if (linkedItemIds.value.has(item.id)) {
          return false
        }
        if (item.paused) {
          return item.type === 'cycle' || item.type === 'frequency' || item.type === 'total'
        }
        if (item.type === 'cycle') {
          return (item.daysLeft ?? 99) > 7
        }
        return item.type === 'frequency' || item.type === 'total'
      })
      .map((item) => itemEntry(item)),
    byUrgency,
  )

  const buckets = [
    thingRows.filter((row) => row.thing?.form === 'replace'),
    thingRows.filter((row) => row.thing?.form === 'consume'),
    itemRows.filter((row) => row.item?.type === 'frequency'),
    itemRows.filter((row) => row.item?.type === 'total'),
    itemRows.filter((row) => row.item?.type === 'cycle'),
  ]
  const head = buckets.map((bucket) => bucket[0]).filter((row): row is HomeEntry => Boolean(row))
  const picked = new Set(head.map((row) => row.id))

  return [...head, ...[...thingRows, ...itemRows].filter((row) => !picked.has(row.id))]
})

/** 格子里的进度条：物件按已用天数，频次按额度，累计按目标 */
function progressRatio(entry: HomeEntry): number {
  const { thing } = entry
  if (thing) {
    const span = thing.spanDays ?? 0
    if (span <= 0) {
      return 0
    }
    const used = thing.form === 'consume' ? span - (thing.daysLeft ?? 0) : (thing.usedDays ?? 0)
    return Math.min(1, Math.max(0, used / span))
  }

  const { item } = entry
  if (!item) {
    return 0
  }
  if (item.type === 'frequency' && item.quota) {
    return item.quota.target > 0 ? Math.min(1, item.quota.done / item.quota.target) : 0
  }
  if (item.type === 'total' && item.progress) {
    return item.progress.target > 0 ? Math.min(1, item.progress.value / item.progress.target) : 0
  }
  const total = item.totalDays ?? 0
  if (total > 0 && item.daysLeft !== undefined) {
    return Math.min(1, Math.max(0, (total - item.daysLeft) / total))
  }
  return 0
}

/** 环心显示的整数百分比 */
function percentOf(entry: HomeEntry): string {
  return `${Math.round(progressRatio(entry) * 100)}`
}

/** 未来七天的期限与可预测补货提醒 */
const upcoming = computed<HomeEntry[]>(() => {
  const nearThings = things.value
    .filter((thing) => {
      if (thing.form === 'archive' || thing.paused || thing.doneAt) {
        return false
      }
      const left = today.remainingOf(thing)
      if (left < 1 || left > 7) {
        return false
      }
      return thing.form !== 'consume' || (thing.stock ?? 0) === 0
    })
    .map((thing) => thingEntry(thing))

  const nearItems = items.value
    .filter((item) => {
      if (item.paused || item.doneAt || linkedItemIds.value.has(item.id)) {
        return false
      }
      if (item.type !== 'once' && item.type !== 'cycle') {
        return false
      }
      const left = item.daysLeft
      return left !== undefined && left >= 1 && left <= 7
    })
    .map((item) => itemEntry(item))

  return sortBy([...nearThings, ...nearItems], byUrgency)
})

/* ── 今天已完成：物件事件与事项记录合并 ───────────── */

const doneRows = computed(() =>
  sortBy(
    [
      ...doneThings.value.map((thing: TempoThing) => ({
        id: `t-${thing.id}`,
        meta: '物件',
        time: thing.doneAt ?? '',
        title: thing.title,
        typeKey: (thing.form === 'consume' ? 'consume' : 'replace') as TypeKey,
      })),
      ...doneList.value.map((item: TempoItem) => ({
        id: `i-${item.id}`,
        meta: typeName(item.type),
        time: item.doneAt ?? '',
        title: item.title,
        typeKey: item.type,
      })),
    ],
    (left, right) => right.time.localeCompare(left.time),
  ),
)

interface TabBadge {
  value: number
  max: number
  type: 'info' | 'primary' | 'success' | 'warning' | 'danger',
  shape: 'bubble' | 'square',
  hidden?: boolean
  border?: boolean
}

/** 角标口径：0 不显示（showZero 默认关），两位数收成 9+，灰底不抢墨色标题 */
function tabBadge(value: number): TabBadge {
  return { max: 9, type: 'info', value, shape: 'square', border: true}
}

/** 标题只留文字，计数交给 badge-props 的角标，不用再拼字符串 */
const tabTitles: Record<TabKey, string> = {
  action: '要处理',
  done: '已完成',
  progress: '正在进行',
  upcoming: '即将到期',
}

const tabBadges = computed<Record<TabKey, TabBadge>>(() => ({
  action: tabBadge(todayActions.value.length),
  done: tabBadge(doneRows.value.length),
  progress: tabBadge(inProgress.value.length),
  upcoming: tabBadge(upcoming.value.length),
}))

/* ── 物件面板 ─────────────────────────────────── */

const activeThing = ref<TempoThing | null>(null)
const sheetVisible = ref(false)

const sheetSub = computed(() => {
  const thing = activeThing.value
  if (!thing) {
    return ''
  }
  const form = thing.form === 'consume' ? '消耗品' : '更换物件'
  return [form, displayCategory(thing.category), thing.place].filter(Boolean).join(' · ')
})

const sheetCells = computed(() => {
  const thing = activeThing.value
  if (!thing) {
    return []
  }
  if (thing.form === 'consume') {
    return [
      { label: '单件可用', value: `${thing.spanDays ?? 0} 天` },
      { label: '库存', value: `${thing.stock ?? 0} 件` },
      { label: '上次购买', value: thing.lastAt ?? '未记录' },
      { label: '上次价格', value: thing.lastPrice ? `¥${thing.lastPrice}` : '未记录' },
    ]
  }
  return [
    { label: '更换间隔', value: `每 ${thing.spanDays ?? 0} 天` },
    { label: '已用', value: `${thing.usedDays ?? 0} 天` },
    { label: '上次更换', value: thing.lastAt ?? '未记录' },
    { label: '位置', value: thing.place ?? '未记录' },
  ]
})

const sheetNote = computed(() => {
  const thing = activeThing.value
  if (!thing) {
    return ''
  }
  if (thing.form === 'consume') {
    return '按历史单件天数估算，开封一件库存自动减一'
  }
  return thing.lastAt ? `换新后归零重算，上次 ${thing.lastAt}` : '换新后归零重算'
})

function openThing(thing: TempoThing) {
  activeThing.value = thing
  sheetVisible.value = true
}

function openEntry(entry: HomeEntry) {
  if (entry.thing) {
    openThing(entry.thing)
  } else if (entry.item) {
    goDetail(entry.item)
  }
}

function handleEntry(entry: HomeEntry) {
  if (entry.thing) {
    openThing(entry.thing)
  } else if (entry.item) {
    finishItem(entry.item)
  }
}

function doReplace() {
  if (!activeThing.value) {
    return
  }
  today.replaceThing(activeThing.value)
  sheetVisible.value = false
  toast.success('已换新，下一轮从现在开始')
}

function doFinish() {
  if (!activeThing.value) {
    return
  }
  today.finishThing(activeThing.value)
  sheetVisible.value = false
  toast.info('已记为用完，记得补货')
}

function doRestock() {
  if (!activeThing.value) {
    return
  }
  today.restockThing(activeThing.value)
  sheetVisible.value = false
  toast.success('已入库，按新的一瓶重新计时')
}

function finishItem(item: TempoItem) {
  today.finish(item)
  toast.success('已完成')
}

/* ── 头部指标 ────────────────────────────────── */

function toKey(target: Date): string {
  const month = `${target.getMonth() + 1}`.padStart(2, '0')
  const day = `${target.getDate()}`.padStart(2, '0')
  return `${target.getFullYear()}-${month}-${day}`
}

/** 本周一到今天完成的条数，物件事件也算一条 */
const weekDone = computed(() => {
  const now = new Date()
  const offset = (now.getDay() + 6) % 7
  let sum = 0

  for (let index = 0; index <= offset; index += 1) {
    const day = new Date(now)
    day.setDate(now.getDate() - (offset - index))
    sum += today.recordsOf(toKey(day)).filter((row) => row.status === 'done').length
  }

  return sum
})

function goDetail(item: TempoItem) {
  uni.navigateTo({ url: `/pages/item/detail?id=${item.id}` })
}
</script>

<style lang="scss" scoped>
.page {
  box-sizing: border-box;
  width: 100%;
  max-width: 900rpx;
  min-height: 100vh;
  margin: 0 auto;
  padding: 16rpx 32rpx calc(48rpx + env(safe-area-inset-bottom));
  background: $tempo-bg;
}

/* 分段器上方只回答一件事：今天欠了多少、已经还了多少、连着坚持了几天 */
.overview {
  display: flex;
  gap: 28rpx;
  align-items: baseline;
  padding: 12rpx 4rpx 0;
}

.metric {
  display: flex;
  gap: 8rpx;
  align-items: baseline;
}

.metric-tail {
  margin-left: auto;
}

.metric-label {
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1.4;
}

.metric-num {
  color: $tempo-ink;
  font-size: 34rpx;
  font-weight: 600;
  line-height: 1.2;
}

.metric-num.is-late {
  color: $tempo-red;
}

.tabs {
  margin-top: 24rpx;
  overflow: hidden;
  border-radius: 12rpx;
}

.tab-body {
  margin-top: 24rpx;
}

.panel {
  overflow: hidden;
  border-radius: 8px;
  background: $tempo-panel;
}

.empty-panel {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 240rpx;
  padding: 16rpx 32rpx;
}

.empty-text {
  color: $tempo-ink3;
  font-size: 26rpx;
  line-height: 1.6;
}

/* 两列格子：用百分比分宽，避免 calc 里混 rpx 在 H5 与小程序两端表现不一致 */
.grid {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  row-gap: 16rpx;
}

.grid-item {
  display: flex;
  width: 49%;
}

/* 卡片直接写在本页：小程序里自定义组件节点是行内节点，
   放在 flex 容器里只会按内容宽度收缩，两列宽度会塌掉 */
.card {
  box-sizing: border-box;
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 8rpx;
  padding: 24rpx;
  border-radius: 8px;
  background: $tempo-panel;
}

.card-hover {
  background: $tempo-fill;
}

.card-head {
  display: flex;
  gap: 8rpx;
  align-items: flex-start;
}

.card-ring {
  flex-shrink: 0;
}

.card-copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4rpx;
  min-width: 0;
  padding-top: 2rpx;
}

.card-title {
  overflow: hidden;
  min-width: 0;
  color: $tempo-ink;
  font-size: 28rpx;
  font-weight: 500;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-cat {
  overflow: hidden;
  color: $tempo-ink3;
  font-size: 21rpx;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-value {
  margin-top: auto;
  overflow: hidden;
  color: $tempo-ink2;
  font-size: 24rpx;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-value.is-overdue {
  color: $tempo-red;
}

.card-value.is-soon {
  color: $tempo-amber;
}

/* 即将到期的倒数块与已完成的时间块，都占左区固定宽度 */
.lead-days {
  min-width: 36rpx;
  color: $tempo-ink;
  font-size: 32rpx;
  font-weight: 600;
  line-height: 1.5;
  text-align: right;
}

.lead-unit {
  margin-left: 4rpx;
  color: $tempo-ink3;
  font-size: 20rpx;
  line-height: 1.5;
}

.lead-time {
  width: 100rpx;
  color: $tempo-ink3;
  font-size: 26rpx;
  line-height: 1.5;
}

/* 物件面板 */
.sheet {
  padding: 40rpx 32rpx calc(24rpx + env(safe-area-inset-bottom));
}

.sheet-title {
  display: block;
  color: $tempo-ink;
  font-size: 36rpx;
  font-weight: 600;
  line-height: 1.3;
}

.sheet-sub {
  display: block;
  margin-top: 6rpx;
  color: $tempo-ink3;
  font-size: 23rpx;
  line-height: 1.4;
}

.sheet-panel {
  margin-top: 24rpx;
}

.sheet-note {
  display: block;
  margin: 16rpx 8rpx 0;
  color: $tempo-ink3;
  font-size: 22rpx;
  line-height: 1.4;
}

.sheet-foot {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  margin-top: 32rpx;
}
</style>
