<template>
  <view class="page">
    <view class="panel cal">
      <wd-calendar-view
        :key="calKey"
        v-model="selectedTs"
        type="date"
        :min-date="MIN_TS"
        :max-date="MAX_TS"
        :first-day-of-week="1"
        :show-panel-title="false"
        switch-mode="month"
        :formatter="dayFormatter"
      />
    </view>

    <view class="sec">
      <text class="sec-title">{{ selectedLabel }}</text>
      <text class="sec-note">{{
        selectedRecords.length ? `${selectedRecords.length} 条记录` : ''
      }}</text>
    </view>

    <view v-if="selectedRecords.length" class="panel list">
      <view
        v-for="record in selectedRecords"
        :key="record.id"
        class="row"
        :class="{ 'is-skipped': record.status === 'skipped' }"
      >
        <text class="time">{{ record.time }}</text>
        <view class="body">
          <view class="line">
            <text class="title">{{ record.title }}</text>
            <text v-if="record.status === 'skipped'" class="tag">跳过</text>
          </view>
          <text class="sub">{{ sub(record) }}</text>
        </view>
      </view>
    </view>

    <view v-else class="panel">
      <view class="empty">
        <text class="empty-text">这天没有记录</text>
      </view>
    </view>

    <text class="footnote">回看的是当天写入的记录，事项后来改名或删除都不会改写它。</text>
  </view>
</template>

<script setup lang="ts">
import { onLoad, onShow } from '@dcloudio/uni-app'
import type { CalendarDayItem } from '@wot-ui/ui/components/wd-calendar-view/types'
import { computed, ref, watch } from 'vue'

import { getSupplyLogs } from '@/api/supply'
import { getTaskLogs } from '@/api/task'
import { useTodayStore } from '@/store/modules/today'
import type { TempoRecord } from '@/types/record'

const WEEK_FULL = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

/** 记录按自然日存 YYYY-MM-DD，日历用当日零点的时间戳，两边都从这里对齐 */
function toKey(target: Date): string {
  const month = `${target.getMonth() + 1}`.padStart(2, '0')
  const day = `${target.getDate()}`.padStart(2, '0')
  return `${target.getFullYear()}-${month}-${day}`
}
function toStamp(target: Date): number {
  return new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime()
}

const today = useTodayStore()

/** 只回看，不让选未来：最晚今天，历史给足十年 */
const MAX_TS = toStamp(new Date())
const MIN_TS = toStamp(new Date(2015, 0, 1))
const TODAY_KEY = toKey(new Date(MAX_TS))

const selectedTs = ref(MAX_TS)
/** 从今天页的周日期条进来时选中的是别的月份，得让日历按新值重挂才停对月份 */
const calKey = ref(0)

const selected = computed(() => toKey(new Date(selectedTs.value)))
async function loadMonth() {
  const date = new Date(selectedTs.value)
  const start = toKey(new Date(date.getFullYear(), date.getMonth(), 1))
  const end = toKey(new Date(date.getFullYear(), date.getMonth() + 1, 0))
  const [taskRows, supplyRows] = await Promise.all([
    getTaskLogs({ start, end }),
    getSupplyLogs({ start, end }),
  ])
  today.setRecords(start, end, [...taskRows, ...supplyRows])
}
watch(selected, () => {
  void loadMonth()
})
onShow(() => {
  void loadMonth()
})
const selectedRecords = computed(() => today.recordsOf(selected.value))

onLoad((query) => {
  const date = typeof query?.date === 'string' ? query.date : ''
  const target = new Date(`${date}T00:00:00`)
  if (!date || Number.isNaN(target.getTime())) {
    return
  }
  selectedTs.value = toStamp(target)
  calKey.value += 1
})

const selectedLabel = computed(() => {
  const target = new Date(selectedTs.value)
  return `${target.getMonth() + 1}月${target.getDate()}日 · ${WEEK_FULL[target.getDay()]}`
})

/** 有记录的日子在格底点一个点，今天再额外描一圈；wot 的日期格会把 customClass 透传出来 */
function dayFormatter(day: CalendarDayItem): CalendarDayItem {
  const key = toKey(new Date(day.date))
  const classes = []
  if (today.recordDates.has(key)) {
    classes.push('has-record')
  }
  if (key === TODAY_KEY) {
    classes.push('is-today')
  }
  return classes.length ? { ...day, customClass: classes.join(' ') } : day
}

