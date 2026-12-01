<template>
  <view class="page">
    <!-- 日期 + 标题 -->
    <view class="hero">
      <text class="hero-date">{{ todayLabel }}</text>
      <text class="hero-title">今天</text>
    </view>

    <!-- 汇总：今日待办 / 已逾期 -->
    <view class="summary">
      <view class="summary-item" hover-class="summary-item-hover" @click="handleSummary('今日待办')">
        <text class="summary-value">{{ todoCount }}</text>
        <text class="summary-label">今日待办</text>
      </view>
      <view class="summary-divider" />
      <view class="summary-item" hover-class="summary-item-hover" @click="handleSummary('已逾期')">
        <text class="summary-value summary-value-warn">{{ overdueCount }}</text>
        <text class="summary-label">已逾期</text>
      </view>
    </view>

    <!-- 今天必做 -->
    <view class="section">
      <view class="section-head">
        <text class="section-title">今天必做</text>
        <text class="section-more" @click="handleAll">全部</text>
      </view>
      <view class="card">
        <view class="empty">
          <text class="empty-title">今天没有安排</text>
          <text class="empty-desc">周期事项到期后会出现在这里</text>
        </view>
      </view>
    </view>

    <!-- 即将到期 -->
    <view class="section">
      <view class="section-head">
        <text class="section-title">即将到期</text>
      </view>
      <view class="card">
        <view class="empty">
          <text class="empty-title">暂无临近事项</text>
          <text class="empty-desc">证件、保险、订阅到期前会提前提醒</text>
        </view>
      </view>
    </view>

    <!-- 新建 -->
    <view class="fab" hover-class="fab-hover" @click="handleCreate">
      <text class="fab-plus">+</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'

import { useAuthGuard } from '@/composables/use-auth-guard'

const WEEK_LABELS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

useAuthGuard()

// 事项接口尚未接入，先用 0 占位，接入后由看板数据驱动
const todoCount = ref(0),
  overdueCount = ref(0)

const now = new Date(),
  todayLabel = `${now.getMonth() + 1}月${now.getDate()}日 · ${WEEK_LABELS[now.getDay()]}`

function toastWorkInProgress(name: string) {
  uni.showToast({ icon: 'none', title: `${name}功能开发中` })
}

function handleSummary(name: string) {
  toastWorkInProgress(name)
}

function handleAll() {
  toastWorkInProgress('全量看板')
}

function handleCreate() {
  toastWorkInProgress('创建事项')
}
</script>

<style lang="scss" scoped>
.page {
  box-sizing: border-box;
  min-height: 100vh;
  padding: 32rpx 40rpx calc(48rpx + env(safe-area-inset-bottom));
  background: $tempo-bg;
}

/* 日期 + 标题 */
.hero {
  margin-bottom: 36rpx;
  display: flex;
  flex-direction: column;
}

.hero-date {
  font-size: 24rpx;
  color: $tempo-ink3;
  letter-spacing: 1rpx;
}

.hero-title {
  margin-top: 8rpx;
  font-size: 56rpx;
  font-weight: 600;
  color: $tempo-ink;
  letter-spacing: 2rpx;
}

/* 汇总卡 */
.summary {
  display: flex;
  align-items: center;
  background: $tempo-panel;
  border-radius: $tempo-radius-lg;
  box-shadow: $tempo-shadow-card;
  padding: 36rpx 0;
  margin-bottom: 48rpx;
}

.summary-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.summary-item-hover {
  opacity: 0.7;
}

.summary-value {
  font-size: 48rpx;
  font-weight: 600;
  color: $tempo-ink;
  line-height: 1.2;
}

.summary-value-warn {
  color: $tempo-red;
}

.summary-label {
  margin-top: 8rpx;
  font-size: 24rpx;
  color: $tempo-ink3;
}

.summary-divider {
  width: 1px;
  height: 56rpx;
  background: $tempo-line;
}

/* 区块 */
.section {
  margin-bottom: 48rpx;
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 8rpx;
  margin-bottom: 20rpx;
}

.section-title {
  font-size: 30rpx;
  font-weight: 600;
  color: $tempo-ink;
}

.section-more {
  font-size: 24rpx;
  color: $tempo-ink3;
}

.card {
  background: $tempo-panel;
  border-radius: $tempo-radius-lg;
  box-shadow: $tempo-shadow-card;
  overflow: hidden;
}

.empty {
  padding: 56rpx 40rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.empty-title {
  font-size: 28rpx;
  color: $tempo-ink2;
  font-weight: 500;
}

.empty-desc {
  margin-top: 10rpx;
  font-size: 24rpx;
  color: $tempo-ink3;
  text-align: center;
  line-height: 1.6;
}

/* 悬浮新建按钮 */
.fab {
  position: fixed;
  right: 40rpx;
  bottom: calc(48rpx + env(safe-area-inset-bottom));
  width: 104rpx;
  height: 104rpx;
  border-radius: 50%;
  background: $tempo-ink;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 12px 32px rgba(23, 23, 23, 0.24);
  z-index: 10;
}

.fab-hover {
  background: #000000;
  opacity: 0.9;
}

/* #ifdef H5 */
/* H5 的 tabBar 浮在页面上，FAB 需要额外上移避让 */
.fab {
  bottom: calc(150rpx + env(safe-area-inset-bottom));
}
/* #endif */

.fab-plus {
  color: #ffffff;
  font-size: 52rpx;
  font-weight: 300;
  line-height: 1;
}
</style>
