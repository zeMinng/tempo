<template>
  <view class="page">
    <view v-if="!item" class="card">
      <view class="empty">
        <text class="empty-text">事项不存在或已被删除</text>
      </view>
    </view>

    <template v-else>
      <view class="hero">
        <view class="hero-top">
          <text class="kicker">{{ item.type === 'deadline' ? '固定到期' : shortCycle }}</text>
          <text class="edit" @click="edit">编辑</text>
        </view>

        <view class="ring-wrap">
          <ProgressRing
            v-if="item.type !== 'deadline'"
            :days-left="item.daysLeft"
            :paused="item.paused"
            :size="320"
            :total-days="item.totalDays"
            :ticks="true"
          />
          <view v-else class="deadline">
            <text class="deadline-day">{{ dueDate.day }}</text>
            <text class="deadline-month">{{ dueDate.month }}</text>
          </view>
        </view>

        <text class="title">{{ item.title }}</text>
        <text v-if="item.type === 'deadline'" class="state" :class="{ 'is-overdue': overdue }">
          {{ item.stateLabel }}
        </text>
        <text class="sub">{{ subline }}</text>
      </view>

      <view class="card cycle-card">
        <view class="cycle-head">
          <text class="cycle-label">节律</text>
          <text class="cycle-value">{{ progressText }}</text>
        </view>

        <view class="axis">
          <view v-for="(node, index) in nodes" :key="node.key" class="axis-row" :class="node.tone">
            <view class="axis-col">
              <view class="axis-dot" />
              <view v-if="index < nodes.length - 1" class="axis-line" />
            </view>
            <view class="axis-body">
              <text class="axis-title">{{ node.label }}</text>
              <text class="axis-date">{{ node.date }}</text>
            </view>
          </view>
        </view>
      </view>

      <view class="grid">
        <view v-for="row in gridItems" :key="row.label" class="cell">
          <text class="k">{{ row.label }}</text>
          <text class="v">{{ row.value }}</text>
        </view>
      </view>

      <view v-if="item.note" class="card note-card">
        <text class="note">{{ item.note }}</text>
      </view>

      <text v-if="item.createdAt" class="footnote">创建于 {{ item.createdAt }}</text>
    </template>

    <view v-if="item && canOperate" class="bar">
      <view class="bar-inner">
        <wd-button type="primary" size="large" block @click="complete">完成</wd-button>
        <view class="bar-row">
          <wd-button variant="plain" type="info" size="large" block @click="skip">
            跳过本次
          </wd-button>
          <wd-button variant="plain" type="info" size="large" block @click="pause">暂停</wd-button>
        </view>
      </view>
    </view>
    <wd-toast selector="detail" />
  </view>
</template>

<script setup lang="ts">
import { onLoad } from '@dcloudio/uni-app'
import { useToast } from '@wot-ui/ui'
import { computed, ref } from 'vue'

import ProgressRing from '@/components/ProgressRing.vue'
import { useTodayStore } from '@/stores/today'
import type { TempoItem } from '@/types/item'

const toast = useToast('detail')
const today = useTodayStore()
const item = ref<TempoItem | null>(null)

onLoad((query) => {
  const id = typeof query?.id === 'string' ? query.id : ''
  if (id) {
    item.value = today.findById(id)
  }
})

const overdue = computed(() => (item.value?.daysLeft ?? 0) < 0)
const canOperate = computed(() => item.value?.stateLabel !== '已完成')

const shortCycle = computed(
  () => (item.value?.cycle ?? item.value?.cycleLabel ?? '').split('（')[0],
)

const TODAY_LABEL = (() => {
  const now = new Date()
  return `${now.getMonth() + 1}月${now.getDate()}日`
})()

/** 把 2026-12-04 归一到 12月4日，便于和今天比较 */
function cnDate(text: string) {
  const iso = text.match(/(?<year>\d{4})-(?<month>\d{2})-(?<day>\d{2})/)
  if (iso?.groups) {
    return `${Number(iso.groups.month)}月${Number(iso.groups.day)}日`
  }
  return text
}

