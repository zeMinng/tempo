import type { AuthLoginResp, AuthProfileResp } from '@/types/api'
import { http } from '@/utils/request'

/**
 * 微信小程序登录：code 换 token。
 * 不自动 toast：登录页自行处理失败提示。
 */
export function wechatLogin(code: string) {
  return http.post<AuthLoginResp>('/auth/wechat-login', { code }, { showError: false })
}

export function sendAuthCode(type: 'EMAIL' | 'PHONE', target: string) {
  return http.post<boolean>('/auth/code/send', { type, target }, { showError: false })
}

export function passwordLogin(params: AnyObject) {
  return http.post<AuthLoginResp>('/auth/password-login', params, { showError: false })
}

export function registerAccount(params: AnyObject) {
  return http.post<AuthLoginResp>('/auth/register', params, { showError: false })
}

export function resetPassword(params: AnyObject) {
  return http.post<boolean>('/auth/password/reset', params, { showError: false })
}

export function setPassword(params: AnyObject) {
  return http.post<boolean>('/auth/password/set', params, { showError: false })
}

export function bindIdentity(params: AnyObject) {
  return http.post<boolean>('/auth/identity/bind', params, { showError: false })
}

export function bindWechat(code: string) {
  return http.post<boolean>('/auth/identity/wechat-bind', { code }, { showError: false })
}

export function unbindIdentity(params: AnyObject) {
  return http.post<boolean>('/auth/identity/unbind', params, { showError: false })
}

export interface AppIdentity {
  type: 'EMAIL' | 'PHONE' | 'WECHAT'
  maskedValue: string
  bound: boolean
}

export function getIdentities() {
  return http.get<AppIdentity[]>('/auth/identities')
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