/** 记录副文：类别 + 当次执行字段，一行读完 */
function sub(record: TempoRecord): string {
  const parts = [record.category]
  if (record.fields?.length) {
    parts.push(
      record.fields.map((field) => `${field.label} ${field.value}${field.unit ?? ''}`).join(' · '),
    )
  }
  return parts.filter(Boolean).join(' · ')
}
</script>

<style lang="scss" scoped>
.page {
  box-sizing: border-box;
  width: 100%;
  min-height: 100vh;
  padding: 8rpx 32rpx calc(48rpx + env(safe-area-inset-bottom));
  background: $tempo-bg;
}

.panel {
  border-radius: 8px;
  background: $tempo-panel;
}

.cal {
  overflow: hidden;

  /* 面板默认按 60px 一行写死高度，5 行和 6 行的月份会差一行，这里让它跟着内容走 */
  :deep(.wd-month-panel__container) {
    height: auto !important;
  }

  :deep(.wd-calendar-view) {
    --wot-calendar-view-controls-padding: 12rpx 8rpx;
    --wot-calendar-view-control-icon-color: #{$tempo-ink3};
    --wot-calendar-view-weeks-padding: 16rpx 12rpx 4rpx;
    --wot-calendar-view-week-font-size: 20rpx;
    --wot-calendar-view-week-color: #{$tempo-ink3};
    --wot-calendar-view-item-padding: 0 12rpx 12rpx;
    --wot-calendar-view-day-height: 52px;
    --wot-calendar-view-day-font-size: 26rpx;
    --wot-calendar-view-day-color: #{$tempo-ink};
    --wot-calendar-view-color-active: #{$tempo-ink};
    --wot-calendar-view-color-selected: #{$tempo-panel};
    --wot-calendar-view-color-disabled: #{$tempo-ink3};
    --wot-calendar-view-border-radius-active: 8px;
  }

  /* 有记录：格底一个小点；今天有记录时就是常驻的那个点 */
  :deep(.wd-month__day.has-record)::after {
    position: absolute;
    bottom: 10rpx;
    left: 50%;
    width: 6rpx;
    height: 6rpx;
    border-radius: 50%;
    background: $tempo-ink3;
    content: '';
    transform: translateX(-50%);
  }

  /* 选中那格是深色底，点要反过来 */
  :deep(.wd-month__day.is-selected.has-record)::after {
    background: $tempo-panel;
  }

  /* 今天：没被选中时描一圈，用 inset 阴影免得文字挪位 */
  :deep(.wd-month__day.is-today:not(.is-selected) .wd-month__day-container) {
    border-radius: 8px;
    box-shadow: inset 0 0 0 1rpx $tempo-ink;
  }
}

.sec {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 32rpx 4rpx 14rpx;
}
.sec-title {
  color: $tempo-ink;
  font-size: 26rpx;
  font-weight: 600;
  line-height: 1.4;
}
.sec-note {
  color: $tempo-ink3;
  font-size: 22rpx;
  line-height: 1.4;
}

.list {
  padding: 0 24rpx;
}
.row {
  display: flex;
  align-items: flex-start;
  gap: 20rpx;
  padding: 22rpx 0;
  border-bottom: 1px solid $tempo-line;
}
.row:last-child {
  border-bottom: none;
}
.time {
  flex-shrink: 0;
  width: 76rpx;
  color: $tempo-ink3;
  font-size: 22rpx;
  line-height: 1.55;
}
.body {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}
.line {
  display: flex;
  align-items: center;
  gap: 10rpx;
}
.title {
  overflow: hidden;
  color: $tempo-ink;
  font-size: 26rpx;
  line-height: 1.5;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tag {
  flex-shrink: 0;
  padding: 2rpx 8rpx;
  border-radius: 4rpx;
  background: $tempo-fill;
  color: $tempo-ink3;
  font-size: 18rpx;
  line-height: 1.4;
}
.sub {
  overflow: hidden;
  margin-top: 2rpx;
  color: $tempo-ink3;
  font-size: 20rpx;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.row.is-skipped .title {
  color: $tempo-ink3;
}

.empty {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 160rpx;
}
.empty-text {
  color: $tempo-ink3;
  font-size: 26rpx;
  line-height: 1.6;
}

.footnote {
  display: block;
  margin-top: 28rpx;
  color: $tempo-ink3;
  font-size: 20rpx;
  line-height: 1.6;
  text-align: center;
}
</style>
