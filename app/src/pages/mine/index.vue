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

    <view class="block">
      <ListCell :items="identityItems" />
    </view>

    <view class="block">
      <ListCell :items="preferenceItems" @select="onPreferenceSelect" />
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
import { computed, nextTick, onMounted, ref } from 'vue'

import ListCell, { type ListCellItem } from '@/components/ListCell.vue'
import { type AppIdentity, getIdentities, logout } from '@/api/auth'
import { useAuthGuard } from '@/composables/use-auth-guard'
import { config } from '@/config'
import { useUserStore } from '@/store/modules/user'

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

const identityItems = computed<ListCellItem[]>(() => {
  if (identityRows.value.length) {
    return identityRows.value.map((row) => ({
      key: row.type,
      title: row.label,
      value: row.value,
      link: true,
      to: '/packageMine/pages/account-security/index',
    }))
  }
  return [
    {
      key: 'empty',
      title: '登录方式',
      value: loading.value ? '' : '暂无',
      link: true,
      to: '/packageMine/pages/account-security/index',
    },
  ]
})

const preferenceItems: ListCellItem[] = [
  {
    key: 'profile',
    title: '个人档案',
    value: '',
    to: '/packageMine/pages/profile/index',
  },
  { key: 'spaces', title: '空间与成员', value: '个人空间', to: '/packageMine/pages/spaces/index' },
  { key: 'notify', title: '通知偏好', link: true },
  { key: 'theme', title: '外观设置', link: true },
  { key: 'about', title: '关于 Tempo', to: '/packageMine/pages/about/index' },
]

function showComingSoon(name: string) {
  toast.info(`${name}功能即将开放`)
}

function onPreferenceSelect(item: ListCellItem) {
  if (item.key === 'notify') {
    showComingSoon('通知偏好')
  } else if (item.key === 'theme') {
    showComingSoon('外观设置')
  }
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
      // 持久化插件是 state 变化后异步写盘，等它写完再清，否则又被写回空值
      await nextTick()
      uni.clearStorageSync()
      uni.reLaunch({ url: '/pages/login/index' })
    },
    title: '退出登录',
  })
}

onMounted(loadIdentities)
</script>

<style lang="scss" scoped>
.page {
  width: 100%;
  height: 100%;
  padding: 32rpx;

  .profile {
    display: flex;
    align-items: center;
    padding: 40rpx 32rpx;
    border-radius: 8px;
    background: $tempo-panel;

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

      .brand-mark-text {
        color: #fff;
        font-size: 46rpx;
        font-weight: 600;
        line-height: 1;
      }
    }

    .profile-copy {
      display: flex;
      flex-direction: column;
      min-width: 0;
      margin-left: 24rpx;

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
    }
  }

  .block {
    margin-top: 32rpx;
  }

  .logout-wrap {
    margin-top: 32rpx;
  }

  .footnote {
    display: block;
    margin-top: 48rpx;
    color: $tempo-ink3;
    font-size: 24rpx;
    line-height: 1.7;
    text-align: center;
  }
}
</style>
