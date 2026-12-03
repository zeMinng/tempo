<template>
  <view class="page">
    <view class="head">
      <text class="head-date">{{ todayLabel }}</text>
      <SpaceSwitcher />
    </view>

    <view class="summary">
      <view class="summary-item">
        <text class="summary-label">今日待办</text>
        <text class="summary-value">0</text>
      </view>
      <view class="summary-line" />
      <view class="summary-item">
        <text class="summary-label">已逾期</text>
        <text class="summary-value overdue">0</text>
      </view>
    </view>

    <text class="section">今天必做</text>
    <view class="card">
      <view class="empty">
        <text class="empty-text">今天没有安排</text>
      </view>
    </view>

    <text class="section">即将到期</text>
    <view class="card">
      <view class="empty">
        <text class="empty-text">暂无临近事项</text>
      </view>
    </view>

    <view class="submit">
      <wd-button type="primary" size="large" block @click="showComingSoon">新建事项</wd-button>
    </view>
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
  padding: 16rpx 32rpx calc(48rpx + env(safe-area-inset-bottom));
  background: $tempo-bg;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16rpx 0 24rpx;
}
.head-date {
  color: $tempo-ink;
  font-size: 32rpx;
  font-weight: 600;
  line-height: 1.4;
}

.summary {
  display: flex;
  align-items: center;
  padding: 36rpx 8rpx;
  border-radius: 8px;
  background: $tempo-panel;
}
.summary-item {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
}
.summary-label {
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1.4;
}
.summary-value {
  margin-top: 12rpx;
  color: $tempo-ink;
  font-size: 48rpx;
  font-weight: 600;
  line-height: 1;
}
.summary-value.overdue {
  color: $tempo-red;
}
.summary-line {
  width: 1px;
  height: 64rpx;
  background: $tempo-line2;
}

.section {
  display: block;
  margin: 32rpx 8rpx 12rpx;
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1.4;
}

.card {
  overflow: hidden;
  border-radius: 8px;
  background: $tempo-panel;
}

.empty {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 200rpx;
}
.empty-text {
  color: $tempo-ink3;
  font-size: 26rpx;
  line-height: 1.6;
}

.submit {
  margin-top: 40rpx;
}
</style>