<script setup lang="ts">
import { onError, onLaunch, onPageNotFound, onShow, onUnhandledRejection } from '@dcloudio/uni-app'

import { resetLoginPromptDismissal } from '@/utils/http'
import { checkMiniProgramUpdate } from '@/utils/version/version'

/** 全局异常兜底：脚本错误落到小程序后台「错误日志」，避免点了没反应又查不到原因。 */
onError((error) => {
  console.error('[App] 未捕获异常', error)
})

/** Promise 未捕获的拒绝默认只在开发工具里可见，这里统一打出来。 */
onUnhandledRejection(({ reason }) => {
  console.error('[App] 未处理的 Promise 拒绝', reason)
})

onLaunch(() => {
  checkMiniProgramUpdate()
})

onShow(() => {
  /** 从后台重新进入小程序时，允许再次询问登录。 */
  resetLoginPromptDismissal()
})

/** 旧分享链接、改版后废弃的页面：兜回首页，别停在小程序「页面不存在」白页上。 */
onPageNotFound(({ path }) => {
  console.error('[App] 页面不存在', path)
  uni.reLaunch({ url: '/pages/index/index' })
})
</script>

<style lang="scss">
@use './themes/styles/shadcn.scss' as shadcn;
@use './styles/index.scss';
</style>
