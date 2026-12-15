import { defineStore } from 'pinia'
import { ref } from 'vue'

import {
  createProfileArchive,
  deleteProfileArchive,
  getProfileArchive,
  getProfileArchives,
  type ProfileArchive,
  type ProfileArchivePayload,
  updateProfileArchive,
} from '@/api/profile'

/**
 * 个人档案 store（useProfileStore）：档案列表与增删改查结果。
 *
 * - 管什么：当前账号的档案列表 archives，以及单条档案的读取、保存、删除
 * - 类型：服务端态 store，纯接口驱动，没有本地种子
 * - 数据来源：GET/POST/PUT/DELETE /app/profile/archives
 * - 持久化：不持久化；登录、登出时由 useUserStore 调 reset()，
 *   避免跨账号复用本地快照
 */
export const useProfileStore = defineStore('profile', () => {
  const archives = ref<ProfileArchive[]>([])

  async function loadArchives(keyword?: string) {
    archives.value = await getProfileArchives(keyword)
    return archives.value
  }

  async function getArchive(id: string | number) {
    const archive = await getProfileArchive(id)
    const index = archives.value.findIndex((item) => String(item.id) === String(archive.id))
    if (index === -1) archives.value.push(archive)
    else archives.value[index] = archive
    return archive
  }

  async function saveArchive(payload: ProfileArchivePayload, id?: string | number) {
    const archive = id === undefined
      ? await createProfileArchive(payload)
      : await updateProfileArchive(id, payload)
    const index = archives.value.findIndex((item) => String(item.id) === String(archive.id))
    if (index === -1) archives.value.unshift(archive)
    else archives.value[index] = archive
    return archive
  }

  async function removeArchive(id: string | number) {
    await deleteProfileArchive(id)
    archives.value = archives.value.filter((item) => String(item.id) !== String(id))
  }

  function reset() {
    archives.value = []
  }

  return { archives, getArchive, loadArchives, removeArchive, reset, saveArchive }
})
