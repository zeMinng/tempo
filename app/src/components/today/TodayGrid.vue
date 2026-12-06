<template>
  <!-- 第 1 层网格单元：环当主视觉，标题落在环下方；完成动作收到详情页 -->
  <wd-card custom-class="cell">
    <view class="body" :class="tone" @click="emit('open', item)">
      <view class="top">
        <ProgressRing
          v-if="item.type !== 'once' && item.type !== 'remind'"
          :days-left="item.daysLeft ?? 0"
          :label="ringLabel.value"
          :paused="item.paused"
          :ratio="ringRatio(item)"
          :size="96"
          :unit-text="ringLabel.unit"
        />
        <view v-else-if="item.type === 'once'" class="due">
          <text class="due-day">{{ dueParts(item).day }}</text>
          <text class="due-month">{{ dueParts(item).month }}</text>
        </view>
        <view v-else class="mark">
          <text class="mark-text">{{ item.stateLabel }}</text>
        </view>
      </view>

      <text class="title">{{ item.title }}</text>
      <text class="meta">{{ meta }}</text>
    </view>
  </wd-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import type { TempoItem } from '@/types/item'
import { dueParts, metaText, ringRatio, ringText, stateTone, typeName } from '@/utils/item-display'

import ProgressRing from '../ProgressRing.vue'

// eslint-disable-next-line vue/define-props-destructuring -- 保持 props 响应性，避免依赖 Vue 3.5 解构编译
const props = defineProps<{ item: TempoItem }>()

const emit = defineEmits<{
  open: [item: TempoItem]
}>()

const tone = computed(() => `is-${stateTone(props.item)}`)

const ringLabel = computed(() => ringText(props.item))

/** 网格横向空间紧，meta 只留一眼能懂的第二信息 */
const meta = computed(() => {
  const { item } = props
  if (item.type === 'remind') {
    return typeName(item.type)
  }
  return [metaText(item), item.carrier].filter(Boolean).join(' · ')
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

.mark {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 96rpx;
  height: 96rpx;
  border: 1rpx dashed $tempo-line2;
  border-radius: 50%;
}
.mark-text {
  color: $tempo-ink2;
  font-size: 20rpx;
  line-height: 1.3;
  text-align: center;
}

.title {
  width: 100%;
  overflow: hidden;
  margin-top: 16rpx;
  color: $tempo-ink;
  font-size: 32rpx;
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
  font-size: 24rpx;
  line-height: 1.4;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 逾期信号只由环内的红字承担，副标题不再发红 */
.body.is-done {
  opacity: 0.45;
}
</style>
