<script setup lang="ts">
import { onLaunch, onShow } from '@dcloudio/uni-app'

import { getProfile } from '@/api/auth'
import { useUserStore } from '@/store/modules/user'
import { resetLoginPromptDismissal } from '@/utils/http'

// 恢复登录态并刷新资料；60 秒内不重复请求（冷启动时 onLaunch 与 onShow 会先后触发）
let lastProfileAt = 0
function refreshProfile() {
  const userStore = useUserStore()
  if (!userStore.token) return
  if (Date.now() - lastProfileAt < 60_000) return
  lastProfileAt = Date.now()
  getProfile()
    .then((profile) => userStore.setProfile(profile))
    .catch(() => {
      // request 层仅对 401 清理登录态；网络错误和服务端故障保留本地会话。
    })
}

onLaunch(() => {
  refreshProfile()
})

onShow(() => {
  // 从后台重新进入小程序时，允许再次询问登录。
  resetLoginPromptDismissal()
  // 切回前台也算一次活跃，顺带刷新昵称头像
  refreshProfile()
})
</script>

<style lang="scss">
@use './themes/styles/shadcn.scss' as shadcn;
@use './styles/index.scss';
</style>
