<template>
  <view class="page">
    <!-- 用户信息 -->
    <view class="profile">
      <image v-if="userStore.avatar" class="avatar" mode="aspectFill" :src="userStore.avatar" />
      <view v-else class="avatar avatar-fallback">{{ initial }}</view>
      <view class="profile-info">
        <text class="profile-name">{{ userStore.nickname || '微信用户' }}</text>
        <text class="profile-sub">个人空间 · 已登录</text>
      </view>
    </view>

    <!-- 设置分组 -->
    <view class="group">
      <view
        v-for="(item, index) in settings"
        :key="item.key"
        class="row"
        :class="{ 'row-divider': index > 0 }"
        hover-class="row-hover"
        @click="handleSetting(item.label)"
      >
        <text class="row-label">{{ item.label }}</text>
        <text class="row-arrow">›</text>
      </view>
    </view>

    <!-- 退出登录 -->
    <button class="logout-btn" hover-class="logout-btn-hover" @click="handleLogout">退出登录</button>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { logout } from '@/api/auth'
import { useAuthGuard } from '@/composables/use-auth-guard'
import { useUserStore } from '@/stores/user'

useAuthGuard()

const userStore = useUserStore()

const settings = [
  { key: 'space', label: '空间与成员' },
  { key: 'category', label: '分类管理' },
  { key: 'remind', label: '提醒设置' },
  { key: 'about', label: '关于 Tempo' },
]

const initial = computed(() => (userStore.nickname ? userStore.nickname.charAt(0) : '时'))

function handleSetting(label: string) {
  uni.showToast({ icon: 'none', title: `${label}功能开发中` })
}

function handleLogout() {
  uni.showModal({
    cancelText: '取消',
    confirmColor: '#171717',
    content: '退出后需要重新登录才能同步事项',
    success: async (res) => {
      if (!res.confirm) {
        return
      }
      try {
        await logout()
      } catch {
        // 服务端登出失败不阻塞本地退出
      }
      userStore.clear()
      uni.reLaunch({ url: '/pages/login/index' })
    },
    title: '退出登录',
  })
}
</script>

<style lang="scss" scoped>
.page {
  box-sizing: border-box;
  min-height: 100vh;
  padding: 32rpx 40rpx calc(56rpx + env(safe-area-inset-bottom));
  background: $tempo-bg;
}

/* 用户信息 */
.profile {
  display: flex;
  align-items: center;
  padding: 36rpx 32rpx;
  background: $tempo-panel;
  border-radius: $tempo-radius-lg;
  box-shadow: $tempo-shadow-card;
  margin-bottom: 36rpx;
}

.avatar {
  width: 96rpx;
  height: 96rpx;
  border-radius: 50%;
  flex-shrink: 0;
  background: $tempo-fill;
}

.avatar-fallback {
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ffffff;
  background: $tempo-ink;
  font-size: 40rpx;
  font-weight: 600;
}

.profile-info {
  margin-left: 24rpx;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.profile-name {
  font-size: 32rpx;
  font-weight: 600;
  color: $tempo-ink;
}

.profile-sub {
  margin-top: 6rpx;
  font-size: 24rpx;
  color: $tempo-ink3;
}

/* 设置分组 */
.group {
  background: $tempo-panel;
  border-radius: $tempo-radius-lg;
  box-shadow: $tempo-shadow-card;
  overflow: hidden;
}

.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 32rpx;
}

.row-divider {
  border-top: 1px solid $tempo-line;
}

.row-hover {
  background: $tempo-fill;
}

.row-label {
  font-size: 28rpx;
  color: $tempo-ink;
}

.row-arrow {
  font-size: 28rpx;
  color: $tempo-ink3;
}

/* 退出登录 */
.logout-btn {
  margin-top: 36rpx;
  width: 100%;
  height: 92rpx;
  line-height: 92rpx;
  border-radius: $tempo-radius-md;
  background: $tempo-panel;
  color: $tempo-ink2;
  font-size: 28rpx;
  font-weight: 500;
  box-shadow: 0 0 0 1px $tempo-line;
}

.logout-btn-hover {
  background: $tempo-fill;
}
</style>
