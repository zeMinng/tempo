<template>
  <!-- 第二层节律格：只留环 + 名称 + 一个数，一屏能扫完十二格 -->
  <view class="tile" :class="{ 'is-alert': tile.alert }" @click="emit('open', tile)">
    <ProgressRing
      :compact="true"
      :days-left="tile.daysLeft"
      :ratio="tile.ratio"
      :size="56"
      :total-days="undefined"
    />
    <text class="name">{{ tile.name }}</text>
    <text class="value">{{ tile.value }}</text>
  </view>
</template>

<script setup lang="ts">
import type { RhythmTileData } from '@/types/item'

import ProgressRing from '../ProgressRing.vue'

defineProps<{ tile: RhythmTileData }>()

const emit = defineEmits<{
  open: [tile: RhythmTileData]
}>()
</script>

<style lang="scss" scoped>
.tile {
  display: flex;
  align-items: center;
  box-sizing: border-box;
  flex-direction: column;
  gap: 8rpx;
  width: 100%;
  padding: 18rpx 6rpx 16rpx;
  border-radius: 8px;
  background: $tempo-panel;
}
.name {
  overflow: hidden;
  width: 100%;
  color: $tempo-ink;
  font-size: 24rpx;
  line-height: 1.3;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.value {
  overflow: hidden;
  width: 100%;
  color: $tempo-ink3;
  font-size: 21rpx;
  line-height: 1.3;
  text-align: center;
  white-space: nowrap;
}
.is-alert .value {
  color: $tempo-red;
}
</style>
