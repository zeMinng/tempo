<template>
  <view class="page">
    <!-- 搜索 -->
    <view class="search">
      <view class="search-icon">
        <view class="search-lens" />
        <view class="search-handle" />
      </view>
      <input
        v-model="keyword"
        class="search-input"
        confirm-type="search"
        placeholder="搜索事项名称或备注"
        placeholder-class="search-placeholder"
      />
    </view>

    <!-- 类型筛选 -->
    <scroll-view class="filters" scroll-x>
      <view class="filter-track">
        <view
          v-for="item in filters"
          :key="item.key"
          class="chip"
          :class="{ 'chip-active': type === item.key }"
          @click="type = item.key"
        >
          <text class="chip-text" :class="{ 'chip-text-active': type === item.key }">{{ item.label }}</text>
        </view>
      </view>
    </scroll-view>

    <!-- 列表 / 空态 -->
    <view class="list-card">
      <view class="empty">
        <text class="empty-title">{{ emptyTitle }}</text>
        <text class="empty-desc">事项接口接入后，这里会按到期时间排序展示</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

import { useAuthGuard } from '@/composables/use-auth-guard'

useAuthGuard()

const filters = [
  { key: 'all', label: '全部' },
  { key: 'cycle', label: '周期' },
  { key: 'deadline', label: '到期' },
]

const keyword = ref(''),
  type = ref('all')

const emptyTitle = computed(() => (keyword.value ? '没有匹配的事项' : '还没有事项'))
</script>

<style lang="scss" scoped>
.page {
  box-sizing: border-box;
  min-height: 100vh;
  padding: 32rpx 40rpx calc(48rpx + env(safe-area-inset-bottom));
  background: $tempo-bg;
}

/* 搜索框 */
.search {
  display: flex;
  align-items: center;
  height: 84rpx;
  padding: 0 28rpx;
  border-radius: $tempo-radius-md;
  background: $tempo-panel;
  box-shadow: 0 1px 0 $tempo-line;
}

/* 搜索图标：CSS 画的放大镜，避免依赖字体 */
.search-icon {
  position: relative;
  width: 34rpx;
  height: 34rpx;
  margin-right: 16rpx;
  flex-shrink: 0;
}

.search-lens {
  width: 24rpx;
  height: 24rpx;
  border: 2rpx solid $tempo-ink3;
  border-radius: 50%;
}

.search-handle {
  position: absolute;
  right: 0;
  bottom: 2rpx;
  width: 12rpx;
  height: 2rpx;
  background: $tempo-ink3;
  transform: rotate(45deg);
}

.search-input {
  flex: 1;
  height: 84rpx;
  font-size: 28rpx;
  color: $tempo-ink;
}

.search-placeholder {
  color: $tempo-ink3;
  font-size: 26rpx;
}

/* 筛选 chips */
.filters {
  margin: 28rpx 0 36rpx;
  white-space: nowrap;
}

.filter-track {
  display: flex;
  gap: 16rpx;
}

.chip {
  padding: 14rpx 32rpx;
  border-radius: 999rpx;
  background: $tempo-panel;
  box-shadow: 0 0 0 1px $tempo-line;
}

.chip-active {
  background: $tempo-ink;
  box-shadow: none;
}

.chip-text {
  font-size: 24rpx;
  color: $tempo-ink2;
}

.chip-text-active {
  color: #ffffff;
}

/* 列表卡 */
.list-card {
  background: $tempo-panel;
  border-radius: $tempo-radius-lg;
  box-shadow: $tempo-shadow-card;
}

.empty {
  padding: 80rpx 40rpx;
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
</style>
