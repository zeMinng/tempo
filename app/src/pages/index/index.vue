<template>
  <view class="page">
    <view class="head">
      <view class="head-stat">
        <text class="head-label">本周完成</text>
        <text class="head-value">{{ weekDone }}</text>
        <text class="head-label">项</text>
      </view>
      <view class="cal-btn" @click="openCalendar()">
        <text class="cal-btn-text">日历</text>
        <text class="cal-btn-arrow">›</text>
      </view>
    </view>

    <wd-segmented
      :options="topTabs"
      :value="activeTab"
      custom-class="seg"
      theme="card"
      @change="onTabChange"
    >
      <template #label="{ option }">
        <view class="seg-label">
          <text class="seg-text">{{ option.payload.label }}</text>
          <text v-if="option.payload.count" class="seg-count">{{ option.payload.count }}</text>
        </view>
      </template>
    </wd-segmented>

    <!-- 今天：只回答"现在该干什么"，逾期在最上，然后是今天的 -->
    <view v-if="activeTab === 'today'" class="body">
      <template v-if="overdueList.length">
        <SectionHead :note="`${overdueList.length} 项`" title="逾期" />
        <view class="cards">
          <ItemCard v-for="item in overdueList" :key="item.id" :item="item" @open="goDetail" />
        </view>
      </template>

      <SectionHead :note="`${todayList.length} 项`" title="今天" />
      <view class="cards">
        <ItemCard v-for="item in todayList" :key="item.id" :item="item" @open="goDetail" />
        <view v-if="!todayList.length" class="empty">
          <text class="empty-text">今天没有要做的事</text>
        </view>
      </view>
    </view>

    <!-- 全部：台账，六个类型横滑切换 -->
    <view v-else class="body">
      <scroll-view class="tabs" :show-scrollbar="false" scroll-x>
        <view class="tabs-inner">
          <view
            v-for="tab in typeTabs"
            :key="tab.key"
            class="tab"
            :class="{ 'is-active': activeType === tab.key }"
            @click="pickType(tab.key)"
          >
            <text class="tab-name">{{ tab.label }}</text>
            <text class="tab-count">{{ tab.count }}</text>
          </view>
        </view>
      </scroll-view>

      <view class="cards type-cards">
        <ItemCard v-for="item in visibleList" :key="item.id" :item="item" @open="goDetail" />
        <view v-if="!visibleList.length" class="empty">
          <text class="empty-text">这一类还没有事项</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { onShow } from '@dcloudio/uni-app'
import { storeToRefs } from 'pinia'
import { computed, ref } from 'vue'

import ItemCard from '@/components/today/ItemCard.vue'
import SectionHead from '@/components/today/SectionHead.vue'
import { useAuthGuard } from '@/composables/use-auth-guard'
import { useTodayStore } from '@/stores/today'
import type { ItemType, TempoItem } from '@/types/item'

const WEEK_LABELS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

useAuthGuard()

const today = useTodayStore()
const { doneList, items } = storeToRefs(today)

/** 日期放在原生导航栏标题位，跨天回前台会重新算；这里不许改成别的文案 */
function syncTitle() {
  const now = new Date()
  uni.setNavigationBarTitle({
    title: `${now.getMonth() + 1}月${now.getDate()}日 · ${WEEK_LABELS[now.getDay()]}`,
  })
}

onShow(() => syncTitle())

type TabName = 'all' | 'today'

const activeTab = ref<TabName>('today')

const doneIds = computed(() => new Set(doneList.value.map((row) => row.id)))

/** 未完成池：今天与全部共用，避免两处口径不一致 */
const pendingList = computed(() => {
  const done = doneIds.value
  return items.value.filter((item) => !done.has(item.id))
})

/** 逾期：只含有到期天数且已经过了的 */
const overdueList = computed(() =>
  pendingList.value
    .filter((item) => item.type !== 'frequency' && item.type !== 'total')
    .filter((item) => (item.daysLeft ?? 999) < 0)
    .toSorted((left, right) => (left.daysLeft ?? 0) - (right.daysLeft ?? 0)),
)

/** 今天：今天到期的周期与单次，加上所有提醒（提醒按天重复，默认今天要做） */
const todayList = computed(() =>
  pendingList.value
    .filter((item) => {
      if (item.type === 'remind') {
        return true
      }
      if (item.type === 'frequency' || item.type === 'total') {
        return false
      }
      return (item.daysLeft ?? 999) === 0
    })
    .toSorted((left, right) => dueOrder(left) - dueOrder(right)),
)

/** 提醒没有星期，排在今天的周期项之后 */
function dueOrder(item: TempoItem): number {
  return item.type === 'remind' ? 1 : 0
}

const topTabs = computed(() => [
  {
    payload: { count: overdueList.value.length + todayList.value.length, label: '今天' },
    value: 'today',
  },
  { payload: { count: pendingList.value.length, label: '全部' }, value: 'all' },
])

function onTabChange({ value }: { value: TabName }) {
  activeTab.value = value
  uni.pageScrollTo({ duration: 0, scrollTop: 0 })
}

/* ── 全部面板：按类型分 ───────────────────────── */

type TypeKey = 'all' | ItemType

const TYPE_TABS: { key: TypeKey; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'cycle', label: '周期' },
  { key: 'frequency', label: '频次' },
  { key: 'total', label: '累计' },
  { key: 'remind', label: '提醒' },
  { key: 'once', label: '单次' },
]

