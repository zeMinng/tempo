import { defineStore } from 'pinia'

import { getProfile, passwordLogin, registerAccount, wechatLogin } from '@/api/auth'
import type { AuthLoginResp, UserInfo } from '@/types/api'
import { clearToken, getToken, setToken } from '@/utils/request'

const USER_KEY = 'tempo_user'

function readCachedUser(): UserInfo | null {
  try {
    const raw = uni.getStorageSync(USER_KEY)
    return raw ? (JSON.parse(raw) as UserInfo) : null
  } catch {
    return null
  }
}

/**
 * 登录态管理：token 与用户信息持久化在本地缓存，
 * App 启动时通过 refreshProfile 校验 token 并恢复登录态。
 */
export const useUserStore = defineStore('user', {
  actions: {
    /** 清空登录态（本地登出） */
    clear() {
      this.token = ''
      this.userInfo = null
      clearToken()
      uni.removeStorageSync(USER_KEY)
    },

    /** 微信登录：uni.login 拿 code → 后端换 token */
    async loginByWechat(code: string) {
      const result = await wechatLogin(code)
      this.setLoginResult(result)
      return result
    },

    async loginByPassword(type: 'EMAIL' | 'PHONE', target: string, password: string) {
      const result = await passwordLogin(type, target, password)
      this.setLoginResult(result)
      return result
    },

    async registerByCode(type: 'EMAIL' | 'PHONE', target: string, code: string, password: string) {
      const result = await registerAccount(type, target, code, password)
      this.setLoginResult(result)
      return result
    },

    /** 用本地 token 换取最新用户信息；失败返回 false */
    async refreshProfile(): Promise<boolean> {
      if (!this.token) {
        return false
      }
      try {
        const profile = await getProfile()
        this.userInfo = { id: profile.id, nickname: profile.nickname, avatar: profile.avatar }
        uni.setStorageSync(USER_KEY, JSON.stringify(this.userInfo))
        return true
      } catch {
        return false
      }
    },

    setLoginResult(result: AuthLoginResp) {
      this.token = result.accessToken
      this.userInfo = {
        id: result.userId,
        nickname: result.nickname,
        avatar: result.avatar,
      }
      setToken(result.accessToken)
      uni.setStorageSync(USER_KEY, JSON.stringify(this.userInfo))
    },
  },
  getters: {
    avatar: (state) => state.userInfo?.avatar ?? '',
    isLoggedIn: (state) => Boolean(state.token),
    nickname: (state) => state.userInfo?.nickname ?? '',
  },
  state: () => ({
    token: getToken(),
    userInfo: readCachedUser(),
  }),
})
