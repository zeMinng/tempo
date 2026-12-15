<template>
  <view class="page">
    <view class="head">
      <text class="nav" @click="shiftMonth(-1)">上月</text>
      <text class="month">{{ year }} 年 {{ month + 1 }} 月</text>
      <text class="nav" @click="shiftMonth(1)">下月</text>
    </view>

    <view class="panel">
      <view class="week-head">
        <text v-for="label in WEEK" :key="label" class="week-label">{{ label }}</text>
      </view>

      <view class="days">
        <view
          v-for="cell in cells"
          :key="cell.key"
          class="day"
          :class="{
            'is-outside': !cell.inMonth,
            'is-selected': cell.key === selected,
            'is-today': cell.isToday,
          }"
          @click="select(cell.key)"
        >
          <text class="day-num">{{ cell.date }}</text>
          <view v-if="cell.hasRecord" class="dot" />
        </view>
      </view>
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
import { onLoad } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'

import { useTodayStore } from '@/store/modules/today'
import type { TempoRecord } from '@/types/item'

const WEEK = ['一', '二', '三', '四', '五', '六', '日']
const WEEK_FULL = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

function toKey(target: Date): string {
  const month = `${target.getMonth() + 1}`.padStart(2, '0')
  const day = `${target.getDate()}`.padStart(2, '0')
  return `${target.getFullYear()}-${month}-${day}`
}

const today = useTodayStore()

const initial = new Date()
const year = ref(initial.getFullYear())
const month = ref(initial.getMonth())
const selected = ref(toKey(initial))
const todayStr = toKey(initial)

/** 周一开头，补齐整周；跨月日期淡显但可点，便于回看月初月末 */
const cells = computed(() => {
  const first = new Date(year.value, month.value, 1)
  const offset = (first.getDay() + 6) % 7
  const days = new Date(year.value, month.value + 1, 0).getDate()
  const total = Math.ceil((offset + days) / 7) * 7

  return Array.from({ length: total }, (ignored, index) => {
    const day = new Date(year.value, month.value, index - offset + 1)
    const key = toKey(day)
    return {
      date: day.getDate(),
      hasRecord: today.recordDates.has(key),
      inMonth: day.getMonth() === month.value,
      isToday: key === todayStr,
      key,
    }
  })
})

const selectedRecords = computed(() => today.recordsOf(selected.value))

/** 从今天页的周日期条进来时带上 date，直接定位到那天 */
onLoad((query) => {
  const date = typeof query?.date === 'string' ? query.date : ''
  if (!date) {
    return
  }
  const target = new Date(`${date}T00:00:00`)
  if (Number.isNaN(target.getTime())) {
    return
  }
  selected.value = date
  year.value = target.getFullYear()
  month.value = target.getMonth()
})

const selectedLabel = computed(() => {
  const target = new Date(`${selected.value}T00:00:00`)
  return `${target.getMonth() + 1}月${target.getDate()}日 · ${WEEK_FULL[target.getDay()]}`
})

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

function shiftMonth(step: number) {
  const target = new Date(year.value, month.value + step, 1)
  year.value = target.getFullYear()
  month.value = target.getMonth()
}

function select(key: string) {
  selected.value = key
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

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16rpx 4rpx 20rpx;
}
.month {
  color: $tempo-ink;
  font-size: 30rpx;
  font-weight: 600;
  line-height: 1.4;
}
.nav {
  padding: 8rpx;
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1.4;
}

.panel {
  border-radius: 8px;
  background: $tempo-panel;
}

.week-head {
  display: flex;
  padding: 20rpx 12rpx 8rpx;
}
.week-label {
  flex: 1;
  color: $tempo-ink3;
  font-size: 20rpx;
  line-height: 1.4;
  text-align: center;
}

.days {
  display: flex;
  flex-wrap: wrap;
  padding: 0 12rpx 20rpx;
}
.day {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: 14.2857%;
  height: 84rpx;
}
.day-num {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 52rpx;
  height: 52rpx;
  border-radius: 50%;
  color: $tempo-ink;
  font-size: 26rpx;
  line-height: 1;
}
.day.is-outside .day-num {
  color: $tempo-ink3;
  opacity: 0.5;
}
.day.is-today .day-num {
  background: $tempo-ink;
  color: $tempo-panel;
  font-weight: 600;
}
.day.is-selected:not(.is-today) .day-num {
  border: 1rpx solid $tempo-ink;
}
.dot {
  width: 6rpx;
  height: 6rpx;
  margin-top: 6rpx;
  border-radius: 50%;
  background: $tempo-ink;
}
.day.is-today .dot {
  background: $tempo-ink3;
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
