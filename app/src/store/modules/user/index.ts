import { defineStore } from 'pinia'

import { getProfile } from '@/api/auth'
import type { AuthLoginResp, UserInfo } from '@/types/api'

import { useProfileDictionaryStore } from '../dict/profile'
import { useProfileStore } from '../profile'
import { useMeasurementsStore } from './measurements'

interface UserState {
  token: string
  userInfo: UserInfo | null
}

/**
 * 登录态 store（useUserStore）：token 与当前用户信息。
 *
 * - 管什么：token、userInfo，以及登录后的连带动作（拉字典、清其他账号数据）；
 *   请求层（utils/request.ts）直接从这里取 token
 * - 类型：全局单例态 store，App 生命周期内一直存在；登录/注册接口由页面调，store 只收结果
 * - 数据来源：setLoginResult 收接口结果，refreshProfile 用本地 token 换最新资料
 * - 持久化：persist: true（整份 state）；clear / setLoginResult 会连带 reset
 *   字典、档案、身材数据，防止换账号后串数据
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
      useProfileStore().reset()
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
      useProfileStore().reset()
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
