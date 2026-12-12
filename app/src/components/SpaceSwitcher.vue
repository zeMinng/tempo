<template>
  <view class="space-switcher">
    <view class="trigger" hover-class="trigger-hover" @click="visible = true">
      <text class="trigger-name">个人空间</text>
      <view class="trigger-chev">
        <wd-icon name="arrow-down" :size="14" color="#9a9a97" />
      </view>
    </view>

    <wd-popup v-model="visible" position="bottom" round safe-area-inset-bottom :z-index="1200">
      <view class="popup-content">
        <text class="popup-title">切换空间</text>

        <text class="section first">个人空间</text>
        <view class="group">
          <wd-cell-group size="large">
            <wd-cell title="个人空间" value="当前" />
          </wd-cell-group>
        </view>

        <text class="section">共享空间</text>
        <view class="group">
          <view class="empty">
            <text class="empty-text">还没有共享空间</text>
          </view>
        </view>

        <view class="popup-actions">
          <wd-button type="primary" size="large" block @click="showComingSoon('创建共享空间')">
            创建共享空间
          </wd-button>
        </view>
        <view class="popup-actions second">
          <wd-button variant="plain" size="large" block @click="showComingSoon('加入共享空间')">
            输入邀请码加入
          </wd-button>
        </view>
      </view>
    </wd-popup>
    <wd-toast selector="space-switcher" />
  </view>
</template>

<script setup lang="ts">
import { useToast } from '@wot-ui/ui'
import { ref } from 'vue'

const visible = ref(false)
const toast = useToast('space-switcher')

function showComingSoon(action: string) {
  visible.value = false
  toast.info(`${action}功能即将开放`)
}
</script>

<style lang="scss" scoped>
.trigger {
  display: flex;
  align-items: center;
  min-height: 56rpx;
  padding: 0 4rpx;
}
.trigger-hover {
  opacity: 0.6;
}
.trigger-name {
  color: $tempo-ink;
  font-size: 28rpx;
  font-weight: 600;
  line-height: 1.4;
}
.trigger-chev {
  display: flex;
  align-items: center;
  margin-left: 8rpx;
}

.popup-content {
  padding: 40rpx 32rpx calc(32rpx + env(safe-area-inset-bottom));
  background: $tempo-bg;
}
.popup-title {
  display: block;
  margin: 0 8rpx 8rpx;
  color: $tempo-ink;
  font-size: 36rpx;
  font-weight: 600;
  line-height: 1.4;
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

.group {
  overflow: hidden;
  border-radius: 8px;
  background: $tempo-panel;
}

.empty {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 180rpx;
}
.empty-text {
  color: $tempo-ink3;
  font-size: 26rpx;
  line-height: 1.6;
}

.popup-actions {
  margin-top: 40rpx;
}
.popup-actions.second {
  margin-top: 16rpx;
}
</style>
