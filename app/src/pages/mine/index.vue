<template>
  <view class="page">
    <view class="profile">
      <view v-if="userStore.avatar" class="avatar-wrap">
        <wd-avatar shape="square" size="96rpx" :src="userStore.avatar" />
      </view>
      <view v-else class="brand-mark">
        <text class="brand-mark-text">时</text>
      </view>
      <view class="profile-copy">
        <text class="profile-name">{{ userStore.nickname || '微信用户' }}</text>
        <text class="profile-caption">{{ caption }}</text>
      </view>
    </view>

    <view class="group">
      <wd-cell-group size="large">
        <wd-cell
          v-for="(item, index) in identityRows"
          :key="item.type"
          :border="index > 0"
          :title="item.label"
          :value="item.value"
          is-link
          to="/pages/account-security/index"
        />
        <wd-cell
          v-if="!identityRows.length"
          title="登录方式"
          :value="loading ? '' : '暂无'"
          is-link
          to="/pages/account-security/index"
        />
      </wd-cell-group>
    </view>

    <view class="group">
      <wd-cell-group size="large">
        <wd-cell title="通知偏好" is-link clickable @click="showComingSoon('通知偏好')" />
        <wd-cell border title="外观设置" is-link clickable @click="showComingSoon('外观设置')" />
        <wd-cell border title="关于 Tempo" is-link clickable @click="showComingSoon('关于 Tempo')" />
      </wd-cell-group>
    </view>

    <view class="logout-wrap">
      <wd-button block size="large" type="danger" variant="plain" @click="handleLogout">
        退出登录
      </wd-button>
    </view>

    <text class="footnote">{{ slogan }}</text>
    <wd-toast selector="mine" />
  </view>
</template>

<script setup lang="ts">
import { useToast } from '@wot-ui/ui'
import { computed, onMounted, ref } from 'vue'

import { type AppIdentity, getIdentities, logout } from '@/api/auth'
import { useAuthGuard } from '@/composables/use-auth-guard'
import { config } from '@/config'
import { useUserStore } from '@/stores/user'

const ORDER: AppIdentity['type'][] = ['PHONE', 'EMAIL', 'WECHAT']
const LABELS: Record<AppIdentity['type'], string> = {
  EMAIL: '邮箱',
  PHONE: '手机号',
  WECHAT: '微信',
}

useAuthGuard()
const userStore = useUserStore()
const toast = useToast('mine')
const identities = ref<AppIdentity[]>([])
const loading = ref(true)

const slogan = config.appSlogan.includes('|')
  ? config.appSlogan.split('|').pop()!.trim()
  : config.appSlogan

const caption = computed(() => {
  if (loading.value) {
    return 'Tempo 账号'
  }
  const bound = identities.value.filter((item) => item.bound).length
  return bound ? `Tempo 账号 · 已绑定 ${bound} 项` : 'Tempo 账号 · 未绑定'
})

const identityRows = computed(() => {
  const bound = new Map(
    identities.value.filter((item) => item.bound).map((item) => [item.type, item]),
  )
  return ORDER.filter((type) => bound.has(type)).map((type) => ({
    label: LABELS[type],
    type,
    value: bound.get(type)?.maskedValue ?? '',
  }))
})

function showComingSoon(name: string) {
  toast.info(`${name}功能即将开放`)
}

async function loadIdentities() {
  try {
    identities.value = await getIdentities()
  } catch {
    identities.value = []
  } finally {
    loading.value = false
  }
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
        /* 服务端登出失败不阻塞本地退出 */
      }
      userStore.clear()
      uni.reLaunch({ url: '/pages/login/index' })
    },
    title: '退出登录',
  })
}

onMounted(loadIdentities)
</script>

<style lang="scss" scoped>
.page {
  box-sizing: border-box;
  width: 100%;
  max-width: 900rpx;
  min-height: 100vh;
  margin: 0 auto;
  padding: 32rpx 32rpx calc(48rpx + env(safe-area-inset-bottom));
  background: $tempo-bg;
}

.profile {
  display: flex;
  align-items: center;
  padding: 40rpx 32rpx;
  border-radius: 8px;
  background: $tempo-panel;
}
.avatar-wrap {
  flex-shrink: 0;
  width: 96rpx;
  height: 96rpx;
  overflow: hidden;
  border-radius: 24rpx;
}
.brand-mark {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 96rpx;
  height: 96rpx;
  border-radius: 24rpx;
  background: $tempo-ink;
}
.brand-mark-text {
  color: #fff;
  font-size: 46rpx;
  font-weight: 600;
  line-height: 1;
}
.profile-copy {
  display: flex;
  flex-direction: column;
  min-width: 0;
  margin-left: 24rpx;
}
.profile-name {
  color: $tempo-ink;
  font-size: 36rpx;
  font-weight: 600;
  line-height: 1.4;
}
.profile-caption {
  margin-top: 6rpx;
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1.6;
}

.group {
  margin-top: 32rpx;
  overflow: hidden;
  border-radius: 8px;
  background: $tempo-panel;
}

.logout-wrap {
  margin-top: 32rpx;
}

.footnote {
  display: block;
  margin-top: 48rpx;
  color: $tempo-ink3;
  font-size: 22rpx;
  line-height: 1.7;
  text-align: center;
}
</style>