import { config } from '@/config'
import { useUserStore } from '@/store/modules/user'

interface UploadResult {
  code?: number
  msg?: string
  url?: string
}

function parseBody(raw: unknown): UploadResult | undefined {
  try {
    return JSON.parse(String(raw)) as UploadResult
  } catch {
    return undefined
  }
}

/**
 * 上传一张图片，返回服务端可直接访问的地址。
 * 走 C 端专用上传接口 /app/upload，字段名固定 file；失败时给出可读原因。
 */
export function uploadImage(filePath: string): Promise<string> {
  const { token } = useUserStore()
  const header: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {}

  return new Promise((resolve, reject) => {
    uni.uploadFile({
      url: `${config.baseURL.replace(/\/+$/, '')}/app/upload`,
      filePath,
      name: 'file',
      header,
      success: (result) => {
        const body = parseBody(result.data)
        if (body?.code === 200 && body.url) {
          resolve(body.url)
          return
        }
        reject(new Error(body?.msg || '图片上传失败，请重试'))
      },
      fail: () => {
        reject(new Error('网络连接失败，请检查网络后重试'))
      },
    })
  })
}
