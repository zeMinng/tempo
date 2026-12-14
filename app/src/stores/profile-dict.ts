import { defineStore } from 'pinia'
import { ref } from 'vue'

import {
  getProfileCategories,
  getProfilePlaces,
  getProfileTemplates,
  type ProfileCategoryOption,
  type ProfileDictionaryOption,
  type ProfileTemplateOption,
} from '@/api/profile-dict'

const CACHE_TTL = 60_000
const CATEGORY_CACHE_KEY = 'tempo:profile-categories:v1'
const PLACE_CACHE_KEY = 'tempo:profile-places:v1'
const TEMPLATE_CACHE_KEY = 'tempo:profile-templates:v1'

function readArrayCache<T>(key: string): T[] {
  try {
    const raw = uni.getStorageSync(key) as T[] | string | ''
    const value = typeof raw === 'string' ? (JSON.parse(raw) as T[]) : raw
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

export const useProfileDictionaryStore = defineStore('profile-dictionary', () => {
  const categories = ref<ProfileCategoryOption[]>(readArrayCache(CATEGORY_CACHE_KEY))
  const places = ref<ProfileDictionaryOption[]>(readArrayCache(PLACE_CACHE_KEY))
  const templates = ref<ProfileTemplateOption[]>(readArrayCache(TEMPLATE_CACHE_KEY))
  const categoryLoading = ref(false)
  const placeLoading = ref(false)
  const templateLoading = ref(false)
  let categoriesLoadedAt = 0
  let placesLoadedAt = 0
  let templatesLoadedAt = 0
  let categoriesPending: Promise<ProfileCategoryOption[]> | null = null
  let placesPending: Promise<ProfileDictionaryOption[]> | null = null
  let templatesPending: Promise<ProfileTemplateOption[]> | null = null

  async function loadCategories(force = false): Promise<ProfileCategoryOption[]> {
    if (!force && Date.now() - categoriesLoadedAt < CACHE_TTL) return categories.value
    if (categoriesPending) return categoriesPending
    categoryLoading.value = true
    categoriesPending = getProfileCategories().then((data) => {
      categories.value = data
      categoriesLoadedAt = Date.now()
      uni.setStorageSync(CATEGORY_CACHE_KEY, JSON.stringify(data))
      return data
    })
    try {
      return await categoriesPending
    } catch (error) {
      if (categories.value.length) return categories.value
      throw error
    } finally {
      categoryLoading.value = false
      categoriesPending = null
    }
  }

  async function loadPlaces(force = false): Promise<ProfileDictionaryOption[]> {
    if (!force && Date.now() - placesLoadedAt < CACHE_TTL) return places.value
    if (placesPending) return placesPending
    placeLoading.value = true
    placesPending = getProfilePlaces().then((data) => {
      places.value = data
      placesLoadedAt = Date.now()
      uni.setStorageSync(PLACE_CACHE_KEY, JSON.stringify(data))
      return data
    })
    try {
      return await placesPending
    } catch (error) {
      if (places.value.length) return places.value
      throw error
    } finally {
      placeLoading.value = false
      placesPending = null
    }
  }

  async function loadTemplates(force = false): Promise<ProfileTemplateOption[]> {
    if (!force && Date.now() - templatesLoadedAt < CACHE_TTL) return templates.value
    if (templatesPending) return templatesPending
    templateLoading.value = true
    templatesPending = getProfileTemplates().then((data) => {
      templates.value = data
      templatesLoadedAt = Date.now()
      uni.setStorageSync(TEMPLATE_CACHE_KEY, JSON.stringify(data))
      return data
    })
    try {
      return await templatesPending
    } catch (error) {
      if (templates.value.length) return templates.value
      throw error
    } finally {
      templateLoading.value = false
      templatesPending = null
    }
  }

  return {
    categories,
    categoryLoading,
    loadCategories,
    loadPlaces,
    loadTemplates,
    placeLoading,
    places,
    templateLoading,
    templates,
  }
})
