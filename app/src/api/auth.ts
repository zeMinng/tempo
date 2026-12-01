import type { AuthLoginResp, AuthProfileResp } from '@/types/api'
import { http } from '@/utils/request'

/**
 * 微信小程序登录：code 换 token。
 * 不自动 toast：登录页自行处理失败提示。
 */
export function wechatLogin(code: string) {
  return http.post<AuthLoginResp>('/auth/wechat-login', { code }, { showError: false })
}

/**
 * 获取当前登录用户信息（启动时校验 token 与恢复登录态）。
 */
export function getProfile() {
  return http.get<AuthProfileResp>('/auth/profile')
}

/**
 * 登出。
 */
export function logout() {
  return http.delete<boolean>('/auth/logout')
}
