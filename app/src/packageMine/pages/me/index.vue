<template>
  <view class="page">
    <!-- 头像、昵称同一张卡：头像要右侧缩略图，昵称直接复用组件样式 -->
    <wd-cell-group insert size="large" custom-style="margin: 0">
      <wd-cell title="头像" is-link center @click="pickAvatar">
        <view class="avatar-tile">
          <image v-if="avatar && !uploading" class="avatar-img" :src="avatar" mode="aspectFill" />
          <text v-else-if="!uploading" class="avatar-mark">时</text>
          <text v-if="uploading" class="avatar-text">上传中</text>
        </view>
      </wd-cell>
      <wd-cell
        title="昵称"
        :value="userStore.nickname || '未设置'"
        is-link
        center
        border
        @click="toNickname"
      />
    </wd-cell-group>

    <view class="gap" />

    <ListCell :items="accountItems" />

    <wd-toast selector="me" />
  </view>
</template>

<script setup lang="ts">
import { onShow } from '@dcloudio/uni-app'
import { useToast } from '@wot-ui/ui'
import { computed, ref } from 'vue'

import { type AppIdentity, getIdentities, getProfile, updateProfile } from '@/api/auth'
import { uploadImage } from '@/api/upload'
import ListCell, { type ListCellItem } from '@/components/ListCell.vue'
import { useUserStore } from '@/store/modules/user'

const userStore = useUserStore()
const toast = useToast('me')
const avatar = ref('')
const uploading = ref(false)
const identities = ref<AppIdentity[]>([])
const loadingIdentities = ref(true)

const boundText = computed(() => {
  const bound = identities.value.filter((item) => item.bound).length
  return bound ? `已绑定 ${bound} 项` : '未绑定'
})

const accountItems = computed<ListCellItem[]>(() => [
  {
    key: 'security',
    title: '账号与安全',
    value: loadingIdentities.value ? '' : boundText.value,
    to: '/packageMine/pages/account-security/index',
  },
])

/** 这一页只展示和跳转，编辑在子页面/选图里做 */
async function loadProfile() {
  avatar.value = userStore.avatar
  try {
    const profile = await getProfile()
    avatar.value = profile.avatar ?? ''
    userStore.setProfile(profile)
  } catch {
    // 拉取失败就沿用本地缓存
  }
}

async function loadIdentities() {
  try {
    identities.value = await getIdentities()
  } catch {
    identities.value = []
  } finally {
    loadingIdentities.value = false
  }
}

function toNickname() {
  uni.navigateTo({ url: '/packageMine/pages/me/edit?field=nickname' })
}

function pickAvatar() {
  if (uploading.value) {
    return
  }
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    success: async (res) => {
      const filePath = res.tempFilePaths[0]
      if (!filePath) {
        return
      }
      uploading.value = true
      try {
        const url = await uploadImage(filePath)
        // 头像一步到底，选完直接落库，不另开编辑页
        const profile = await updateProfile({ avatar: url })
        avatar.value = profile.avatar
        userStore.setProfile(profile)
        toast.success('头像已更新')
      } catch {
        toast.error('头像更新失败，请重试')
      } finally {
        uploading.value = false
      }
    },
  })
}

onShow(() => {
  loadProfile()
  loadIdentities()
})
</script>

<style lang="scss" scoped>
.page {
  width: 100%;
  height: 100%;
  padding: 12rpx 32rpx 32rpx;

  .gap {
    height: 24rpx;
  }

  .avatar-tile {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 88rpx;
    height: 88rpx;
    /* 值区是撑满的块，靠 auto 左边距把方块推到最右，跟箭头挨着 */
    margin-left: auto;
    overflow: hidden;
    border-radius: 20rpx;
    background: $tempo-ink;
  }

  .avatar-img {
    width: 100%;
    height: 100%;
  }

  .avatar-mark {
    color: #fff;
    font-size: 40rpx;
    font-weight: 600;
    line-height: 1;
  }

  .avatar-text {
    color: #fff;
    font-size: 20rpx;
  }
}
</style>
