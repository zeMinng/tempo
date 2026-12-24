import { config } from '@/config'
import { useUserStore } from '@/store/modules/user'
import type { CommonResult } from '@/types/api'

/**
 * 请求体类型。
 * 用 object 兜住 interface / class 实例：interface 没有隐式索引签名，
 * 不能赋给 Record<string, unknown>（数组已包含在 object 内）。
 */
export type RequestData = object | string | ArrayBuffer

export interface RequestOptions {
  /** 查询参数，object 以兼容 interface 类型的查询对象 */
  params?: object
  showError?: boolean
  timeout?: number
  headers?: Record<string, string>
  withToken?: boolean
}

export interface RequestConfig extends RequestOptions {
  url: string
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  data?: RequestData
}

export class RequestError extends Error {
  readonly code: number

  constructor(code: number, message: string) {
    super(message)
    this.name = 'RequestError'
    this.code = code
    Object.setPrototypeOf(this, RequestError.prototype)
  }
}

/** 是否正在处理登录过期 */
let isRedirectingToLogin = false

/** 未授权处理回调 */
let unauthorizedHandler: (() => void) | undefined

/**
 * 设置未授权处理回调。
 * 可用于清理用户状态、缓存等。
 */
export function setUnauthorizedHandler(handler: () => void) {
  unauthorizedHandler = handler
}

/**
 * 重置未授权状态。
 * 应在用户成功登录并保存 Token 后调用。
 */
export function resetUnauthorizedState() {
  isRedirectingToLogin = false
}

/** 发送请求 */
function sendRequest<T>({
  url,
  method = 'GET',
  params,
  data,
  showError = true,
  timeout,
  headers,
  withToken = true,
}: RequestConfig): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    try {
      const { token } = useUserStore()
      const header = buildHeaders(token, withToken, headers)
      const requestUrl = joinUrl(config.baseURL, appendParams(url, params))

      uni.request({
        url: requestUrl,
        method,
        data,
        header,
        timeout: timeout ?? config.timeout,

        fail: (err) => {
          const message = getNetworkErrorMessage(err?.errMsg)
          const error = new RequestError(-1, message)

          if (showError) {
            showErrorToast(message)
          }

          reject(error)
        },

        success: (res) => {
          const statusCode = res.statusCode ?? 0

          // HTTP 401：统一处理登录过期，不受 showError 控制
          if (statusCode === 401) {
            handleUnauthorized()
            reject(new RequestError(401, '登录已过期，请重新登录'))
            return
          }

          // HTTP 状态码异常
          if (statusCode < 200 || statusCode >= 300) {
            const body = res.data as Partial<CommonResult<unknown>> | undefined
            const message = body?.msg || `请求失败（${statusCode}）`
            const code = typeof body?.code === 'number' ? body.code : statusCode

            if (showError) {
              showErrorToast(message)
            }

            reject(new RequestError(code, message))
            return
          }

          // 解析业务响应
          const body = res.data as CommonResult<T> | undefined

          // 兼容非统一响应结构，例如文件、纯文本、204 等
          if (!body || typeof body.code !== 'number') {
            resolve(res.data as T)
            return
          }

          // 业务请求成功
          if (body.code === 200) {
            resolve(body.data)
            return
          }

          // 业务请求失败
          const message = body.msg || '操作失败'

          if (showError) {
            showErrorToast(message)
          }

          reject(new RequestError(body.code, message))
        },
      })
    } catch (error) {
      const requestError =
        error instanceof RequestError
          ? error
          : new RequestError(-1, error instanceof Error ? error.message : '请求初始化失败')

      if (showError) {
        showErrorToast(requestError.message)
      }

      reject(requestError)
    }
  })
}

/**
 * 构建请求头。
 *
 * withToken = false 时不自动注入 Token。
 * 如果 headers 显式传入 Authorization，仍然会保留。
 */
function buildHeaders(
  token: string | undefined,
  withToken: boolean,
  customHeaders?: Record<string, string>,
): Record<string, string> {
  const header: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(withToken && token ? { Authorization: `Bearer ${token}` } : {}),
  }

  if (!customHeaders) {
    return header
  }

  for (const [key, value] of Object.entries(customHeaders)) {
    const lowerKey = key.toLowerCase()

    // 忽略请求头名称的大小写差异，避免重复
    for (const existingKey of Object.keys(header)) {
      if (existingKey.toLowerCase() === lowerKey) {
        delete header[existingKey]
      }
    }

    header[key] = value
  }

  return header
}

