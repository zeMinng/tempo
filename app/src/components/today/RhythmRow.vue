<template>
  <!-- 节律行：标题一行、口径一行；右边只留一个数，同一条信息不说两遍 -->
  <view class="row" @click="emit('open', item)">
    <view class="main">
      <text class="title">{{ item.title }}</text>
      <text class="sub">{{ sub }}</text>
    </view>
    <text class="state" :class="{ 'is-alert': tone === 'overdue' }">{{ right }}</text>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import type { TempoItem } from '@/types/item'
import { shortCycle, stateTone } from '@/utils/item-display'

// eslint-disable-next-line vue/define-props-destructuring -- 保持 props 响应性，避免依赖 Vue 3.5 解构编译
const props = defineProps<{ item: TempoItem }>()

const emit = defineEmits<{
  open: [item: TempoItem]
}>()

const tone = computed(() => stateTone(props.item))

/** 右列只放一个数：额度型放进度，周期型放到期状态 */
const right = computed(() => {
  const { item } = props
  if (item.type === 'frequency' && item.quota) {
    return `${item.quota.done}/${item.quota.target}`
  }
  if (item.type === 'total' && item.progress) {
    return `${item.progress.value}/${item.progress.target}`
  }
  return item.stateLabel
})

/** 副文：二级类别 + 规则（周期 / 额度目标）+ 上次完成，右列已经有的不再重复 */
const sub = computed(() => {
  const { item } = props
  const leaf = (item.category ?? '').split('›')[1]?.trim()

  let rule = shortCycle(item)
  if (item.type === 'frequency' && item.quota) {
    rule = `${item.quota.period} ${item.quota.target} 次`
  } else if (item.type === 'total' && item.progress) {
    rule = `目标 ${item.progress.target} ${item.progress.unit}`
  }

  let last = ''
  if (item.lastDone) {
    last = `上次 ${item.lastDone}`
  } else if (item.type === 'total') {
    last = '还没记过'
  }

  return [leaf, rule, last].filter(Boolean).join(' · ')
})
</script>

<style lang="scss" scoped>
.row {
  display: flex;
  align-items: flex-start;
  gap: 16rpx;
  padding: 22rpx 0;
  border-bottom: 1px solid $tempo-line;
}
.row:last-child {
  border-bottom: none;
}

.main {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}
.title {
  overflow: hidden;
  color: $tempo-ink;
  font-size: 32rpx;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.sub {
  overflow: hidden;
  margin-top: 6rpx;
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.state {
  flex-shrink: 0;
  padding-top: 4rpx;
  color: $tempo-ink2;
  font-size: 24rpx;
  line-height: 1.4;
}
.state.is-alert {
  color: $tempo-red;
}
</style>
