<template>
  <view class="item" @click="emit('open', item)">
    <view class="lead">
      <ProgressRing
        v-if="ringVisible"
        :compact="true"
        :days-left="item.daysLeft ?? 0"
        :paused="item.paused"
        :ratio="ringRatio(item)"
        :size="60"
        :total-days="item.totalDays"
      />
      <view v-else-if="item.type === 'once'" class="date">
        <text class="date-day">{{ due.day }}</text>
        <text class="date-month">{{ due.month }}</text>
      </view>
      <view v-else class="date">
        <text class="date-day">·</text>
      </view>
    </view>

    <view class="body">
      <text class="title">{{ item.title }}</text>
      <text class="meta">{{ metaText }}</text>
    </view>

    <text v-if="showState" class="state" :class="{ 'is-overdue': overdue }">
      {{ item.stateLabel }}
    </text>

    <view v-if="canOperate" class="check" @click.stop="emit('complete', item)">
      <text class="check-text">✓</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import type { TempoItem } from '@/types/item'
import { dueParts, ringRatio, metaText as toMetaText } from '@/utils/item-display'

import ProgressRing from './ProgressRing.vue'

// eslint-disable-next-line vue/define-props-destructuring -- 保持 props 响应性，避免依赖 Vue 3.5 解构编译
const props = defineProps<{
  item: TempoItem
}>()

const emit = defineEmits<{
  open: [item: TempoItem]
  complete: [item: TempoItem]
}>()

const overdue = computed(() => (props.item.daysLeft ?? 0) < 0)
const canOperate = computed(() => props.item.stateLabel !== '已完成')

/** 环只给有进度的三类，提醒给占位点、一次性给日期块 */
const ringVisible = computed(
  () =>
    props.item.type === 'cycle' || props.item.type === 'frequency' || props.item.type === 'total',
)

/** 「今天」不用重复标注——列表本身就在今天 tab 里，只留逾期/已完成这类需要强调的状态 */
const showState = computed(() => props.item.stateLabel !== '今天')

const due = computed(() => dueParts(props.item))

/** 一行说清节奏，具体口径交给 utils 统一 */
const metaText = computed(() => {
  const parts = [toMetaText(props.item), props.item.tags ?? props.item.category]
  return parts.filter(Boolean).join(' · ')
})
</script>

<style lang="scss" scoped>
.item {
  display: flex;
  align-items: center;
  padding: 20rpx 0;
  border-bottom: 1rpx solid $tempo-line;
}
.item:last-child {
  border-bottom: none;
}

.lead {
  flex-shrink: 0;
}

.body {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  margin-left: 18rpx;
}
.title {
  overflow: hidden;
  color: $tempo-ink;
  font-size: 30rpx;
  font-weight: 500;
  line-height: 1.35;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.meta {
  overflow: hidden;
  margin-top: 4rpx;
  color: $tempo-ink3;
  font-size: 22rpx;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.state {
  flex-shrink: 0;
  margin-left: 16rpx;
  color: $tempo-ink3;
  font-size: 22rpx;
  line-height: 1.4;
}
.state.is-overdue {
  color: $tempo-red;
}

.date {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 60rpx;
  height: 60rpx;
  border-radius: 6px;
  background: $tempo-bg;
}
.date-day {
  color: $tempo-ink;
  font-size: 26rpx;
  font-weight: 600;
  line-height: 1.1;
}
.date-month {
  margin-top: 2rpx;
  color: $tempo-ink3;
  font-size: 16rpx;
  line-height: 1.2;
}

.check {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 44rpx;
  height: 44rpx;
  margin-left: 16rpx;
  border: 2rpx solid $tempo-line2;
  border-radius: 50%;
}
.check-text {
  color: $tempo-ink;
  font-size: 24rpx;
  line-height: 1;
}
</style>
