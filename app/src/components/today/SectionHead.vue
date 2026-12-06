<template>
  <!-- 分区标题：四层面板共用，右侧放计数或口径说明 -->
  <view class="sec">
    <text class="sec-title">{{ title }}</text>
    <text v-if="note" class="sec-note" :class="{ 'is-alert': alert }">{{ note }}</text>
  </view>
</template>

<script setup lang="ts">
defineProps<{
  title: string
  note?: string
  /** 计数里有逾期时转红，仅这一处用红 */
  alert?: boolean
}>()
</script>

<style lang="scss" scoped>
.sec {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 32rpx 4rpx 14rpx;
}
.sec-title {
  color: $tempo-ink3;
  font-size: 24rpx;
  font-weight: 400;
  line-height: 1.4;
}
.sec-note {
  color: $tempo-ink3;
  font-size: 22rpx;
  line-height: 1.4;
}
.sec-note.is-alert {
  color: $tempo-red;
}
</style>
