import { ref } from 'vue'

import type { AuthLoginResp } from '@/types/api'

function enterHome() {
  uni.reLaunch({ url: '/pages/index/index' })
}

/**
 * 登录/注册成功后的完善资料弹层。
 * 该不该问由后端 needProfile 决定（只看昵称是不是空的或占位值）；跳过不落库，
 * 下次登录资料还不全就再问一次，填好之后自然不再弹。
 */
export function useProfileGuide() {
  const visible = ref(false)

  /** 登录或注册成功后调用：要补资料就弹层，否则直接进首页 */
  function afterAuth(result: AuthLoginResp) {
    visible.value = Boolean(result.needProfile)
    if (!visible.value) {
      enterHome()
    }
  }

  /** 弹层关掉（保存或跳过）再进首页，跳页不能把弹层带走 */
  function onToggle(value: boolean) {
    visible.value = value
    if (!value) {
      enterHome()
    }
  }

  return { visible, afterAuth, onToggle }
}
