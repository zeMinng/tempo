import request from '@/utils/request'
import type { AppUser, AppUserQuery, AjaxResult, TableDataInfo } from '@/types'

export function listAppUser(query: AppUserQuery): Promise<TableDataInfo<AppUser[]>> {
  return request({ url: '/system/app-user/list', method: 'get', params: query })
}

export function updateAppUserStatus(userId: number, status: '0' | '1'): Promise<AjaxResult> {
  return request({ url: '/system/app-user/status', method: 'put', data: { userId, status } })
}

export function deleteAppUser(userId: number): Promise<AjaxResult> {
  return request({ url: `/system/app-user/${userId}`, method: 'delete' })
}
