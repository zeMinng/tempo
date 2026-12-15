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
 * 个人档案字典 store（useProfileDictionaryStore）：类别 / 位置 / 模板三组选项。
 *
 * - 管什么：类别树 categories、位置 places、模板 templates，页面直接取 state，不再各自请求
 * - 类型：服务端态 + 本地缓存 store，登录后拉一次全局复用
 * - 数据来源：GET /app/dict/profile/{categories|places|templates}，三组用 allSettled 并行，
 *   单组失败只保留该组旧缓存
 * - 持久化：persist: true，冷启动直接恢复；只有登出（reset）才清空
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
