import { defineStore } from 'pinia'

import {
  getProfileCategories,
  getProfilePlaces,
  getProfileTemplates,
  type ProfileCategoryOption,
  type ProfileDictionaryOption,
  type ProfileTemplateOption,
} from '@/api/profile-dict'

interface DictCache {
  categories: ProfileCategoryOption[]
  places: ProfileDictionaryOption[]
  templates: ProfileTemplateOption[]
}

/**
 * 个人档案字典：类别 / 位置 / 模板。
 * 登录后调 init 拉齐写进 state，页面直接取 state，不再请求。
 */
export const useProfileDictionaryStore = defineStore('profile-dict', {
  state: (): DictCache => ({
    categories: [],
    places: [],
    templates: [],
  }),

  actions: {
    /** 登录后调一次；单组失败只保留该组旧缓存，不影响其余分组 */
    async init() {
      const [categories, places, templates] = await Promise.allSettled([
        getProfileCategories(),
        getProfilePlaces(),
        getProfileTemplates(),
      ])
      if (categories.status === 'fulfilled') this.categories = categories.value
      if (places.status === 'fulfilled') this.places = places.value
      if (templates.status === 'fulfilled') this.templates = templates.value
    },

    /** 登出时清空，下次登录重新拉 */
    reset() {
      this.categories = []
      this.places = []
      this.templates = []
    },
  },

  /** 落本地，冷启动直接恢复 */
  persist: true,
})
