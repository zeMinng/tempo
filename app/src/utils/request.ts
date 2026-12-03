import { config } from '@/config'
import type { CommonResult } from '@/types/api'

const TOKEN_KEY = 'tempo_token'
const USER_KEY = 'tempo_user'

/**
 * 读取本地缓存 token。
 */
export function getToken(): string {
  return uni.getStorageSync(TOKEN_KEY) || ''
}

/**
 * 保存 token 到本地缓存。
 */
export function setToken(token: string) {
  uni.setStorageSync(TOKEN_KEY, token)
}

/**
 * 清除本地 token。
 */
export function clearToken() {
  uni.removeStorageSync(TOKEN_KEY)
}

interface RequestOptions {
  url: string
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  data?: AnyObject
  /** 是否自动 toast 错误提示，默认 true；登录页等需要自定义提示的场景传 false */
  showError?: boolean
}

/**
 * 请求异常：携带后端错误码（网络层错误码为 -1）。
 */
export class RequestError extends Error {
  code: number

  constructor(code: number, message: string) {
    super(message)
    this.name = 'RequestError'
    this.code = code
  }
}

/** 防止 401 时多次跳转登录页 */
let isRedirectingToLogin = false
let unauthorizedHandler: (() => void) | undefined

/** Register app-state cleanup for expired or invalid tokens. */
export function setUnauthorizedHandler(handler: () => void) {
  unauthorizedHandler = handler
}

/**
 * 统一请求封装：注入 token、解包 CommonResult、统一错误提示与 401 处理。
 */
export function request<T>(options: RequestOptions): Promise<T> {
  const { url, method = 'GET', data, showError = true } = options
  return new Promise<T>((resolve, reject) => {
    const token = getToken()
    uni.request({
      data,
      fail: () => {
        if (showError) {
          showErrorToast('网络连接失败，请检查网络后重试')
        }
        reject(new RequestError(-1, '网络连接失败'))
      },
      header: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      method,
      success: (res) => {
        const statusCode = res.statusCode ?? 0

        // 未登录 / token 失效：清空登录态并跳转登录页
        if (statusCode === 401) {
          handleUnauthorized()
          reject(new RequestError(401, '登录已过期，请重新登录'))
          return
        }

        // 其余 HTTP 错误
        if (statusCode < 200 || statusCode >= 300) {
          const body = res.data as Partial<CommonResult<unknown>> | undefined
          const message = body?.msg || `请求失败（${statusCode}）`
          if (showError) {
            showErrorToast(message)
          }
          reject(new RequestError(body?.code ?? statusCode, message))
          return
        }

        const body = res.data as CommonResult<T>
        // 非标准响应兜底：直接返回原始数据
        if (!body || typeof body.code !== 'number') {
          resolve(res.data as T)
          return
        }
        if (body.code === 200) {
          resolve(body.data)
          return
        }
        // 业务错误码
        const message = body.msg || '操作失败'
        if (showError) {
          showErrorToast(message)
        }
        reject(new RequestError(body.code, message))
      },
      timeout: config.timeout,
      url: `${config.baseURL}${url}`,
    })
  })
}

function handleUnauthorized() {
  clearToken()
  uni.removeStorageSync(USER_KEY)
  unauthorizedHandler?.()
  if (isRedirectingToLogin) {
    return
  }
  isRedirectingToLogin = true
  uni.showToast({ icon: 'none', title: '登录已过期，请重新登录' })
  setTimeout(() => {
    isRedirectingToLogin = false
    uni.reLaunch({ url: '/pages/login/index' })
  }, 800)
}

function showErrorToast(message: string) {
  uni.showToast({ duration: 2500, icon: 'none', title: message })
}

/**
 * 便捷请求方法。
 */
export const http = {
  delete: <T>(url: string, options?: Partial<RequestOptions>) =>
    request<T>({ ...options, url, method: 'DELETE' }),
  get: <T>(url: string, options?: Partial<RequestOptions>) =>
    request<T>({ ...options, url, method: 'GET' }),
  post: <T>(url: string, data?: AnyObject, options?: Partial<RequestOptions>) =>
    request<T>({ ...options, url, data, method: 'POST' }),
  put: <T>(url: string, data?: AnyObject, options?: Partial<RequestOptions>) =>
    request<T>({ ...options, url, data, method: 'PUT' }),
}
