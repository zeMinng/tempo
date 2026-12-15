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

/** 档案只存在服务端；此 store 不持久化，避免跨账号复用本地快照。 */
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
