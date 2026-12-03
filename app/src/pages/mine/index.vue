<template>
  <view class="page">
    <view class="profile-card">
      <wd-avatar
        :src="userStore.avatar || undefined"
        :text="userStore.avatar ? undefined : initial"
        size="64"
        bg-color="#171717"
        color="#ffffff"
      />
      <view class="profile-copy">
        <text class="profile-name">{{ userStore.nickname || '微信用户' }}</text>
        <text class="profile-caption">Tempo 账号 · 已登录</text>
      </view>
      <wd-tag type="success" variant="light" size="small" round>已登录</wd-tag>
    </view>

    <wd-cell-group title="账号与安全" insert border custom-style="margin: 24rpx 0 0;">
      <wd-cell title="账号安全" label="手机号与邮箱绑定" is-link @click="openAccountSecurity" />
      <wd-cell
        title="通知偏好"
        label="提醒渠道与时间"
        is-link
        @click="showComingSoon('通知偏好')"
      />
    </wd-cell-group>

    <wd-cell-group title="偏好设置" insert border custom-style="margin: 24rpx 0 0;">
      <wd-cell title="外观设置" label="主题与显示" is-link @click="showComingSoon('外观设置')" />
      <wd-cell
        title="关于 Tempo"
        label="版本与产品说明"
        is-link
        @click="showComingSoon('关于 Tempo')"
      />
    </wd-cell-group>

    <wd-button class="logout-button" type="danger" variant="plain" block @click="handleLogout">
      退出登录
    </wd-button>
    <text class="version">Tempo · 让生活有序，让提醒恰时</text>
    <wd-toast selector="mine" />
  </view>
</template>

<script setup lang="ts">
import { useToast } from '@wot-ui/ui'
import { computed } from 'vue'

import { logout } from '@/api/auth'
import { useAuthGuard } from '@/composables/use-auth-guard'
import { useUserStore } from '@/stores/user'

useAuthGuard()
const userStore = useUserStore()
const toast = useToast('mine')
const initial = computed(() => (userStore.nickname ? userStore.nickname.charAt(0) : '时'))

function showComingSoon(name: string) {
  toast.info(`${name}功能即将开放`)
}

function openAccountSecurity() {
  uni.navigateTo({ url: '/pages/account-security/index' })
}

function handleLogout() {
  uni.showModal({
    cancelText: '取消',
    confirmColor: '#171717',
    content: '退出后需要重新登录才能同步事项',
    success: async (res) => {
      if (!res.confirm) return
      try {
        await logout()
      } catch {
        /* 服务端登出失败不阻塞本地退出 */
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
  width: 100%;
  max-width: 900rpx;
  min-height: 100vh;
  margin: 0 auto;
  padding: 18rpx 30rpx calc(140rpx + env(safe-area-inset-bottom));
  background: $tempo-bg;
}
.profile-card {
  display: flex;
  align-items: center;
  margin-bottom: 2rpx;
  padding: 24rpx 25rpx;
  border: 1px solid $tempo-line;
  border-radius: $tempo-radius-lg;
  background: $tempo-panel;
}
.profile-copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  margin-left: 18rpx;
}
.profile-name {
  color: $tempo-ink;
  font-size: 28rpx;
  font-weight: 650;
}
.profile-caption {
  margin-top: 6rpx;
  color: $tempo-ink3;
  font-size: 21rpx;
}
.logout-button {
  margin-top: 32rpx;
}
.version {
  display: block;
  margin-top: 20rpx;
  color: $tempo-ink3;
  font-size: 19rpx;
  text-align: center;
}
</style>
