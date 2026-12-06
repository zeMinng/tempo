<template>
  <!-- 第 2 层节律格：三列迷你格，只回答「这一项现在走到哪」 -->
  <view class="cell" :class="tone" @click="emit('open', item)">
    <ProgressRing
      :days-left="item.daysLeft ?? 0"
      :label="ringLabel.value"
      :paused="item.paused"
      :ratio="ringRatio(item)"
      :size="84"
      :unit-text="ringLabel.unit"
    />
    <text class="title">{{ item.title }}</text>
    <text class="state">{{ item.doneAt ?? item.stateLabel }}</text>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import type { TempoItem } from '@/types/item'
import { ringRatio, ringText, stateTone } from '@/utils/item-display'

import ProgressRing from '../ProgressRing.vue'

// eslint-disable-next-line vue/define-props-destructuring -- 保持 props 响应性，避免依赖 Vue 3.5 解构编译
const props = defineProps<{ item: TempoItem }>()

const emit = defineEmits<{
  open: [item: TempoItem]
}>()

const tone = computed(() => `is-${stateTone(props.item)}`)

const ringLabel = computed(() => ringText(props.item))
</script>

<style lang="scss" scoped>
.cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 22rpx 8rpx 18rpx;
}
.title {
  width: 100%;
  overflow: hidden;
  margin-top: 12rpx;
  color: $tempo-ink;
  font-size: 26rpx;
  line-height: 1.3;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.state {
  width: 100%;
  overflow: hidden;
  margin-top: 2rpx;
  color: $tempo-ink3;
  font-size: 22rpx;
  line-height: 1.3;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 逾期只剩环内红字，格内状态不再重复告警 */
.cell.is-done {
  opacity: 0.45;
}
</style>
