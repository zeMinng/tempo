/**
 * Pinia 实例：全局只创建一次，在 main.ts 里挂到 app 上。
 *
 * - 持久化：统一用 pinia-plugin-persistedstate，底层存储换成 uni 的同步缓存，
 *   所以模块里写 persist: true 即可，不用各自碰 uni.getStorageSync
 * - 需要局部持久化的 store 用 persist: { key, paths, afterRestore } 精确控制
 */
import { createPinia, setActivePinia } from 'pinia'
import { createPersistedState } from 'pinia-plugin-persistedstate'

const store = createPinia()
store.use(
  createPersistedState({
    storage: {
      getItem: uni.getStorageSync,
      setItem: uni.setStorageSync,
    },
  }),
)

setActivePinia(store)

export default store
