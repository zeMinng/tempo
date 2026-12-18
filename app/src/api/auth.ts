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

export function passwordLogin(type: 'EMAIL' | 'PHONE', target: string, password: string) {
  return http.post<AuthLoginResp>(
    '/auth/password-login',
    { type, target, password },
    { showError: false },
  )
}

export function registerAccount(
  type: 'EMAIL' | 'PHONE',
  target: string,
  code: string,
  password: string,
) {
  return http.post<AuthLoginResp>(
    '/auth/register',
    { type, target, code, password },
    { showError: false },
  )
}

export function resetPassword(
  type: 'EMAIL' | 'PHONE',
  target: string,
  code: string,
  password: string,
) {
  return http.post<boolean>(
    '/auth/password/reset',
    { type, target, code, password },
    { showError: false },
  )
}

export function setPassword(
  type: 'EMAIL' | 'PHONE',
  target: string,
  code: string,
  password: string,
) {
  return http.post<boolean>(
    '/auth/password/set',
    { type, target, code, password },
    { showError: false },
  )
}

export function bindIdentity(type: 'EMAIL' | 'PHONE', target: string, code: string) {
  return http.post<boolean>('/auth/identity/bind', { type, target, code }, { showError: false })
}

export function bindWechat(code: string) {
  return http.post<boolean>('/auth/identity/wechat-bind', { code }, { showError: false })
}

export function unbindIdentity(type: 'EMAIL' | 'PHONE' | 'WECHAT', target: string, code: string) {
  return http.post<boolean>('/auth/identity/unbind', { type, target, code }, { showError: false })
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
