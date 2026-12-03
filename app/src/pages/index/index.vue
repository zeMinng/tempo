<template>
  <view class="page">
    <view class="context-row">
      <text class="date-label">{{ todayLabel }}</text>
      <SpaceSwitcher />
    </view>

    <view class="summary-card">
      <view class="summary-item">
        <text class="summary-label">今日待办</text>
        <text class="summary-value">0</text>
      </view>
      <view class="summary-divider" />
      <view class="summary-item">
        <text class="summary-label">已逾期</text>
        <text class="summary-value overdue">0</text>
      </view>
    </view>

    <wd-cell-group title="今天必做" insert border custom-style="margin: 26rpx 0 0;">
      <wd-empty icon="check-circle" icon-size="42" tip="今天没有安排">
        <template #bottom>
          <text class="empty-caption">周期事项到期后会显示在这里</text>
        </template>
      </wd-empty>
    </wd-cell-group>

    <wd-cell-group title="即将到期" insert border custom-style="margin: 24rpx 0 0;">
      <wd-empty icon="calendar-line" icon-size="42" tip="暂无临近事项">
        <template #bottom>
          <text class="empty-caption">证件、订阅和重要期限会提前提醒</text>
        </template>
      </wd-empty>
    </wd-cell-group>

    <wd-button
      type="primary"
      round
      size="large"
      custom-style="position: fixed; right: 32rpx; bottom: calc(120rpx + env(safe-area-inset-bottom)); z-index: 5;"
      @click="showComingSoon"
    >
      ＋ 新建事项
    </wd-button>
    <wd-toast selector="today" />
  </view>
</template>

<script setup lang="ts">
import { useToast } from '@wot-ui/ui'

import SpaceSwitcher from '@/components/SpaceSwitcher.vue'
import { useAuthGuard } from '@/composables/use-auth-guard'

const WEEK_LABELS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
useAuthGuard()
const now = new Date(),
  todayLabel = `${now.getMonth() + 1}月${now.getDate()}日 · ${WEEK_LABELS[now.getDay()]}`
const toast = useToast('today')

function showComingSoon() {
  toast.info('事项创建功能即将开放')
}
</script>

<style lang="scss" scoped>
.page {
  box-sizing: border-box;
  width: 100%;
  max-width: 900rpx;
  min-height: 100vh;
  margin: 0 auto;
  padding: 22rpx 30rpx calc(170rpx + env(safe-area-inset-bottom));
  background: $tempo-bg;
}
.context-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 22rpx;
}
.date-label {
  color: $tempo-ink3;
  font-size: 23rpx;
}
.summary-card {
  display: flex;
  align-items: center;
  min-height: 148rpx;
  padding: 8rpx 4rpx;
  border: 1px solid $tempo-line;
  border-radius: $tempo-radius-lg;
  background: $tempo-panel;
}
.summary-item {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  padding: 12rpx;
}
.summary-label {
  color: $tempo-ink3;
  font-size: 22rpx;
}
.summary-value {
  margin-top: 8rpx;
  color: $tempo-ink;
  font-size: 44rpx;
  font-weight: 650;
  line-height: 1;
}
.summary-value.overdue {
  color: $tempo-red;
}
.summary-divider {
  width: 1px;
  height: 72rpx;
  background: $tempo-line;
}
.empty-caption {
  display: block;
  margin-top: 8rpx;
  color: $tempo-ink3;
  font-size: 21rpx;
}
</style>
