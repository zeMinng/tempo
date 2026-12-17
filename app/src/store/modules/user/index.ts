import { defineStore } from 'pinia'

import { getProfile } from '@/api/auth'
import type { AuthLoginResp, UserInfo } from '@/types/api'

import { useProfileDictionaryStore } from '../dict/profile'
import { useArchiveStore } from './archive'
import { useMeasurementsStore } from './measurements'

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
      useProfileDictionaryStore().reset()
      useArchiveStore().reset()
      useMeasurementsStore().reset()
    },

    /** 用本地 token 换取最新用户信息；失败返回 false */
    async refreshProfile(): Promise<boolean> {
      if (!this.token) {
        return false
      }
      try {
        const profile = await getProfile()
        this.userInfo = { id: profile.id, nickname: profile.nickname, avatar: profile.avatar }
        return true
      } catch {
        return false
      }
    },

    /** 页面登录/注册成功后把接口结果交进来，统一把token 与用户信息保存 */
    setLoginResult(result: AuthLoginResp) {
      useArchiveStore().reset()
      useMeasurementsStore().reset()
      this.token = result.accessToken
      this.userInfo = {
        id: result.userId,
        nickname: result.nickname,
        avatar: result.avatar,
      }
      // 拉取所有的字典
      void useProfileDictionaryStore()
        .init()
        .catch(() => undefined)
    },
  },
  persist: true,
})
