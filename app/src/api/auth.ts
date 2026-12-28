import type { AuthLoginResp, AuthProfileResp } from '@/types/api'
import { request } from '@/utils/http'

/**
 * 微信小程序登录：code 换 token。
 * 不自动 toast：登录页自行处理失败提示。
 */
export const wechatLogin = (code: string) => {
  return request.post<AuthLoginResp>('/auth/wechat-login', { code }, { showError: false })
}

export const sendAuthCode = (type: 'EMAIL' | 'PHONE', target: string) => {
  return request.post<boolean>('/auth/code/send', { type, target }, { showError: false })
}

export const passwordLogin = (data: AnyObject) => {
  return request.post<AuthLoginResp>('/auth/password-login', data, { showError: false })
}

export const registerAccount = (data: AnyObject) => {
  return request.post<AuthLoginResp>('/auth/register', data, { showError: false })
}

export const resetPassword = (data: AnyObject) => {
  return request.post<boolean>('/auth/password/reset', data, { showError: false })
}

export const setPassword = (data: AnyObject) => {
  return request.post<boolean>('/auth/password/set', data, { showError: false })
}

export const bindIdentity = (data: AnyObject) => {
  return request.post<boolean>('/auth/identity/bind', data, { showError: false })
}

export const bindWechat = (code: string) => {
  return request.post<boolean>('/auth/identity/wechat-bind', { code }, { showError: false })
}

export const unbindIdentity = (data: AnyObject) => {
  return request.post<boolean>('/auth/identity/unbind', data, { showError: false })
}

export interface AppIdentity {
  type: 'EMAIL' | 'PHONE' | 'WECHAT'
  maskedValue: string
  bound: boolean
}

export const getIdentities = () => {
  return request.get<AppIdentity[]>('/auth/identities')
}

/**
 * 获取当前登录用户信息（启动时校验 token 与恢复登录态）。
 */
export const getProfile = () => {
  return request.get<AuthProfileResp>('/auth/profile')
}

/**
 * 修改昵称/头像；只传要改的字段，返回最新资料。
 */
export const updateProfile = (data: { nickname?: string; avatar?: string }) => {
  return request.put<AuthProfileResp>('/auth/profile', data)
}

/**
 * 登出。
 */
export const logout = () => {
  return request.delete<boolean>('/auth/logout')
}
