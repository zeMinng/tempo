import type { PageDomain } from '../common'

/** C 端用户固定八项身材数据，单位见页面展示 */
export interface ProfileMeasure {
  shoulder?: number | null
  chest?: number | null
  waist?: number | null
  hip?: number | null
  thigh?: number | null
  foot?: number | null
  height?: number | null
  weight?: number | null
}

/** 档案参数快照，顺序即用户填写时的顺序 */
export interface ProfileArchiveAttr {
  label: string
  value: string
}

export interface ProfileArchive {
  id: number
  title: string
  categoryCode?: string
  category?: string
  placeCode?: string
  place?: string
  attrs?: ProfileArchiveAttr[]
  note?: string
  createTime?: string
  updateTime?: string
}

export interface ProfileArchiveQuery extends PageDomain {
  userId: number
  keyword?: string
}
