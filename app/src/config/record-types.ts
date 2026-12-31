import type { SupplyForm } from '@/types/supply'
import type { TaskType } from '@/types/task'

/**
 * 新增记录的通用类型清单。
 *
 * 事项五类 + 物件三形态是固定的一套，这里一次定义、全站复用：
 * 新增页按组列出、清单页做类型筛选、详情页取类型名，都从这里拿，不再各自维护一份。
 * 地址里的 kind/form/type 必须与 create 页读取的参数一致，改一处要一起看。
 */

/** 两类容器：事项落 tempo_task，物件落 tempo_supply */
export type RecordKind = 'task' | 'supply'

/** 类型码：事项五类 / 物件三形态，与后端 type / form 字段同名 */
export type RecordTypeCode = TaskType | SupplyForm

/** 分组码：档案不产生时效，物件倒数，事项按完成情况算进度 */
export type RecordGroupKey = 'archive' | 'thing' | 'item'

/** 一种可新增的记录类型；字段名与列表行一致，页面可直接交给 ListCell */
export interface RecordType {
  /** 类型码，同时用作列表行的 key */
  key: RecordTypeCode
  /** 属于事项还是物件 */
  kind: RecordKind
  /** 归在哪一组 */
  group: RecordGroupKey
  /** 列表左侧题名 */
  title: string
  /** 列表右侧的一句话口径 */
  value: string
  /** 点进去的新增页地址 */
  to: string
}

/** 分组定义：数组顺序就是页面上的分组顺序 */
export const RECORD_GROUPS: { key: RecordGroupKey; title: string; note: string }[] = [
  { key: 'archive', title: '个人档案', note: '只存资料，不提醒' },
  { key: 'thing', title: '物件', note: '会倒计时提醒你' },
  { key: 'item', title: '事项', note: '按完成情况算进度' },
]

export const RECORD_TYPES: RecordType[] = [
  {
    key: 'archive',
    kind: 'supply',
    group: 'archive',
    title: '登记',
    value: '存尺码型号',
    to: '/packageRecord/pages/task/create?kind=supply&form=archive',
  },
  {
    key: 'replace',
    kind: 'supply',
    group: 'thing',
    title: '更换',
    value: '到期换新',
    to: '/packageRecord/pages/task/create?kind=supply&form=replace',
  },
  {
    key: 'consume',
    kind: 'supply',
    group: 'thing',
    title: '消耗',
    value: '用完补货',
    to: '/packageRecord/pages/task/create?kind=supply&form=consume',
  },
  {
    key: 'cycle',
    kind: 'task',
    group: 'item',
    title: '周期',
    value: '隔几天一次',
    to: '/packageRecord/pages/task/create?kind=task&type=cycle',
  },
  {
    key: 'frequency',
    kind: 'task',
    group: 'item',
    title: '频次',
    value: '一周几次',
    to: '/packageRecord/pages/task/create?kind=task&type=frequency',
  },
  {
    key: 'total',
    kind: 'task',
    group: 'item',
    title: '累计',
    value: '攒到目标',
    to: '/packageRecord/pages/task/create?kind=task&type=total',
  },
  {
    key: 'remind',
    kind: 'task',
    group: 'item',
    title: '提醒',
    value: '到期提醒',
    to: '/packageRecord/pages/task/create?kind=task&type=remind',
  },
  {
    key: 'once',
    kind: 'task',
    group: 'item',
    title: '单次',
    value: '按截止日',
    to: '/packageRecord/pages/task/create?kind=task&type=once',
  },
]

export interface RecordTypeGroup {
  key: RecordGroupKey
  title: string
  note: string
  items: RecordType[]
}

/** 按分组聚合：任何需要「按组列类型」的页面直接用，不必自己 filter */
export function groupRecordTypes(): RecordTypeGroup[] {
  return RECORD_GROUPS.map((group) => ({
    ...group,
    items: RECORD_TYPES.filter((type) => type.group === group.key),
  }))
}

/** 取单个类型的展示名，列表与详情页共用同一份口径 */
export function recordTypeTitle(key: RecordTypeCode): string {
  return RECORD_TYPES.find((type) => type.key === key)?.title ?? ''
}
