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
    /** 登录后调一次：三份并发拉齐，直接写 state */
    async init() {
      const [categories, places, templates] = await Promise.all([
        getProfileCategories(),
        getProfilePlaces(),
        getProfileTemplates(),
      ])
      this.categories = categories
      this.places = places
      this.templates = templates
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
