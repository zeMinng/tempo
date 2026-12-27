import axios, {
  type AxiosAdapter,
  AxiosError,
  type AxiosRequestConfig,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios'

import { config as appConfig } from '@/config'
import { useUserStore } from '@/store/modules/user'
import type { CommonResult } from '@/types/api'
import { uniAdapter } from '@/utils/http/uni-adapter'

export type RequestData = object | string | ArrayBuffer

export interface RequestOptions {
  params?: object
  timeout?: number
  headers?: Record<string, string>
  showError?: boolean
  withToken?: boolean
}

export interface RequestConfig extends RequestOptions {
  url: string
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  data?: RequestData
}

/** 请求失败时抛出的错误，code 保存业务或 HTTP 状态码。 */
export class RequestError extends Error {
  readonly code: number

  /** 创建包含错误码和提示信息的请求错误。 */
  constructor(code: number, message: string) {
    super(message)
    this.name = 'RequestError'
    this.code = code
    Object.setPrototypeOf(this, RequestError.prototype)
  }
}

type RequestPolicy = Pick<RequestOptions, 'showError' | 'withToken'>
type PolicyConfig = InternalAxiosRequestConfig & RequestPolicy

let showingLoginPrompt = false
let loginPromptDismissed = false

/** 下次进入小程序或登录成功后，允许再次提示登录。 */
export function resetLoginPromptDismissal() {
  loginPromptDismissed = false
}

/** 登录成功后重置登录提示状态。 */
export function resetUnauthorizedState() {
  resetLoginPromptDismissal()
}

/** 数组使用重复参数名，对象使用 JSON，跳过空值。 */
function serializeParams(params: object): string {
  return Object.entries(params)
    .flatMap(([key, value]) => {
      const values = Array.isArray(value) ? value : [value]
      return values
        .filter((item) => item != null)
        .map((item) => {
          const encoded = serializeValue(item)
          return `${encodeURIComponent(key)}=${encodeURIComponent(encoded)}`
        })
    })
    .join('&')
}

/** 将单个查询参数转换为字符串。 */
function serializeValue(value: unknown): string {
  if (value instanceof Date) {
    return value.toISOString()
  }
  if (typeof value === 'object' && value !== null) {
    return JSON.stringify(value)
  }
  return String(value)
}

// 保存进行中的请求，相同请求共享结果。
const requestMap = new Map<string, Promise<AxiosResponse>>()

/** 根据方法、地址、请求体和传输选项生成请求标识。 */
function getRequestKey(config: InternalAxiosRequestConfig): string {
  const headers = Object.entries(config.headers.toJSON())
    .map(([name, value]) => [name.toLowerCase(), value])
    // oxlint-disable-next-line unicorn/no-array-sort
    .sort(([first], [second]) => String(first).localeCompare(String(second)))
  try {
    return JSON.stringify([
      config.method,
      axios.getUri(config),
      config.data instanceof ArrayBuffer
        ? ['arraybuffer', [...new Uint8Array(config.data)]]
        : [typeof config.data, config.data],
      config.timeout,
      config.responseType,
      config.withCredentials,
      headers,
    ])
  } catch (error) {
    throw AxiosError.from(error, AxiosError.ERR_BAD_OPTION_VALUE, config)
  }
}

/** 复用进行中的相同请求，结束后从 Map 移除。 */
const requestAdapter: AxiosAdapter = async (config) => {
  // 带独立取消信号的请求单独发送，避免影响其他调用方。
  if (config.signal) {
    return uniAdapter(config)
  }
  // 文件等对象无法可靠比较内容，独立发送。
  if (
    config.data != null &&
    typeof config.data === 'object' &&
    !(config.data instanceof ArrayBuffer)
  ) {
    return uniAdapter(config)
  }

  const key = getRequestKey(config)
  let pending = requestMap.get(key)
  if (!pending) {
    pending = uniAdapter(config).finally(() => requestMap.delete(key))
    requestMap.set(key, pending)
  }

  try {
    return { ...(await pending), config }
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const response = error.response ? { ...error.response, config } : undefined
      throw new AxiosError(error.message, error.code, config, error.request, response)
    }
    throw error
  }
}

/** 显示轻提示。 */
function showToast(message: string) {
  uni.showToast({ icon: 'none', title: message, duration: 2500 })
}

