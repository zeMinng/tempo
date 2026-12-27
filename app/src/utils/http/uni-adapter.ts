import axios, {
  type AxiosAdapter,
  AxiosError,
  AxiosHeaders,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios'

function sendUniRequest(config: InternalAxiosRequestConfig, url: string): Promise<AxiosResponse> {
  return new Promise((resolve, reject) => {
    uni.request({
      url,
      method: (config.method?.toUpperCase() ?? 'GET') as UniNamespace.RequestOptions['method'],
      data: config.data,
      header: config.headers.toJSON(),
      timeout: config.timeout,
      dataType: 'text',
      responseType: config.responseType === 'arraybuffer' ? 'arraybuffer' : 'text',
      withCredentials: config.withCredentials,
      success: (result) => {
        resolve({
          data: result.data,
          status: result.statusCode,
          statusText: String(result.statusCode),
          headers: AxiosHeaders.from(result.header as Record<string, string>),
          config,
        })
      },
      fail: (error) => {
        const message = error?.errMsg || 'Network Error'
        const code = message.toLowerCase().includes('timeout')
          ? AxiosError.ECONNABORTED
          : AxiosError.ERR_NETWORK
        reject(new AxiosError(message, code, config))
      },
    })
  })
}

function getRequestUrl(config: InternalAxiosRequestConfig): string {
  try {
    return axios.getUri(config)
  } catch (error) {
    throw AxiosError.from(error, AxiosError.ERR_BAD_OPTION_VALUE, config)
  }
}

/** 将 uni.request 的结果转换成 Axios 响应。 */
export const uniAdapter: AxiosAdapter = async (config) => {
  const url = getRequestUrl(config)
  const response = await sendUniRequest(config, url)
  if (!config.validateStatus || config.validateStatus(response.status)) {
    return response
  }

  throw new AxiosError(
    `Request failed with status code ${response.status}`,
    response.status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST,
    config,
    undefined,
    response,
  )
}
