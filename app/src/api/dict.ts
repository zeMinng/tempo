import { request } from '@/utils/request'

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
export const getProfileCategories = () => {
  return request.get<ProfileCategoryOption[]>('/app/dict/profile/categories', { showError: false })
}

// 位置
export const getProfilePlaces = () => {
  return request.get<ProfileDictionaryOption[]>('/app/dict/profile/places', { showError: false })
}

// 模板
export const getProfileTemplates = () => {
  return request.get<ProfileTemplateOption[]>('/app/dict/profile/templates', { showError: false })
}
