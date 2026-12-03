<template>
  <view class="space-switcher">
    <view class="trigger" hover-class="trigger-hover" @click="visible = true">
      <text class="trigger-label">当前空间</text>
      <text class="trigger-name">个人空间</text>
      <wd-tag type="primary" variant="light" size="small" round>仅自己</wd-tag>
      <text class="trigger-chevron">⌄</text>
    </view>

    <wd-popup v-model="visible" position="bottom" round safe-area-inset-bottom :z-index="1200">
      <view class="popup-content">
        <view class="popup-heading">
          <text class="popup-title">切换空间</text>
          <text class="popup-caption">每个空间的事项和记录各自独立</text>
        </view>

        <wd-cell-group title="个人空间" insert border custom-style="margin: 0 0 24rpx;">
          <wd-cell title="个人空间" label="仅你可见" clickable>
            <template #suffix>
              <wd-tag type="primary" variant="light" size="small" round>当前</wd-tag>
            </template>
          </wd-cell>
        </wd-cell-group>

        <wd-cell-group title="共享空间" value="0 个" insert border custom-style="margin: 0;">
          <wd-empty icon="user-group" icon-size="40" tip="还没有共享空间">
            <template #bottom>
              <text class="empty-caption">邀请家人一起管理共同的事项</text>
            </template>
          </wd-empty>
        </wd-cell-group>

        <view class="popup-actions">
          <wd-button type="primary" custom-style="flex: 1;" @click="showComingSoon('创建共享空间')"
            >创建共享空间</wd-button
          >
          <wd-button variant="plain" custom-style="flex: 1;" @click="showComingSoon('加入共享空间')"
            >输入邀请码加入</wd-button
          >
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
  min-height: 74rpx;
  padding: 0 15rpx;
  border: 1px solid $tempo-line2;
  border-radius: 18rpx;
  background: $tempo-panel;
}

.trigger-hover {
  background: $tempo-fill;
}
.trigger-label {
  margin-right: 10rpx;
  color: $tempo-ink3;
  font-size: 19rpx;
}
.trigger-name {
  margin-right: 10rpx;
  color: $tempo-ink;
  font-size: 23rpx;
  font-weight: 600;
}
.trigger-chevron {
  margin-left: 8rpx;
  color: $tempo-ink3;
  font-size: 26rpx;
}
.popup-content {
  padding: 38rpx 30rpx 30rpx;
  background: $tempo-bg;
}
.popup-heading {
  display: flex;
  flex-direction: column;
  margin: 0 10rpx 28rpx;
}
.popup-title {
  color: $tempo-ink;
  font-size: 36rpx;
  font-weight: 650;
}
.popup-caption {
  margin-top: 8rpx;
  color: $tempo-ink3;
  font-size: 23rpx;
}
.empty-caption {
  display: block;
  margin-top: 8rpx;
  color: $tempo-ink3;
  font-size: 22rpx;
}
.popup-actions {
  display: flex;
  gap: 14rpx;
  margin: 22rpx 0 8rpx;
}
</style>
