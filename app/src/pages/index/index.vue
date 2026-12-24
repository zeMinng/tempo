<template>
  <view class="page">
    <!-- 摘要：只留今日进度 + 最近到期；待处理/逾期/本周完成跟着各自区块走 -->
    <view class="focus">
      <view class="focus-line">
        <text class="focus-label">今日完成</text>
        <text class="focus-value">{{ doneToday }} / {{ todayTotal }} 项</text>
      </view>
      <text class="focus-foot">{{ footText }}</text>
    </view>

    <!-- 两个主操作：主按钮实心，次按钮描边 -->
    <view class="quick">
      <wd-button type="primary" size="large" block icon="plus" @click="createTask"
        >新建事项</wd-button
      >
      <wd-button variant="plain" size="large" block icon="gift" @click="comingSoon('添加物件')">
        添加物件
      </wd-button>
    </view>

    <!-- 本周：日期条筛选 + 同一套行 -->
    <wd-card custom-class="sec-card">
      <template #title>
        <view class="sec-head">
          <text class="sec-title"
            >本周<text class="sec-count">{{ dayRows.length }}</text></text
          >
          <view class="sec-right">
            <text class="sec-meta"> 待处理 {{ actionCount }} · 逾期 {{ overdueCount }} </text>
          </view>
        </view>
      </template>

      <view class="card">
        <view class="days">
          <view
            v-for="day in days"
            :key="day.offset"
            class="day"
            :class="{ 'is-active': day.offset === dayOffset, 'is-today': day.offset === 0 }"
            @click="selectDay(day.offset)"
          >
            <text class="day-week">{{ day.week }}</text>
            <text class="day-num">{{ day.date }}</text>
            <view class="day-dot" />
          </view>
        </view>

        <view v-if="fallback" class="hint">今天没有安排 · 以下是本周</view>

        <wd-cell-group v-if="dayRows.length" size="large">
          <wd-cell
            v-for="(row, index) in dayRows"
            :key="row.id"
            :border="index > 0"
            :custom-style="toneStyleOf(row)"
            :label="labelOf(row)"
            :title="row.title"
            :value="row.stateText"
            ellipsis
            is-link
            @click="open(row)"
          />
        </wd-cell-group>

        <wd-empty v-else :tip="emptyTip" />
      </view>
    </wd-card>

    <!-- 在推进：没到期但已经开工的事，首页此前完全看不到 -->
    <wd-card custom-class="sec-card">
      <template #title>
        <view class="sec-head">
          <text class="sec-title"
            >在推进<text class="sec-count">{{ progressCount }}</text></text
          >
        </view>
      </template>

      <view class="card">
        <wd-cell-group v-if="progressRows.length" size="large">
          <wd-cell
            v-for="(row, index) in progressRows"
            :key="row.id"
            :border="index > 0"
            :label="labelOf(row)"
            :title="row.title"
            :value="progressValueOf(row)"
            ellipsis
            is-link
            @click="open(row)"
          />
        </wd-cell-group>
        <wd-empty v-else tip="没有在推进的事" />

        <view v-if="progressRest > 0 || progressExpanded" class="more" @click="toggleProgress">
          <text>{{ progressExpanded ? '收起' : `展开其余 ${progressRest} 项` }}</text>
          <wd-icon :name="progressExpanded ? 'arrow-up' : 'arrow-down'" size="14px" />
        </view>
      </view>
    </wd-card>

    <!-- 物件状态：进度条代替图标，读数比装饰有用 -->
    <wd-card custom-class="sec-card">
      <template #title>
        <view class="sec-head">
          <text class="sec-title">物件状态</text>
        </view>
      </template>

      <view v-if="supplyCards.length" class="objects">
        <view v-for="card in supplyCards" :key="card.id" class="object" @click="openSupply(card)">
          <text class="obj-name">{{ card.title }}</text>
          <wd-progress
            :class="card.tone === 'soon' ? 'obj-progress is-soon' : 'obj-progress'"
            :percentage="card.percent"
            hide-text
          />
          <text class="obj-meta" :class="{ 'is-amber': card.tone === 'soon' }">{{
            card.text
          }}</text>
        </view>
      </view>

      <view v-else class="card">
        <wd-empty tip="还没有更换或消耗型物件" />
      </view>
    </wd-card>

    <!-- 最近动态 -->
    <wd-card custom-class="sec-card">
      <template #title>
        <view class="sec-head">
          <text class="sec-title">最近动态</text>
          <view class="sec-right">
            <text class="sec-meta">本周完成 {{ weekDone }}</text>
          </view>
        </view>
      </template>

      <view class="card">
        <wd-cell-group v-if="recent.length" size="large">
          <wd-cell
            v-for="(record, index) in recent"
            :key="record.id"
            :border="index > 0"
            :title="record.title"
            :value="record.time"
            ellipsis
          />
        </wd-cell-group>
        <wd-empty v-else tip="今天还没有完成记录" />
      </view>
    </wd-card>

    <wd-toast selector="home" />
  </view>
