import { defineStore } from 'pinia'

import type { ProfileArchive } from '@/api/profile'

interface ProfileState {
  archives: ProfileArchive[]
}

/**
 * 个人档案 store（useProfileStore）：当前账号已拉到的档案，纯内存一份。
 *
 * - 管什么：档案 archives 缓存，以及单条的增、改、删；分页、搜索、tab 这些查询状态由页面自己持有
 * - 类型：服务端态 store，跟着登录态走，不参与首页看板；store 不碰接口
 * - 数据来源：页面调 /app/profile/archives 与 add / update / delete 之后把结果交给
 *   upsert / remove
 * - 持久化：不持久化；登录、登出时由 useUserStore 调 reset()，避免跨账号复用
 */
export const useProfileStore = defineStore('profile', {
  state: (): ProfileState => ({
    archives: [],
  }),

  actions: {
    /** 单条写入：新增插最前，编辑就原地换掉 */
    upsert(archive: ProfileArchive) {
      const index = this.archives.findIndex((item) => String(item.id) === String(archive.id))
      if (index === -1) {
        this.archives = [archive, ...this.archives]
        return
      }
      this.archives.splice(index, 1, archive)
    },

    /** 单条删除 */
    remove(id: string | number) {
      this.archives = this.archives.filter((item) => String(item.id) !== String(id))
    },

    /** 按 id 从缓存里取，取不到返回 undefined，不算错 */
    find(id: string | number) {
      return this.archives.find((item) => String(item.id) === String(id))
    },

    reset() {
      this.archives = []
    },
  },
})
