import { http } from '@/utils/request'
import type { ItemField } from '@/types/item'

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

export function getProfileMeasures() {
  return http.get<ProfileMeasuresPayload>('/app/profile/measures')
}

export function updateProfileMeasures(payload: ProfileMeasuresPayload) {
  return http.put<void>('/app/profile/measures', payload)
}

export function getProfileArchives(keyword?: string) {
  return http.get<ProfileArchive[]>('/app/profile/archives', {
    data: keyword ? { keyword } : undefined,
  })
}

export function getProfileArchive(id: string | number) {
  return http.get<ProfileArchive>(`/app/profile/archives/${id}`)
}

export function createProfileArchive(payload: ProfileArchivePayload) {
  return http.post<ProfileArchive>('/app/profile/archives', payload)
}

export function updateProfileArchive(id: string | number, payload: ProfileArchivePayload) {
  return http.put<ProfileArchive>(`/app/profile/archives/${id}`, payload)
}

export function deleteProfileArchive(id: string | number) {
  return http.delete<void>(`/app/profile/archives/${id}`)
}