/** 认证失败时清理登录态，用户确认后进入登录页。 */
function handleUnauthorized() {
  if (showingLoginPrompt || loginPromptDismissed) {
    return
  }
  showingLoginPrompt = true
  try {
    useUserStore().clear()
  } catch (error) {
    console.error('[Request] 未授权处理失败', error)
  }
  uni.showModal({
    title: '登录提示',
    content: '请先登录后继续使用此功能',
    confirmText: '去登录',
    cancelText: '暂不登录',
    success: ({ confirm, cancel }) => {
      if (confirm) {
        uni.navigateTo({ url: '/pages/login/index' })
      } else if (cancel) {
        loginPromptDismissed = true
      }
    },
    complete: () => {
      showingLoginPrompt = false
    },
  })
}

/** 判断响应是否为后端统一业务结构。 */
function isResult(data: unknown): data is CommonResult<unknown> {
  return (
    typeof data === 'object' && data !== null && 'code' in data && typeof data.code === 'number'
  )
}

/** 根据请求配置决定是否显示错误提示。 */
function reportFailure(error: RequestError, config?: PolicyConfig): RequestError {
  if (config?.showError !== false) {
    showToast(error.message)
  }
  return error
}

/** 将传输错误转换为用户可读的提示。 */
function getTransportMessage(error: { code?: string; message: string }): string {
  if (error.code === 'ERR_BAD_OPTION_VALUE') {
    return error.message
  }
  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    return '请求超时，请稍后重试'
  }
  return '网络连接失败，请检查网络后重试'
}

/** 创建统一的 Axios 实例。 */
const http = axios.create({
  baseURL: appConfig.baseURL,
  timeout: appConfig.timeout,
  adapter: requestAdapter,
  headers: { 'Content-Type': 'application/json' },
  paramsSerializer: { serialize: serializeParams },
})

/** 请求拦截 */
http.interceptors.request.use((config: PolicyConfig) => {
  // #ifdef MP-WEIXIN
  uni.showNavigationBarLoading()
  // #endif
  if (config.withToken !== false && !config.headers.has('Authorization')) {
    const { token } = useUserStore()
    if (token) {
      config.headers.set('Authorization', `Bearer ${token}`)
    }
  }
  return config
})

/** 响应拦截 */
http.interceptors.response.use(
  (response) => {
    // #ifdef MP-WEIXIN
    uni.hideNavigationBarLoading()
    // #endif
    const body: unknown = response.data
    if (!isResult(body)) {
      return response
    }
    if (body.code === 200) {
      return { ...response, data: body.data }
    }
    if (body.code === 401) {
      handleUnauthorized()
      return Promise.reject(new RequestError(401, body.msg || '请先登录'))
    }
    return Promise.reject(
      reportFailure(new RequestError(body.code, body.msg || '操作失败'), response.config),
    )
  },
  (error: unknown) => {
    // #ifdef MP-WEIXIN
    uni.hideNavigationBarLoading()
    // #endif
    if (axios.isAxiosError(error)) {
      const { response } = error
      if (response?.status === 401) {
        handleUnauthorized()
        return Promise.reject(new RequestError(401, '登录已过期，请重新登录'))
      }
      const body: unknown = response?.data
      const failure = response
        ? new RequestError(
            isResult(body) ? body.code : response.status,
            isResult(body) && body.msg ? body.msg : `请求失败（${response.status}）`,
          )
        : new RequestError(-1, getTransportMessage(error))
      return Promise.reject(reportFailure(failure, error.config))
    }
    const failure = new RequestError(-1, error instanceof Error ? error.message : '请求初始化失败')
    return Promise.reject(reportFailure(failure))
  },
)

/** 发送请求并返回响应数据。 */
function sendRequest<T>(options: RequestConfig): Promise<T> {
  const config: AxiosRequestConfig & RequestOptions = options
  return http.request<T>(config).then((response) => response.data)
}

/** 业务请求入口及常用 HTTP 方法。 */
export const request = Object.assign(sendRequest, {
  /** 发送 GET 请求。 */
  get: <T>(url: string, options?: RequestOptions) => {
    return sendRequest<T>({ ...options, url, method: 'GET' })
  },
  /** 发送 POST 请求。 */
  post: <T>(url: string, data?: RequestData, options?: RequestOptions) => {
    return sendRequest<T>({ ...options, url, data, method: 'POST' })
  },
  /** 发送 PUT 请求。 */
  put: <T>(url: string, data?: RequestData, options?: RequestOptions) => {
    return sendRequest<T>({ ...options, url, data, method: 'PUT' })
  },
  /** 发送 DELETE 请求。 */
  delete: <T>(url: string, options?: RequestOptions) => {
    return sendRequest<T>({ ...options, url, method: 'DELETE' })
  },
})
