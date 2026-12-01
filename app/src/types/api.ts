/**
 * 与后端 CommonResult 对齐的统一响应结构。
 */
export interface CommonResult<T> {
  /** 错误码：0 成功，非 0 失败 */
  code: number
  /** 业务数据 */
  data: T
  /** 错误提示 */
  msg: string
}

/**
 * 登录响应。
 */
export interface AuthLoginResp {
  userId: number
  accessToken: string
  expiresTime: string
  nickname: string
  avatar: string
}

/**
 * 当前登录用户信息。
 */
export interface AuthProfileResp {
  id: number
  nickname: string
  avatar: string
}

/**
 * 本地缓存的用户信息。
 */
export interface UserInfo {
  id: number
  nickname: string
  avatar: string
}
