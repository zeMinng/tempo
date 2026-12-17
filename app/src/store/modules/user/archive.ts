import { defineStore } from 'pinia'

import type { ProfileArchive } from '@/api/profile'

interface ArchiveState {
  archives: ProfileArchive[]
}

/**
 * 个人档案 store：当前账号已拉到的档案，只存内存。
 * 页面调 /app/profile/archives 增删改后交给 upsert / remove；分页、搜索由页面自己管，
 * 登出或换账号时 reset()。
 */
export const useArchiveStore = defineStore('archive', {
  state: (): ArchiveState => ({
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