const activeType = ref<TypeKey>('all')

/** 排序权重：提醒今天就要做排 0，频次与累计无期限沉到最后 */
function typeOrder(item: TempoItem): number {
  if (item.type === 'remind') {
    return 0
  }
  return item.daysLeft ?? 999
}

const sortedAll = computed(() =>
  pendingList.value.toSorted((left, right) => typeOrder(left) - typeOrder(right)),
)

const visibleList = computed(() =>
  activeType.value === 'all'
    ? sortedAll.value
    : sortedAll.value.filter((item) => item.type === activeType.value),
)

const typeTabs = computed(() =>
  TYPE_TABS.map((tab) => ({
    ...tab,
    count:
      tab.key === 'all'
        ? pendingList.value.length
        : pendingList.value.filter((item) => item.type === tab.key).length,
  })),
)

function pickType(key: TypeKey) {
  activeType.value = key
  uni.pageScrollTo({ duration: 0, scrollTop: 0 })
}

function toKey(target: Date): string {
  const month = `${target.getMonth() + 1}`.padStart(2, '0')
  const day = `${target.getDate()}`.padStart(2, '0')
  return `${target.getFullYear()}-${month}-${day}`
}

/** 本周一到今天写下多少条完成，头部只放这个不和面板重复的指标 */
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

function openCalendar(date?: string) {
  const query = date ? `?date=${date}` : ''
  uni.navigateTo({ url: `/pages/calendar/index${query}` })
}
</script>

<style lang="scss" scoped>
.page {
  box-sizing: border-box;
  width: 100%;
  min-height: 100vh;
  margin: 0 auto;
  padding: 8rpx 0 calc(180rpx + env(safe-area-inset-bottom));
  background: $tempo-bg;
}

/* 头部只留一条工具栏：日期在导航栏标题上，这里放面板里没有的信息 */
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 0 32rpx;
  padding: 6rpx 2rpx 20rpx;
  border-bottom: 1rpx solid $tempo-line2;
}
.head-stat {
  display: flex;
  align-items: baseline;
  gap: 8rpx;
}
.head-label {
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1.4;
}
.head-value {
  color: $tempo-ink;
  font-size: 30rpx;
  font-weight: 600;
  line-height: 1.2;
}
.cal-btn {
  display: flex;
  align-items: center;
  gap: 4rpx;
  padding: 6rpx 16rpx;
  border: 1rpx solid $tempo-line2;
  border-radius: 8px;
  background: $tempo-panel;
}
.cal-btn-text {
  color: $tempo-ink2;
  font-size: 24rpx;
  line-height: 1.3;
}
.cal-btn-arrow {
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1;
}

/* 分段器：灰底 + 白滑块，选中黑字，与卡片 8px 圆角对齐 */
.seg {
  margin: 26rpx 32rpx 0;
  background: $tempo-fill;
  border-radius: 8px;
  --wot-segmented-bg: #{$tempo-fill};
  --wot-segmented-radius: 8px;
  --wot-segmented-item-bg-active: #{$tempo-panel};
  --wot-segmented-item-color: #{$tempo-ink3};
  --wot-segmented-item-color-active: #{$tempo-ink};
}
.seg :deep(.wd-segmented__item) {
  padding: 12rpx 0;
  font-size: 30rpx;
  color: $tempo-ink3;
}
.seg :deep(.wd-segmented__item.is-active) {
  color: $tempo-ink;
  font-weight: 600;
}
.seg :deep(.wd-segmented__slider) {
  background: $tempo-panel;
  box-shadow: 0 1rpx 4rpx rgba(0, 0, 0, 0.06);
}
.seg-label {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 6rpx;
}
.seg-text {
  color: inherit;
  font-size: 30rpx;
  line-height: 1.3;
}
.seg-count {
  color: $tempo-ink3;
  font-size: 22rpx;
  line-height: 1.3;
}

.body {
  margin-top: 4rpx;
  padding: 0 32rpx;
}

.cards {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}
.type-cards {
  margin-top: 20rpx;
}

/* 横滑胶囊：六个类型在窄屏也能放下 */
.tabs {
  width: 100%;
  margin-top: 22rpx;
  white-space: nowrap;
}
.tabs-inner {
  display: inline-flex;
  gap: 10rpx;
  padding-right: 8rpx;
}
.tab {
  display: inline-flex;
  flex-shrink: 0;
  align-items: baseline;
  gap: 6rpx;
  padding: 10rpx 16rpx;
  border: 1rpx solid $tempo-line2;
  border-radius: 999rpx;
  background: $tempo-panel;
  white-space: nowrap;
}
.tab.is-active {
  border-color: $tempo-ink;
  background: $tempo-ink;
}
.tab-name {
  color: $tempo-ink2;
  font-size: 26rpx;
  line-height: 1.3;
}
.tab-count {
  color: $tempo-ink3;
  font-size: 22rpx;
  line-height: 1.3;
}
.tab.is-active .tab-name {
  color: $tempo-panel;
  font-weight: 500;
}
.tab.is-active .tab-count {
  color: rgba(255, 255, 255, 0.55);
}

.empty {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 200rpx;
  border-radius: 8px;
  background: $tempo-panel;
}
.empty-text {
  color: $tempo-ink3;
  font-size: 26rpx;
  line-height: 1.7;
}
</style>