/** 拼接请求地址 */
function joinUrl(baseURL: string, pathWithQuery: string): string {
  // 绝对地址不拼接 baseURL
  if (/^https?:\/\//i.test(pathWithQuery)) {
    return pathWithQuery
  }

  const base = baseURL.replace(/\/+$/, '')
  const path = pathWithQuery.replace(/^\/+/, '')

  if (!base) {
    return pathWithQuery
  }

  return path ? `${base}/${path}` : base
}

/** 统一处理 HTTP 401 */
function handleUnauthorized() {
  // 防止多个请求同时返回 401，重复执行处理逻辑
  if (isRedirectingToLogin) {
    return
  }

  isRedirectingToLogin = true

  // 执行未授权回调，例如清理用户状态
  try {
    unauthorizedHandler?.()
  } catch (error) {
    console.error('[Request] 未授权处理回调执行失败：', error)
  }

  // 登录过期提示始终显示，不受 showError 控制
  showErrorToast('登录已过期，请重新登录')

  // 延迟跳转，确保提示能够显示
  setTimeout(() => {
    uni.reLaunch({
      url: '/pages/login/index',
      fail: (error) => {
        isRedirectingToLogin = false
        console.error('[Request] 登录页面跳转失败：', error?.errMsg)
      },
    })
  }, 800)
}

/** 获取网络错误提示 */
function getNetworkErrorMessage(errMsg?: string): string {
  const lower = errMsg?.toLowerCase()

  if (lower?.includes('timeout')) {
    return '请求超时，请稍后重试'
  }

  if (lower?.includes('abort')) {
    return '请求已取消'
  }

  return '网络连接失败，请检查网络后重试'
}

/** 显示错误提示 */
function showErrorToast(message: string) {
  uni.showToast({
    icon: 'none',
    title: message,
    duration: 2500,
  })
}

/** 序列化请求参数 */
function serializeParam(value: unknown): string {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      throw new Error('无效的日期参数')
    }

    return value.toISOString()
  }

  if (typeof value === 'object' && value !== null) {
    const result = JSON.stringify(value)

    if (result === undefined) {
      throw new Error('请求参数序列化失败')
    }

    return result
  }

  return String(value)
}

/**
 * 拼接 URL 查询参数。
 *
 * 支持：
 * - 基本类型
 * - 数组
 * - Date
 * - 对象
 * - 过滤 null / undefined
 * - 保留 URL Hash
 */
function appendParams(url: string, params?: object): string {
  if (!params) {
    return url
  }

  const query = Object.entries(params)
    .flatMap(([key, value]) => {
      if (value == null) {
        return []
      }

      const values = Array.isArray(value) ? value : [value]

      return values
        .filter((item) => item != null)
        .map((item) => `${encodeURIComponent(key)}=${encodeURIComponent(serializeParam(item))}`)
    })
    .join('&')

  if (!query) {
    return url
  }

  // 保留 Hash，避免查询参数拼接到 Hash 后面
  const hashIndex = url.indexOf('#')
  const path = hashIndex === -1 ? url : url.slice(0, hashIndex)
  const hash = hashIndex === -1 ? '' : url.slice(hashIndex)
  const separator = path.includes('?') ? '&' : '?'

  return `${path}${separator}${query}${hash}`
}

/** 请求方法 */
export const request = Object.assign(sendRequest, {
  get: <T>(url: string, options?: RequestOptions) => {
    return sendRequest<T>({ ...options, url, method: 'GET' })
  },
  post: <T>(url: string, data?: RequestData, options?: RequestOptions) => {
    return sendRequest<T>({ ...options, url, data, method: 'POST' })
  },
  put: <T>(url: string, data?: RequestData, options?: RequestOptions) => {
    return sendRequest<T>({ ...options, url, data, method: 'PUT' })
  },
  delete: <T>(url: string, options?: RequestOptions) => {
    return sendRequest<T>({ ...options, url, method: 'DELETE' })
  },
})