</template>

<script setup lang="ts">
import { onPageScroll, onShow } from '@dcloudio/uni-app'
import { useToast } from '@wot-ui/ui'
import { storeToRefs } from 'pinia'
import { computed, ref } from 'vue'

import { getSupplies, getSupplyLogs } from '@/api/supply'
import { getTaskLogs, getTasks } from '@/api/task'
import { useAuthGuard } from '@/composables/use-auth-guard'
import type { TempoSupply } from '@/types/supply'
import dayjs from '@/utils/date'
import { buildBuckets, buildSupplyEntry, type HomeEntry, leadOf } from '@/utils/home-entry'
import { useTodayStore } from '@/store/modules/today'
const todayStore = useTodayStore()
useAuthGuard()

onShow(() => {
  // 跨零点回到首页时，标题与“今天”要跟着系统日期重算
  dayOffset.value = 0
  uni.setNavigationBarTitle({ title: dayjs().format('M月D日') })
  initView()
})

let navScrolled: boolean | null = null
onPageScroll((event) => {
  const scrolled = event.scrollTop > 24
  if (scrolled === navScrolled) return
  navScrolled = scrolled
  uni.setNavigationBarColor({
    frontColor: '#000000',
    backgroundColor: scrolled ? '#FFFFFF' : '#F7F7F7',
  })
})

async function initView() {
  const now = dayjs()
  const end = now.format('YYYY-MM-DD')
  const start = now.subtract(6, 'day').format('YYYY-MM-DD')

  const [tasksResult, suppliesResult, taskLogsResult, supplyLogsResult] = await Promise.allSettled([
    getTasks(),
    getSupplies(),
    getTaskLogs({ start, end }),
    getSupplyLogs({ start, end }),
  ])

  todayStore.setTasks(tasksResult.status === 'fulfilled' ? tasksResult.value : [])
  todayStore.setSupplies(suppliesResult.status === 'fulfilled' ? suppliesResult.value : [])
  todayStore.setRecords(start, end, [
    ...(taskLogsResult.status === 'fulfilled' ? taskLogsResult.value : []),
    ...(supplyLogsResult.status === 'fulfilled' ? supplyLogsResult.value : []),
  ])
}

/** 完成度 */
/** 事与物分家：事走今天/本周/在推进，物只在物件状态，避免同一行出现两次 */
function onlyTasks(rows: HomeEntry[]): HomeEntry[] {
  return rows.filter((row) => row.kind === 'task')
}

const taskBuckets = computed(() => ({
  action: onlyTasks(buckets.value.action),
  progress: onlyTasks(buckets.value.progress),
  upcoming: onlyTasks(buckets.value.upcoming),
}))

