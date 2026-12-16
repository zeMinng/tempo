<template>
  <view class="page">
    <text class="section first">个人空间</text>
    <view class="card">
      <wd-cell-group size="large">
        <wd-cell title="我的个人空间" value="当前" />
      </wd-cell-group>
    </view>

    <text class="section">共享空间</text>
    <view class="card">
      <view class="empty">
        <text class="empty-text">还没有共享空间</text>
      </view>
    </view>

    <view class="submit">
      <wd-button type="primary" size="large" block @click="showComingSoon('创建共享空间')">
        创建共享空间
      </wd-button>
    </view>
    <view class="submit second">
      <wd-button
        variant="plain"
        type="info"
        size="large"
        block
        @click="showComingSoon('加入共享空间')"
      >
        输入邀请码加入
      </wd-button>
    </view>

    <text class="footnote">个人空间始终属于你，共享空间只包含成员共同维护的事项。</text>
    <wd-toast selector="spaces" />
  </view>
</template>

<script setup lang="ts">
import { useToast } from '@wot-ui/ui'

import { useAuthGuard } from '@/composables/use-auth-guard'

useAuthGuard()
const toast = useToast('spaces')

function showComingSoon(action: string) {
  toast.info(`${action}功能即将开放`)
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

.section {
  display: block;
  margin: 32rpx 8rpx 12rpx;
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1.4;
}
.section.first {
  margin-top: 16rpx;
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
.submit.second {
  margin-top: 16rpx;
}

.footnote {
  display: block;
  margin-top: 40rpx;
  color: $tempo-ink3;
  font-size: 22rpx;
  line-height: 1.7;
  text-align: center;
}
</style>
