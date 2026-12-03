<script setup lang="ts">
import { onHide, onLaunch, onShow } from '@dcloudio/uni-app'

import { useUserStore } from '@/stores/user'
import { setUnauthorizedHandler } from '@/utils/request'

onLaunch(() => {
  // 本地有 token 时，启动即校验并恢复登录态；失败由请求层统一跳转登录页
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

/* 全局基础样式：对齐 workstation-teacher 设计令牌 */
page {
  background: #f7f7f7;
  color: #171717;
  font-size: 28rpx;
  line-height: 1.5;
}

view {
  box-sizing: border-box;
}

button::after {
  border: none;
}
</style>
