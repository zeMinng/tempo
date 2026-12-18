import type { ItemField } from '@/types/item'
import { http } from '@/utils/request'

export interface ProfileMeasuresPayload {
  shoulder: number | null
  chest: number | null
  waist: number | null
  hip: number | null
  thigh: number | null
  foot: number | null
  height: number | null
  weight: number | null
}

export interface ProfileArchive {
  id: number | string
  title: string
  categoryCode?: string
  category?: string
  placeCode?: string
  place?: string
  attrs: ItemField[]
  note?: string
}

export interface ProfileArchivePayload {
  title: string
  categoryCode?: string
  placeCode?: string
  note?: string
  attrs: ItemField[]
}

export type ProfileArchiveScope = 'closet' | 'other'

export interface ProfileArchiveQuery {
  scope: ProfileArchiveScope
  keyword?: string
  categoryCode?: string
  pageNum: number
  pageSize: number
}

export interface ProfileArchiveCategoryCount {
  categoryCode: string
  label: string
  count: number
}

export interface ProfileArchivePage {
  rows: ProfileArchive[]
  total: number
  pageNum: number
  pageSize: number
  categoryCounts: ProfileArchiveCategoryCount[]
}

export function getProfileMeasures() {
  return http.get<ProfileMeasuresPayload>('/app/profile/measures')
}

export function updateProfileMeasures(payload: ProfileMeasuresPayload) {
  return http.put<void>('/app/profile/measures/update', payload)
}

export function getProfileArchives(params: ProfileArchiveQuery) {
  return http.get<ProfileArchivePage>('/app/profile/archives', { data: params})
}

export function getProfileArchive(id: string | number) {
  return http.get<ProfileArchive>(`/app/profile/archives/${id}`)
}

export function createProfileArchive(params: ProfileArchivePayload) {
  return http.post<ProfileArchive>('/app/profile/archives/add', params)
}

export function updateProfileArchive(id: string | number, params: ProfileArchivePayload) {
  return http.put<ProfileArchive>(`/app/profile/archives/update/${id}`, params)
}

export function deleteProfileArchive(id: string | number) {
  return http.delete<void>(`/app/profile/archives/delete/${id}`)
}