const todayRecords = computed(() =>
todayStore.recordsOf(dayjs().format('YYYY-MM-DD')).filter((row) => row.status === 'done'),
)
const actionCount = computed(() => taskBuckets.value.action.length)
console.log('%c [ todayRecords ]-217', 'font-size:13px; background:pink; color:#bf2c9f;', todayRecords)
const doneToday = computed(() => todayRecords.value.length)
const todayTotal = computed(() => doneToday.value + actionCount.value)
const footText = computed(() => {
  const [next] = weekEntries.value
  return next ? `最近到期 ${next.stateText} · ${next.title}` : '接下来七天没有安排'
})


const toast = useToast('home')
const { tasks, supplies } = storeToRefs(todayStore)

const WEEK_LABELS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

/* ── 分区：与清单页同一套判定，首页不再自己算一遍 ── */

const buckets = computed(() => buildBuckets(tasks.value, supplies.value))


const overdueCount = computed(
  () => taskBuckets.value.action.filter((row) => (row.daysLeft ?? 0) < 0).length,
)

/** 本周视图：要处理 + 七天内的都进这张卡，按剩余天数排 */
const weekEntries = computed<HomeEntry[]>(() =>
  [...taskBuckets.value.action, ...taskBuckets.value.upcoming]
    // eslint-disable-next-line unicorn/no-array-sort -- 已复制一份，不动 bucket 原数组
    .sort((left, right) => (left.daysLeft ?? 99) - (right.daysLeft ?? 99)),
)

const weekCount = computed(() => weekEntries.value.length)


/** 本周完成：今天往前数七天，记录不落库也算得出来 */
const weekDone = computed(() => {
  let count = 0
  for (let back = 0; back < 7; back += 1) {
    const key = dayjs().subtract(back, 'day').format('YYYY-MM-DD')
    count += todayStore.recordsOf(key).filter((row) => row.status === 'done').length
  }
  return count
})



/* ── 日期条 ───────────────────────────────── */

const dayOffset = ref(0)

const days = computed(() =>
  Array.from({ length: 7 }, (unused, index) => {
    const date = dayjs().add(index, 'day')
    return {
      date: date.date(),
      offset: index,
      week: index === 0 ? '今' : WEEK_LABELS[date.day()].slice(1),
    }
  }),
)

const emptyTip = computed(() =>
  dayOffset.value === 0
    ? '今天没有要处理的事'
    : `${dayjs().add(dayOffset.value, 'day').format('M月D日')}没有安排`,
)

/** 今天看 action 分区（与“待处理”同口径），其它日期按剩余天数取 */
const filteredRows = computed<HomeEntry[]>(() =>
  dayOffset.value === 0
    ? taskBuckets.value.action
    : weekEntries.value.filter((row) => row.daysLeft === dayOffset.value),
)

/** 今天为空时退一步给整周，别让首屏空着 */
const fallback = computed(
  () => dayOffset.value === 0 && filteredRows.value.length === 0 && weekCount.value > 0,
)
const dayRows = computed(() => (fallback.value ? weekEntries.value : filteredRows.value))

function selectDay(offset: number) {
  dayOffset.value = offset
}

/* ── 在推进 ───────────────────────────────── */

const PROGRESS_PREVIEW = 5
const progressExpanded = ref(false)

const progressCount = computed(() => taskBuckets.value.progress.length)

const progressRows = computed<HomeEntry[]>(() =>
  progressExpanded.value
    ? taskBuckets.value.progress
    : taskBuckets.value.progress.slice(0, PROGRESS_PREVIEW),
)

const progressRest = computed(() => Math.max(0, progressCount.value - PROGRESS_PREVIEW))

function toggleProgress() {
  progressExpanded.value = !progressExpanded.value
}

/** 正在进行的右侧读数：百分比；一次性没有推进概念，给横杠 */
function progressValueOf(row: HomeEntry): string {
  const lead = leadOf('progress', row)
  return lead.unit ? `${lead.value}${lead.unit}` : lead.value
}

/* ── 物件状态 ─────────────────────────────── */

interface SupplyCard {
  daysLeft: number
  id: string
  percent: number
  text: string
  title: string
  tone?: 'overdue' | 'soon'
}

