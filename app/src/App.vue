<script setup lang="ts">
import { onHide, onLaunch, onShow } from '@dcloudio/uni-app'

import { useUserStore } from '@/store/modules/user'
import { setUnauthorizedHandler } from '@/utils/request'

onLaunch(() => {
  // 本地有 token 时，启动即校验；仅 401 会清登录态并跳转，网络或服务端故障保留登录态。
  const userStore = useUserStore()
  setUnauthorizedHandler(() => userStore.clear())
  userStore.refreshProfile()
})

onShow(() => {
  console.log('App Show')
})

onHide(() => {
  console.log('App Hide')
})
</script>

<style lang="scss">
@use './themes/styles/shadcn.scss' as shadcn;
@use './styles/index.scss';
</style>
