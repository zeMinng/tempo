import type { BaseEntity, PageDomain } from '../common'

export interface AppUserQuery extends PageDomain {
  userId?: number
  nickname?: string
  phone?: string
  email?: string
  status?: '0' | '1'
}

export interface AppUser extends BaseEntity {
  userId: number
  nickname?: string
  phone?: string
  email?: string
  loginMethods?: string
  status: '0' | '1'
  lastLoginTime?: string
  lastActiveTime?: string
}
