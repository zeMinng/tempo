<template>
  <view class="page">
    <view class="head">
      <SpaceSwitcher />
    </view>

    <view class="card">
      <view class="search">
        <wd-search
          v-model="keyword"
          hide-cancel
          placeholder-left
          placeholder="搜索事项名称或备注"
          @search="handleSearch"
        />
      </view>

      <wd-tabs
        v-model="activeType"
        color="#171717"
        inactive-color="#858480"
        line-theme="underline"
        :animated="false"
      >
        <wd-tab title="全部" name="all">
          <view class="empty">
            <text class="empty-text">还没有事项</text>
          </view>
        </wd-tab>
        <wd-tab title="周期" name="cycle">
          <view class="empty">
            <text class="empty-text">还没有周期事项</text>
          </view>
        </wd-tab>
        <wd-tab title="到期" name="deadline">
          <view class="empty">
            <text class="empty-text">还没有到期事项</text>
          </view>
        </wd-tab>
      </wd-tabs>
    </view>

    <view class="submit">
      <wd-button type="primary" size="large" block @click="openCreate">新建</wd-button>
    </view>
    <wd-toast selector="items" />
  </view>
</template>

<script setup lang="ts">
import { useToast } from '@wot-ui/ui'
import { ref } from 'vue'

import SpaceSwitcher from '@/components/SpaceSwitcher.vue'
import { useAuthGuard } from '@/composables/use-auth-guard'

useAuthGuard()
const keyword = ref(''),
  activeType = ref('all')
const toast = useToast('items')

function handleSearch() {
  if (keyword.value) {
    toast.info('事项搜索功能即将开放')
  }
}

function openCreate() {
  uni.navigateTo({ url: '/packageRecord/pages/item/create' })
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
  padding: 4rpx 0 20rpx;
}

.card {
  overflow: hidden;
  margin-top: 8rpx;
  padding: 0 16rpx 16rpx;
  border-radius: 8px;
  background: $tempo-panel;
}

.search {
  padding: 24rpx 0 8rpx;
}

.empty {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 360rpx;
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