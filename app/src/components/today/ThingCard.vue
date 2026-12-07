<template>
  <!-- 第一层网格卡：卡片背后是一件真实的物，状态直接说这件物怎么样了 -->
  <view class="thing-card" :class="tone" @click="emit('open', thing)">
    <view class="head">
      <text class="name">{{ thing.title }}</text>
      <wd-tag v-if="badge" :type="badge.type" round size="small" variant="light">
        {{ badge.text }}
      </wd-tag>
    </view>

    <view class="body">
      <ProgressRing
        :days-left="remaining"
        :label="String(Math.abs(remaining))"
        :size="76"
        :total-days="thing.spanDays"
        :unit-text="unit"
      />
      <text class="state">{{ stateText }}</text>
    </view>
    <text class="meta">{{ metaText }}</text>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import type { TempoThing } from '@/types/item'

import ProgressRing from '../ProgressRing.vue'

// eslint-disable-next-line vue/define-props-destructuring -- 保持 props 响应性，避免依赖 Vue 3.5 解构编译
const props = defineProps<{
  thing: TempoThing
  /** 剩余天数由 store 的 remainingOf 统一算，卡片不自己推 */
  remaining: number
}>()

const emit = defineEmits<{
  open: [thing: TempoThing]
}>()

const tone = computed(() => {
  if (props.remaining < 0) {
    return 'is-overdue'
  }
  return props.remaining <= 7 ? 'is-soon' : ''
})

/** 只在这件物真的需要动手时才挂标签，平时不占版面 */
const badge = computed<{ text: string; type: 'danger' | 'warning' } | null>(() => {
  if (props.remaining < 0) {
    return { text: '逾期', type: 'danger' }
  }
  if (props.remaining === 0) {
    return props.thing.form === 'consume'
      ? { text: '该补', type: 'danger' }
      : { text: '今天', type: 'warning' }
  }
  return null
})

const unit = computed(() => {
  if (props.remaining > 0) {
    return '天后'
  }
  return props.remaining < 0 ? '天前' : '天'
})

const stateText = computed(() => {
  const { remaining, thing } = props
  if (thing.form === 'consume') {
    return remaining <= 0 ? '该补货了' : `约剩 ${remaining} 天`
  }
  if (remaining < 0) {
    return `逾期 ${-remaining} 天`
  }
  return remaining === 0 ? '今天该换' : `还剩 ${remaining} 天`
})

/** 副文只补状态说不出来的信息：周期、库存、位置 */
const metaText = computed(() => {
  const { thing } = props
  const parts =
    thing.form === 'consume'
      ? [thing.stock ? `囤 ${thing.stock} 件` : '没有囤货', thing.place]
      : [`每 ${thing.spanDays ?? 0} 天`, thing.place]
  return parts.filter(Boolean).join(' · ')
})
</script>

<style lang="scss" scoped>
.thing-card {
  box-sizing: border-box;
  /* 宽度由页面 .cell 决定，子组件内部撑满，避免小程序样式隔离导致宽度失效 */
  width: 100%;
  padding: 20rpx 22rpx 22rpx;
  border: 1rpx solid transparent;
  border-radius: 8px;
  background: $tempo-panel;
}
.thing-card.is-soon {
  border-color: $tempo-amber-soft;
}
.thing-card.is-overdue {
  border-color: $tempo-red-soft;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10rpx;
  min-height: 40rpx;
}
.name {
  flex: 1;
  overflow: hidden;
  min-width: 0;
  color: $tempo-ink;
  font-size: 30rpx;
  font-weight: 500;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.body {
  display: flex;
  align-items: center;
  gap: 14rpx;
  margin-top: 16rpx;
}
.state {
  flex: 1;
  overflow: hidden;
  min-width: 0;
  color: $tempo-ink;
  font-size: 26rpx;
  font-weight: 500;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.is-overdue .state {
  color: $tempo-red;
}
.is-soon .state {
  color: $tempo-amber;
}
.meta {
  display: block;
  overflow: hidden;
  margin-top: 12rpx;
  color: $tempo-ink3;
  font-size: 22rpx;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
