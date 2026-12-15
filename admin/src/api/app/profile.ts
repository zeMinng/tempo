import request from '@/utils/request'
import type {
  AjaxResult,
  ProfileArchive,
  ProfileArchiveQuery,
  ProfileMeasure,
  TableDataInfo,
} from '@/types'

export function getProfileMeasures(userId: number): Promise<AjaxResult<ProfileMeasure>> {
  return request({ url: `/system/app-profile/measures/${userId}`, method: 'get' })
}

export function listProfileArchives(query: ProfileArchiveQuery): Promise<TableDataInfo<ProfileArchive[]>> {
  return request({ url: '/system/app-profile/archives', method: 'get', params: query })
}