const supplyCards = computed<SupplyCard[]>(() =>
  supplies.value
    .map((thing: TempoSupply) => {
      const entry = buildSupplyEntry(thing)
      return {
        daysLeft: entry.daysLeft ?? 0,
        id: thing.id,
        percent: Math.round(entry.ratio * 100),
        text: entry.stateText,
        title: thing.title,
        tone: entry.tone,
      }
    })
    // eslint-disable-next-line unicorn/no-array-sort -- 新数组，可以原地排
    .sort((left, right) => left.daysLeft - right.daysLeft),
)

/* ── 动态 ─────────────────────────────────── */

const recent = computed(() => todayRecords.value.slice(0, 5))

/* ── 行渲染 ───────────────────────────────── */

function labelOf(row: HomeEntry): string {
  return `${row.typeLabel} · ${row.category}`
}

/** 行尾色靠 CSS 变量注入：wd-cell 是虚拟节点组件，样式只能落在根节点上，色值仍留在 scss */
function toneStyleOf(row: HomeEntry): string {
  return row.tone ? `--wot-cell-value-color: var(--tone-${row.tone})` : ''
}

function open(row: HomeEntry) {
  const url = row.supply
    ? `/packageRecord/pages/supply/detail?id=${row.supply.id}`
    : `/packageRecord/pages/task/detail?id=${row.task?.id ?? ''}`
  uni.navigateTo({ url })
}

function openSupply(card: SupplyCard) {
  uni.navigateTo({ url: `/packageRecord/pages/supply/detail?id=${card.id}` })
}

/* ── 动作 ─────────────────────────────────── */

function createTask() {
  uni.navigateTo({ url: '/packageRecord/pages/task/entry' })
}

function comingSoon(name: string) {
  toast.info(`${name}功能即将开放`)
}
</script>

<style lang="scss" scoped>
.page {
  width: 100%;
  padding: 12rpx 32rpx calc(56rpx + env(safe-area-inset-bottom));
}

/* 数字一律等宽，滚动与刷新时不跳位 */
.hero-num,
.hero-pct-num,
.metric-value,
.day-num {
  font-variant-numeric: tabular-nums;
}

/* ── 摘要：无卡两行，只留今日进度与最近到期 ── */
.focus {
  margin-bottom: 20rpx;
}

