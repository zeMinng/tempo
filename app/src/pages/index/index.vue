<template>
  <view class="page">
    <view class="head">
      <view class="week">
        <view
          v-for="day in weekDays"
          :key="day.key"
          class="week-day"
          :class="{ 'is-outside': !day.inMonth, 'is-today': day.isToday }"
        >
          <text class="week-num">{{ day.date }}</text>
        </view>
      </view>

      <SpaceSwitcher />
    </view>

    <view class="tabs">
      <view
        v-for="tab in TABS"
        :key="tab.name"
        class="tab"
        :class="{ 'is-active': activeTab === tab.name }"
        @click="setTab(tab.name)"
      >
        <view class="tab-inner">
          <text class="tab-text">{{ tab.label }}</text>
          <text v-if="tabCounts[tab.name]" class="tab-count">{{ tabCounts[tab.name] }}</text>
        </view>
        <view class="tab-line" />
      </view>
    </view>

    <view v-if="currentList.length" class="grid">
      <wd-grid :column="2" :gutter="6">
        <wd-grid-item v-for="item in currentList" :key="item.id" custom-class="cell">
          <TodayGrid :item="item" @open="goDetail" />
        </wd-grid-item>
      </wd-grid>
    </view>

    <view v-else class="panel">
      <view class="empty">
        <text class="empty-text">{{ emptyText }}</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { onShow } from '@dcloudio/uni-app'
import { storeToRefs } from 'pinia'
import { computed, ref } from 'vue'

import SpaceSwitcher from '@/components/SpaceSwitcher.vue'
import TodayGrid from '@/components/today/TodayGrid.vue'
import { useAuthGuard } from '@/composables/use-auth-guard'
import { useTodayStore } from '@/stores/today'
import type { TempoItem } from '@/types/item'

const WEEK_LABELS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

useAuthGuard()

const today = useTodayStore()
const { doneList, dueTodayList, mustDoList, overdueCount, overdueList, todayCount } =
  storeToRefs(today)

/** 日期放在原生导航栏标题位，跨天回前台会重新算 */
function syncTitle() {
  const now = new Date()
  uni.setNavigationBarTitle({
    title: `${now.getMonth() + 1}月${now.getDate()}日 · ${WEEK_LABELS[now.getDay()]}`,
  })
}

onShow(() => syncTitle())

const TABS = [
  { label: '今天', name: 'today' },
  { label: '逾期', name: 'overdue' },
  { label: '已完成', name: 'done' },
] as const

type TabName = (typeof TABS)[number]['name']

const activeTab = ref<TabName>('today')

const tabCounts = computed<Record<TabName, number>>(() => ({
  done: doneList.value.length,
  overdue: overdueCount.value,
  today: todayCount.value,
}))

/** 本周一至周日，今天实心；后续接入日期切换后可直接复用 */
const weekDays = computed(() => {
  const now = new Date()
  const offset = (now.getDay() + 6) % 7
  const monday = new Date(now)
  monday.setDate(now.getDate() - offset)

  return Array.from({ length: 7 }, (ignored, index) => {
    const day = new Date(monday)
    day.setDate(monday.getDate() + index)
    return {
      date: day.getDate(),
      inMonth: day.getMonth() === now.getMonth(),
      isToday: day.toDateString() === now.toDateString(),
      key: index,
    }
  })
})

/** 今天与今天到期合成一个列表，逾期与已完成各自独立 */
const currentList = computed<TempoItem[]>(() => {
  switch (activeTab.value) {
    case 'overdue': {
      return overdueList.value
    }
    case 'done': {
      return doneList.value
    }
    default: {
      return [...mustDoList.value, ...dueTodayList.value]
    }
  }
})

const emptyText = computed(() => {
  switch (activeTab.value) {
    case 'overdue': {
      return '没有逾期事项'
    }
    case 'done': {
      return '今天还没有完成的事项'
    }
    default: {
      return '今天没有安排'
    }
  }
})

function setTab(name: TabName) {
  activeTab.value = name
}

function goDetail(item: TempoItem) {
  uni.navigateTo({ url: `/pages/item/detail?id=${item.id}` })
}
</script>

<style lang="scss" scoped>
.page {
  box-sizing: border-box;
  width: 100%;
  min-height: 100vh;
  margin: 0 auto;
  padding: 8rpx 32rpx calc(48rpx + env(safe-area-inset-bottom));
  background: $tempo-bg;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12rpx 0 10rpx;
}

.week {
  display: flex;
  gap: 10rpx;
}
.week-day {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 52rpx;
  height: 52rpx;
  border-radius: 50%;
}
.week-num {
  color: $tempo-ink3;
  font-size: 28rpx;
  line-height: 1;
}
.week-day.is-outside .week-num {
  opacity: 0.45;
}
.week-day.is-today {
  background: $tempo-ink;
}
.week-day.is-today .week-num {
  color: $tempo-panel;
  font-weight: 600;
}

.tabs {
  display: flex;
  margin-top: 4rpx;
  border-bottom: 1rpx solid $tempo-line;
}
.tab {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  padding-top: 12rpx;
}
.tab-inner {
  display: flex;
  align-items: center;
  gap: 8rpx;
}
.tab-text {
  color: $tempo-ink3;
  font-size: 28rpx;
  line-height: 1.4;
}
.tab-count {
  color: $tempo-ink3;
  font-size: 22rpx;
  line-height: 1.4;
}
.tab.is-active .tab-text,
.tab.is-active .tab-count {
  color: $tempo-ink;
  font-weight: 600;
}
.tab-line {
  width: 40rpx;
  height: 4rpx;
  margin-top: 12rpx;
  border-radius: 2px;
  background: transparent;
}
.tab.is-active .tab-line {
  background: $tempo-ink;
}

/* wot-ui 卡片与宫格按 Tempo 规范改写：去阴影、8px 圆角、无外边距。
   .grid 由外层 view 承载，组件根在微信下是虚拟节点，样式钩子挂在 wrapper 上才稳定 */
.grid {
  margin-top: 16rpx;
  --wot-card-bg: #{$tempo-panel};
  --wot-card-radius: 8px;
  --wot-card-shadow: none;
  --wot-card-margin-horizontal: 0;
  --wot-card-margin-bottom: 0;
  --wot-card-content-padding: 0;
  --wot-grid-item-padding: 0;
  --wot-grid-item-bg: transparent;
}
/* 小程序里 CSS 变量不一定透传到组件内部，这里再显式兜一层 */
.grid :deep(.wd-grid-item__content) {
  align-items: stretch;
  justify-content: flex-start;
  padding: 0;
  background: transparent;
}
.grid :deep(.wd-card) {
  margin: 0;
  border-radius: 8px;
  background: $tempo-panel;
  box-shadow: none;
}
.grid :deep(.wd-card__content) {
  padding: 0;
}

.panel {
  margin-top: 12rpx;
  padding: 0 24rpx;
  border-radius: 8px;
  background: $tempo-panel;
}

.empty {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 200rpx;
}
.empty-text {
  color: $tempo-ink3;
  font-size: 26rpx;
  line-height: 1.6;
}
</style>
