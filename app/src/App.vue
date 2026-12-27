<script setup lang="ts">
import { onLaunch, onShow } from '@dcloudio/uni-app'

import { getProfile } from '@/api/auth'
import { useUserStore } from '@/store/modules/user'
import { resetLoginPromptDismissal } from '@/utils/request'

onLaunch(() => {
  const userStore = useUserStore()
  if (userStore.token) {
    getProfile()
      .then((profile) => userStore.setProfile(profile))
      .catch(() => {
        // request 层仅对 401 清理登录态；网络错误和服务端故障保留本地会话。
      })
  }
})

onShow(() => {
  // 从后台重新进入小程序时，允许再次询问登录。
  resetLoginPromptDismissal()
})
</script>

<style lang="scss">
@use './themes/styles/shadcn.scss' as shadcn;
@use './styles/index.scss';
</style>
