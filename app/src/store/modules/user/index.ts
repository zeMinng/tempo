import { defineStore } from 'pinia'

import type { AuthLoginResp, AuthProfileResp, UserInfo } from '@/types/api'
import { resetUnauthorizedState } from '@/utils/request'

import { initializeUserSession, resetUserSession } from '../../session'
interface UserState {
  token: string
  userInfo: UserInfo | null
}

/**
 * 登录态 store：token 与当前用户信息，utils/request.ts 直接从这里取 token。
 * persist 整份 state；登录、登出会连带清理字典、档案、身材缓存，避免串账号。
 */
export const useUserStore = defineStore('user', {
  state: (): UserState => ({
    token: '',
    userInfo: null,
  }),

  getters: {
    avatar: (state) => state.userInfo?.avatar ?? '',
    isLoggedIn: (state) => Boolean(state.token),
    nickname: (state) => state.userInfo?.nickname ?? '',
  },

  actions: {
    /** 清空登录态（本地登出），字典缓存跟着一起清 */
    clear() {
      this.token = ''
      this.userInfo = null
      resetUserSession()
    },

    /** 页面拿到接口结果后写进来，store 不自己发请求 */
    setProfile(profile: AuthProfileResp) {
      this.userInfo = { id: profile.id, nickname: profile.nickname, avatar: profile.avatar }
    },

    /** 页面登录/注册成功后把接口结果交进来，统一把token 与用户信息保存 */
    setLoginResult(result: AuthLoginResp) {
      // 登录成功后复位 401 处理标记，否则本次会话后续再收到 401 将不再清理登录态
      resetUnauthorizedState()
      this.clear()
      this.token = result.accessToken
      this.userInfo = {
        id: result.userId,
        nickname: result.nickname,
        avatar: result.avatar,
      }
      initializeUserSession()
    },
  },
  persist: true,
})
