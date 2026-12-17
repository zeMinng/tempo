import { defineStore } from 'pinia'

import {
  getProfileCategories,
  getProfilePlaces,
  getProfileTemplates,
  type ProfileCategoryOption,
  type ProfileDictionaryOption,
  type ProfileTemplateOption,
} from '@/api/dict'

interface DictCache {
  categories: ProfileCategoryOption[]
  places: ProfileDictionaryOption[]
  templates: ProfileTemplateOption[]
}

/**
 * 档案字典 store：类别树、位置、模板三组选项，登录后拉一次全局复用。
 * 数据来自 GET /app/dict/profile/*，单组失败保留旧缓存；persist 缓存，登出清空。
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
      Promise.allSettled([
        getProfileCategories(),
        getProfilePlaces(),
        getProfileTemplates(),
      ]).then(([categories, places, templates]) => {
        if (categories.status === 'fulfilled') this.categories = categories.value
        if (places.status === 'fulfilled') this.places = places.value
        if (templates.status === 'fulfilled') this.templates = templates.value
      })
    },

    /** 登出时清空，下次登录重新拉 */
    reset() {
      this.categories = []
      this.places = []
      this.templates = []
    },
  },
  persist: true,
})