/** 节律节点：上次完成 → 今天 → 下次到期；下次就是今天时合并成一个点 */
const nodes = computed(() => {
  const current = item.value
  if (!current) {
    return []
  }

  const rows: { date: string; key: string; label: string; tone: string }[] = []
  if (current.lastDone) {
    rows.push({ date: current.lastDone, key: 'last', label: '上次完成', tone: 'is-done' })
  }

  const nextDate = current.nextDue ? cnDate(current.nextDue) : ''
  if (nextDate && nextDate === TODAY_LABEL) {
    rows.push({ date: TODAY_LABEL, key: 'now', label: '今天到期', tone: 'is-now' })
  } else {
    rows.push({ date: TODAY_LABEL, key: 'now', label: '今天', tone: 'is-now' })
    if (nextDate) {
      rows.push({
        date: nextDate,
        key: 'next',
        label: current.type === 'deadline' ? '截止当天' : '下次到期',
        tone: 'is-next',
      })
    }
  }

  return rows
})

const progressText = computed(() => {
  const total = item.value?.totalDays ?? 0
  const left = item.value?.daysLeft ?? 0
  if (left < 0) {
    return `逾期 ${Math.abs(left)} 天`
  }
  if (left === 0) {
    return '今天到期'
  }
  return `已过 ${total - left} / ${total} 天`
})

const subline = computed(() => {
  const current = item.value
  if (!current) {
    return ''
  }
  const parts: string[] = []
  if (current.nextDue) {
    parts.push(`${current.type === 'deadline' ? '截止' : '下次'} ${current.nextDue}`)
  }
  if (current.remind) {
    parts.push(current.remind)
  }
  return parts.join(' · ')
})

/** 固定到期类用截止日期大字替代环 */
const dueDate = computed(() => {
  const matched = (item.value?.nextDue ?? '').match(/(?<year>\d{4})-(?<month>\d{2})-(?<day>\d{2})/)
  const month = matched?.groups?.month
  return {
    day: matched?.groups?.day ?? '--',
    month: month ? `${Number(month)}月` : '--',
  }
})

const gridItems = computed(() => {
  const current = item.value
  if (!current) {
    return []
  }
  return [
    { label: '周期', value: shortCycle.value || '单次' },
    { label: current.type === 'deadline' ? '截止' : '下次到期', value: current.nextDue ?? '—' },
    { label: '首次执行', value: current.firstDate ?? '—' },
    { label: '上次完成', value: current.lastDone ?? '—' },
    { label: '提醒', value: current.remind ?? '未设置' },
    { label: '分类', value: current.category ?? '未分类' },
  ]
})

function complete() {
  const current = item.value
  if (!current) {
    return
  }
  today.finish(current)
  toast.success(`已完成「${current.title}」`)
  setTimeout(() => {
    uni.navigateBack()
  }, 500)
}

function skip() {
  toast.info('跳过本次功能即将开放')
}

function pause() {
  toast.info('暂停功能即将开放')
}

function edit() {
  toast.info('编辑功能即将开放')
}
</script>

<style lang="scss" scoped>
.page {
  box-sizing: border-box;
  width: 100%;
  min-height: 100vh;
  margin: 0 auto;
  padding: 8rpx 32rpx calc(280rpx + env(safe-area-inset-bottom));
  background: $tempo-bg;
}

.hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 24rpx 0 8rpx;
}
.hero-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 0 8rpx;
}
.kicker {
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1.4;
}
.edit {
  color: $tempo-ink;
  font-size: 26rpx;
  line-height: 1.4;
}

.ring-wrap {
  padding: 24rpx;
  margin-top: 24rpx;
}

.deadline {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 320rpx;
  height: 320rpx;
}
.deadline-day {
  color: $tempo-ink;
  font-size: 112rpx;
  font-weight: 600;
  line-height: 1;
}
.deadline-month {
  margin-top: 12rpx;
  color: $tempo-ink3;
  font-size: 28rpx;
  line-height: 1.4;
}

