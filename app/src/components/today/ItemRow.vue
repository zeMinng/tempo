<template>
  <!-- 一行一个事项：只留标题和一个数，类型靠分组标题承担，行内不再堆说明 -->
  <view class="row" @click="emit('open', item)">
    <view class="check" @click.stop="emit('finish', item)">
      <view class="check-inner" :class="{ 'is-checked': item.stateLabel === '已完成' }" />
    </view>

    <text class="title">{{ item.title }}</text>

    <text class="state" :class="{ 'is-alert': tone === 'overdue' }">{{ right }}</text>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import type { TempoItem } from '@/types/item'
import { stateTone } from '@/utils/item-display'

// eslint-disable-next-line vue/define-props-destructuring -- 保持 props 响应性，避免依赖 Vue 3.5 解构编译
const props = defineProps<{ item: TempoItem }>()

const emit = defineEmits<{
  finish: [item: TempoItem]
  open: [item: TempoItem]
}>()

const tone = computed(() => stateTone(props.item))

/** 右列只放一个短值：额度型放进度，提醒型放时间，周期型放到期状态 */
const right = computed(() => {
  const { item } = props
  if (item.type === 'frequency' && item.quota) {
    return `${item.quota.done}/${item.quota.target}`
  }
  if (item.type === 'total' && item.progress) {
    return `${item.progress.value}/${item.progress.target}`
  }
  if (item.type === 'remind' && item.remind) {
    return item.remind.replace(/^晚\s*/, '')
  }
  return item.stateLabel
})
</script>

<style lang="scss" scoped>
.row {
  display: flex;
  align-items: center;
  gap: 20rpx;
  padding: 26rpx 0;
  border-bottom: 1px solid $tempo-line;
}
.row:last-child {
  border-bottom: none;
}

/* 方形勾选框，30rpx 方块 + 56rpx 热区 */
.check {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 56rpx;
  height: 56rpx;
}
.check-inner {
  box-sizing: border-box;
  width: 32rpx;
  height: 32rpx;
  border: 2rpx solid $tempo-line2;
  border-radius: 4rpx;
}
.check-inner.is-checked {
  border-color: $tempo-ink;
  background: $tempo-ink;
}

.title {
  flex: 1;
  overflow: hidden;
  color: $tempo-ink;
  font-size: 32rpx;
  line-height: 1.35;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.state {
  flex-shrink: 0;
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1.4;
}
.state.is-alert {
  color: $tempo-red;
}
</style>
