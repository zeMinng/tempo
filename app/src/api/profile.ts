import type { Field } from '@/types/field'
import { request } from '@/utils/request'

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
  attrs: Field[]
  note?: string
  cover?: string
}

export interface ProfileArchivePayload {
  title: string
  categoryCode?: string
  placeCode?: string
  cover?: string
  note?: string
  attrs: Field[]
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

export const getProfileMeasures = () => {
  return request.get<ProfileMeasuresPayload>('/app/profile/measures')
}

export const updateProfileMeasures = (data: ProfileMeasuresPayload) => {
  return request.put<void>('/app/profile/measures/update', data)
}

export const getProfileArchives = (params: ProfileArchiveQuery) => {
  return request.get<ProfileArchivePage>('/app/profile/archives', { params })
}

export const getProfileArchive = (id: string | number) => {
  return request.get<ProfileArchive>(`/app/profile/archives/${id}`)
}

export const createProfileArchive = (data: ProfileArchivePayload) => {
  return request.post<ProfileArchive>('/app/profile/archives/add', data)
}

export const updateProfileArchive = (id: string | number, data: ProfileArchivePayload) => {
  return request.put<ProfileArchive>(`/app/profile/archives/update/${id}`, data)
}

export const deleteProfileArchive = (id: string | number) => {
  return request.delete<void>(`/app/profile/archives/delete/${id}`)
}
