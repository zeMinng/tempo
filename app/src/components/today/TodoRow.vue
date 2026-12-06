<template>
  <!-- 第 3 层行式项：提醒与一次性，做完离场；勾选只在这一行内，不浮在卡片角上 -->
  <view class="row" @click="emit('open', item)">
    <view class="check" @click.stop="emit('finish', item)">
      <view class="check-inner" />
    </view>

    <view class="main">
      <text class="title">{{ item.title }}</text>
      <text class="sub">{{ sub }}</text>
    </view>

    <text class="state" :class="{ 'is-alert': tone === 'overdue' }">{{ item.stateLabel }}</text>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import type { TempoItem } from '@/types/item'
import { metaText, shortCycle, stateTone, typeName } from '@/utils/item-display'

// eslint-disable-next-line vue/define-props-destructuring -- 保持 props 响应性，避免依赖 Vue 3.5 解构编译
const props = defineProps<{ item: TempoItem }>()

const emit = defineEmits<{
  finish: [item: TempoItem]
  open: [item: TempoItem]
}>()

const tone = computed(() => stateTone(props.item))

/** 副文固定三段：类型 · 二级类别 · 规则；周期项报周期，提醒与单次报提醒口径 */
const sub = computed(() => {
  const { item } = props
  const leaf = (item.category ?? '').split('›')[1]?.trim()
  const tail = item.type === 'cycle' ? shortCycle(item) : (item.remind ?? metaText(item))
  return [typeName(item.type), leaf, tail].filter(Boolean).join(' · ')
})
</script>

<style lang="scss" scoped>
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

/* 方形勾选框高度与标题行对齐，点击热区放大到 56rpx */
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
  width: 34rpx;
  height: 34rpx;
  border: 2rpx solid $tempo-line2;
  border-radius: 4rpx;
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
  line-height: 1.35;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.sub {
  overflow: hidden;
  margin-top: 4rpx;
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1.35;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.state {
  flex-shrink: 0;
  padding-top: 6rpx;
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1.4;
}
.state.is-alert {
  color: $tempo-red;
}
</style>
