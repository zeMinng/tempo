export type IdentityType = 'EMAIL' | 'PHONE'

/**
 * 根据输入内容自动判断身份类型：含 @ 视为邮箱，否则视为手机号。
 * 格式合法性由后端校验兜底。
 */
export function resolveIdentityType(target: string): IdentityType {
  return target.includes('@') ? 'EMAIL' : 'PHONE'
}
