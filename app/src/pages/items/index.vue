<template>
  <view class="page">
    <view class="context-row">
      <text class="context-label">查看当前空间的事项</text>
      <SpaceSwitcher />
    </view>

    <wd-search
      v-model="keyword"
      variant="light"
      hide-cancel
      placeholder="搜索事项名称或备注"
      @search="handleSearch"
    />

    <wd-tabs
      v-model="activeType"
      color="#171717"
      inactive-color="#858480"
      line-theme="underline"
      :animated="false"
    >
      <wd-tab title="全部" name="all">
        <view class="tab-content">
          <wd-empty icon="list" icon-size="44" tip="还没有事项">
            <template #bottom>
              <text class="empty-caption">创建第一件事，让重要的日子有迹可循</text>
              <wd-button class="tab-create" type="primary" round @click="showComingSoon"
                >新建事项</wd-button
              >
            </template>
          </wd-empty>
        </view>
      </wd-tab>
      <wd-tab title="周期" name="cycle">
        <view class="tab-content">
          <wd-empty icon="clock-circle" icon-size="44" tip="还没有周期事项">
            <template #bottom
              ><text class="empty-caption">重复发生的小事，可以集中放在这里</text></template
            >
          </wd-empty>
        </view>
      </wd-tab>
      <wd-tab title="到期" name="deadline">
        <view class="tab-content">
          <wd-empty icon="calendar-line" icon-size="44" tip="还没有到期事项">
            <template #bottom
              ><text class="empty-caption">证件、保单和订阅都可以在这里追踪</text></template
            >
          </wd-empty>
        </view>
      </wd-tab>
    </wd-tabs>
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
  if (keyword.value) toast.info('事项搜索功能即将开放')
}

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
  padding: 16rpx 30rpx calc(130rpx + env(safe-area-inset-bottom));
  background: $tempo-bg;
}
.context-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 0 0 18rpx;
}
.context-label {
  color: $tempo-ink3;
  font-size: 21rpx;
}
.tab-content {
  min-height: 540rpx;
  padding-top: 24rpx;
}
.empty-caption {
  display: block;
  margin: 9rpx 24rpx 0;
  color: $tempo-ink3;
  font-size: 21rpx;
  line-height: 1.5;
}
.tab-create {
  margin-top: 24rpx;
}
</style>
