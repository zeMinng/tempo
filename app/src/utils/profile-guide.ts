/** 后端首登写入的占位昵称：微信登录是「微信用户」，注册是「Tempo用户」 */
const DEFAULT_NICKNAMES = new Set(['微信用户', 'Tempo用户'])

/** 空值或占位值都算「没起过名字」，用于弹层里不回填占位昵称 */
export function isDefaultNickname(nickname: string): boolean {
  const trimmed = nickname.trim()
  return trimmed === '' || DEFAULT_NICKNAMES.has(trimmed)
}
