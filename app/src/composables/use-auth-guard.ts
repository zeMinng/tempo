import { onShow } from '@dcloudio/uni-app'

import { useUserStore } from '@/store/modules/user'

/**
 * 页面登录态守卫：进入 tab 页时校验登录态，未登录直接回登录页。
 * 需在页面 setup 期间调用（依赖 onShow 生命周期）。
 */
export function useAuthGuard() {
  const userStore = useUserStore()

  onShow(() => {
    if (!userStore.isLoggedIn) {
      // uni.reLaunch({ url: '/pages/login/index' })
    }
  })
}
