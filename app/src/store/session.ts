
import { useProfileDictionaryStore } from './modules/dict/profile'
import { useArchiveStore } from './modules/user/archive'
import { useMeasurementsStore } from './modules/user/measurements'

/**
 * 清理所有用户级缓存。
 * 登出、切换账号时调用。
 */
export function resetUserSession() {
  useProfileDictionaryStore().$reset()
  useArchiveStore().$reset()
  useMeasurementsStore().$reset()
}

/**
 * 初始化用户级数据。
 * 登录成功后调用。
 */
export function initializeUserSession() {
  useProfileDictionaryStore().init()
}
