<template>
  <!-- 今天页网格单元：环当主视觉，标题落在环下方；完成动作收到详情页 -->
  <wd-card custom-class="cell">
    <view class="body" :class="{ 'is-overdue': overdue }" @click="emit('open', item)">
      <view class="top">
        <ProgressRing
          v-if="item.type !== 'deadline'"
          :days-left="item.daysLeft ?? 0"
          :paused="item.paused"
          :size="96"
          :total-days="item.totalDays"
        />
        <view v-else class="due">
          <text class="due-day">{{ dueParts.day }}</text>
          <text class="due-month">{{ dueParts.month }}</text>
        </view>
      </view>

      <text class="title">{{ item.title }}</text>
      <text class="meta">{{ metaText }}</text>
    </view>
  </wd-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import type { TempoItem } from '@/types/item'
import { dueParts as toDueParts } from '@/utils/item-display'

import ProgressRing from '../ProgressRing.vue'

// eslint-disable-next-line vue/define-props-destructuring -- 保持 props 响应性，避免依赖 Vue 3.5 解构编译
const props = defineProps<{ item: TempoItem }>()

const emit = defineEmits<{
  open: [item: TempoItem]
}>()

const overdue = computed(() => (props.item.daysLeft ?? 0) < 0)

const dueParts = computed(() => toDueParts(props.item))

/** 网格里横向空间紧，meta 只留节奏本身 */
const metaText = computed(() => {
  const { item } = props
  if (item.type === 'deadline') {
    return item.periodEnd ? `截止 ${item.periodEnd}` : '单次'
  }
  const [cycle] = (item.cycle ?? item.cycleLabel ?? '').split('（')
  return cycle ?? ''
})
</script>

<style lang="scss" scoped>
.body {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 26rpx 16rpx 22rpx;
}

.top {
  display: flex;
  align-items: center;
  justify-content: center;
}

.due {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 96rpx;
  height: 96rpx;
  border: 1rpx solid $tempo-line2;
  border-radius: 50%;
}
.due-day {
  color: $tempo-ink;
  font-size: 36rpx;
  font-weight: 600;
  line-height: 1.1;
}
.due-month {
  margin-top: 2rpx;
  color: $tempo-ink3;
  font-size: 18rpx;
  line-height: 1.2;
}

.title {
  width: 100%;
  overflow: hidden;
  margin-top: 16rpx;
  color: $tempo-ink;
  font-size: 28rpx;
  font-weight: 500;
  line-height: 1.35;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.meta {
  width: 100%;
  overflow: hidden;
  margin-top: 4rpx;
  color: $tempo-ink3;
  font-size: 22rpx;
  line-height: 1.4;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