.title {
  margin-top: 24rpx;
  color: $tempo-ink;
  font-size: 44rpx;
  font-weight: 600;
  line-height: 1.3;
  text-align: center;
}
.state {
  margin-top: 8rpx;
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1.4;
}
.state.is-overdue {
  color: $tempo-red;
}
.sub {
  margin-top: 16rpx;
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1.5;
  text-align: center;
}

.card {
  border-radius: 8px;
  background: $tempo-panel;
}

.cycle-card {
  margin-top: 40rpx;
  padding: 28rpx;
}
.cycle-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.cycle-label {
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1.4;
}
.cycle-value {
  color: $tempo-ink;
  font-size: 24rpx;
  line-height: 1.4;
}

.axis {
  margin-top: 24rpx;
}
.axis-row {
  display: flex;
  align-items: stretch;
}
.axis-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 20rpx;
  margin-right: 20rpx;
}
.axis-dot {
  box-sizing: border-box;
  flex-shrink: 0;
  width: 16rpx;
  height: 16rpx;
  margin-top: 12rpx;
  border: 2rpx solid $tempo-line2;
  border-radius: 50%;
  background: $tempo-panel;
}
.axis-line {
  flex: 1;
  width: 1rpx;
  min-height: 40rpx;
  background: $tempo-line2;
}
.axis-row.is-done .axis-dot {
  border-color: $tempo-ink3;
  background: $tempo-ink3;
}
.axis-row.is-now .axis-dot {
  width: 20rpx;
  height: 20rpx;
  margin-top: 10rpx;
  border-color: $tempo-ink;
  background: $tempo-ink;
}
.axis-row.is-next .axis-dot {
  border-color: $tempo-ink;
}

.axis-body {
  display: flex;
  flex: 1;
  align-items: baseline;
  justify-content: space-between;
  padding-bottom: 24rpx;
}
.axis-row:last-child .axis-body {
  padding-bottom: 0;
}
.axis-title {
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1.4;
}
.axis-row.is-now .axis-title {
  color: $tempo-ink;
  font-weight: 600;
}
.axis-date {
  color: $tempo-ink2;
  font-size: 26rpx;
  line-height: 1.4;
}
.axis-row.is-now .axis-date {
  color: $tempo-ink;
  font-weight: 600;
}

.grid {
  display: flex;
  flex-wrap: wrap;
  overflow: hidden;
  margin-top: 24rpx;
  border-radius: 8px;
  background: $tempo-panel;
}
.cell {
  box-sizing: border-box;
  width: 50%;
  padding: 26rpx 28rpx;
  border-bottom: 1px solid $tempo-line;
}
.cell:nth-child(odd) {
  border-right: 1px solid $tempo-line;
}
.cell:nth-last-child(-n + 2) {
  border-bottom: none;
}
.k {
  display: block;
  color: $tempo-ink3;
  font-size: 22rpx;
  line-height: 1.4;
}
.v {
  display: block;
  margin-top: 8rpx;
  color: $tempo-ink;
  font-size: 28rpx;
  line-height: 1.4;
}

.note-card {
  margin-top: 24rpx;
  padding: 28rpx;
}
.note {
  color: $tempo-ink2;
  font-size: 26rpx;
  line-height: 1.7;
}

.footnote {
  display: block;
  margin-top: 32rpx;
  color: $tempo-ink3;
  font-size: 22rpx;
  line-height: 1.6;
  text-align: center;
}

.empty {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 240rpx;
}
.empty-text {
  color: $tempo-ink3;
  font-size: 26rpx;
  line-height: 1.6;
}

.bar {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  padding: 20rpx 32rpx calc(20rpx + env(safe-area-inset-bottom));
  border-top: 1px solid $tempo-line;
  background: $tempo-panel;
}
.bar-inner {
  max-width: 900rpx;
  margin: 0 auto;
}
.bar-row {
  display: flex;
  gap: 16rpx;
  margin-top: 16rpx;
}
</style>
