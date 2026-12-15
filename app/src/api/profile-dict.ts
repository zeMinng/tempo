import { http } from '@/utils/request'

export interface ProfileCategoryOption {
  id: number
  code: string
  label: string
  sort: number
  status: '0' | '1'
  parentId?: number
  children: ProfileCategoryOption[]
}

export interface ProfileDictionaryOption {
  value: string
  label: string
  sort: number
  status?: '0' | '1'
}

export interface ProfileTemplateOption {
  id: number
  code: string
  label: string
  sort: number
  fields: ProfileDictionaryOption[]
}

// 类别
export function getProfileCategories() {
  return http.get<ProfileCategoryOption[]>('/app/dict/profile/categories', { showError: false })
}

// 位置
export function getProfilePlaces() {
  return http.get<ProfileDictionaryOption[]>('/app/dict/profile/places', { showError: false })
}

// 模板
export function getProfileTemplates() {
  return http.get<ProfileTemplateOption[]>('/app/dict/profile/templates', { showError: false })
}