.focus-line {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.focus-label {
  font-size: 26rpx;
  color: $tempo-ink2;
}

.focus-value {
  font-size: 30rpx;
  font-weight: 600;
  color: $tempo-ink;
  font-variant-numeric: tabular-nums;
}

.focus-foot {
  display: block;
  margin-top: 6rpx;
  font-size: 24rpx;
  color: $tempo-ink3;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* ── 主操作 ── */
.quick {
  display: flex;
  gap: 12rpx;
  margin-bottom: 44rpx;

  :deep(.wd-button) {
    flex: 1;
  }
}

/* ── 区块卡：wd-card 承载标题 + 内容 ── */
:deep(.sec-card) {
  margin: 0 0 44rpx;
  border-radius: $tempo-radius-sm;
  background: $tempo-panel;
  box-shadow: none;
}

:deep(.sec-card .wd-card__title) {
  padding: 0;
}

:deep(.sec-card .wd-card__content) {
  padding: 0;
}

.sec-card .card {
  border-radius: 0;
  background: transparent;
}

.sec-head {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  min-height: 64rpx;
  padding: 22rpx 28rpx 16rpx;
  border-bottom: 1px solid $tempo-line;
}

.sec-title {
  font-size: 36rpx;
  font-weight: 600;
  letter-spacing: -0.6rpx;
  color: $tempo-ink;
}

.sec-count {
  margin-left: 10rpx;
  font-size: 26rpx;
  font-weight: 400;
  color: $tempo-ink2;
}

.sec-right {
  display: flex;
  align-items: baseline;
  gap: 18rpx;
}

.sec-meta {
  font-size: 24rpx;
  color: $tempo-ink3;
  font-variant-numeric: tabular-nums;
}

/* ── 卡片与行 ── */
.card {
  overflow: hidden;
  border-radius: $tempo-radius-sm;
  background: $tempo-panel;

  :deep(.wd-cell-group) {
    margin: 0;
  }

  :deep(.wd-cell-group__body) {
    border-radius: 0;
  }

  /* 行高与全站一致，标题与副行都必须单行 */
  :deep(.wd-cell) {
    min-height: 112rpx;
  }

  :deep(.wd-cell__title) {
    flex: 1;
    min-width: 0;
    font-size: 30rpx;
    font-weight: 500;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  :deep(.wd-cell__label) {
    font-size: 24rpx;
    color: $tempo-ink2;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  :deep(.wd-cell__value) {
    font-size: 28rpx;
  }

  :deep(.wd-cell__right) {
    flex: none;
  }

  /* 空态是卡内元素，图标收到与行同高，别抢镜 */
  :deep(.wd-empty) {
    padding: 24rpx 0;
  }

  :deep(.wd-empty__image) {
    width: 72rpx;
    height: 72rpx;
  }

  :deep(.wd-empty__tip) {
    margin-top: 12rpx;
    font-size: 26rpx;
    color: $tempo-ink2;
  }

  /* 行尾读数默认用次级墨色，逾期/临期由变量覆盖 */
  --wot-cell-value-color: #{$tempo-ink2};
  --tone-overdue: #{$tempo-red};
  --tone-soon: #{$tempo-amber};
}

/* ── 日期条 ── */
.days {
  display: flex;
  gap: 2rpx;
  padding: 16rpx 12rpx 12rpx;
  border-bottom: 1rpx solid $tempo-line;
}

.day {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6rpx;
  min-height: 100rpx;
  padding: 12rpx 0 10rpx;
  border-radius: 14rpx;
  color: $tempo-ink3;

  &-week {
    font-size: 22rpx;
    color: $tempo-ink2;
  }

  &-num {
    font-size: 30rpx;
    font-weight: 500;
    color: $tempo-ink;
  }

  &-dot {
    width: 6rpx;
    height: 6rpx;
    border-radius: 50%;
    background: transparent;
  }

  &.is-today .day-dot {
    background: $tempo-ink3;
  }

  &.is-today:not(.is-active) .day-num {
    font-weight: 600;
    color: $tempo-ink;
  }

  &.is-active {
    background: $tempo-ink;

    .day-week,
    .day-num {
      color: #fff;
    }

    .day-dot {
      background: #fff;
    }
  }
}

.hint {
  padding: 18rpx 28rpx 0;
  font-size: 22rpx;
  color: $tempo-ink3;
}

/* 展开更多：一行文字，点击区整行 */
.more {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
  padding: 26rpx 0;
  border-top: 1rpx solid $tempo-line;
  font-size: 28rpx;
  color: $tempo-ink;

  &:active {
    background: $tempo-fill;
  }
}

/* ── 物件 ── */
.objects {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
  padding: 18rpx 24rpx 24rpx;
}

.object {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  width: calc(50% - 6rpx);
  min-height: 164rpx;
  padding: 22rpx 22rpx 20rpx;
  border-radius: $tempo-radius-sm;
  background: $tempo-fill;

  &:active {
    background: $tempo-fill;
  }
}

.obj-name {
  display: block;
  font-size: 26rpx;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: $tempo-ink;
}

.obj-progress {
  display: block;
  margin: 22rpx 0 16rpx;

  :deep(.wd-progress__outer) {
    height: 6rpx;
    border-radius: 6rpx;
    background: $tempo-fill2;
  }

  :deep(.wd-progress__inner) {
    height: 6rpx;
    border-radius: 6rpx;
    background: $tempo-blue;
  }

  &.is-soon :deep(.wd-progress__inner) {
    background: $tempo-amber;
  }
}

.obj-meta {
  display: block;
  margin-top: auto;
  font-size: 24rpx;
  color: $tempo-ink2;

  &.is-amber {
    color: $tempo-amber;
  }
}
</style>
