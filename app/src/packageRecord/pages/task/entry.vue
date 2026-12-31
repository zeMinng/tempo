<template>
  <view class="page">
    <template v-for="group in groups" :key="group.key">
      <text class="section">{{ group.title }} · {{ group.note }}</text>
      <ListCell :items="group.items" />
    </template>
  </view>
</template>

<script setup lang="ts">
import ListCell from '@/components/ListCell.vue'
import { groupRecordTypes } from '@/config/record-types'

const groups = groupRecordTypes()
</script>

<style lang="scss" scoped>
.page {
  width: 100%;
  padding: 12rpx 32rpx calc(48rpx + env(safe-area-inset-bottom));
}

.section {
  display: block;
  margin: 32rpx 8rpx 12rpx;
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1.4;
}

.section:first-child {
  margin-top: 0;
}
</style>
