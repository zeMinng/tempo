import type { Field } from '@/types/field'
import type { SupplyForm } from '@/types/supply'
import type { TaskType } from '@/types/task'

/** 8 种形态的判别键：物件看 form，事项看 type，两边取值不重名 */
export type ShapeKey = SupplyForm | TaskType

/** 参数行在 Field 上多带一个本地 id：删中间一行时列表才按行对齐，不用下标当 key */
export type AttrRow = Field & { id: string }

/** 表单全集：8 形态共用一个对象，切形态只是切行，不换对象 */
export interface FormState {
  attrs: AttrRow[]
  categoryCode: string
  categoryLeaf: string
  categoryRoot: string
  channel: string
  cover: string
  cycleDays: string
  daysPerUnit: string
  deadline: string
  fields: AttrRow[]
  lastAt: string
  note: string
  place: string
  placeCode: string
  price: string
  quotaPeriod: string
  quotaTarget: string
  remindDate: string
  remindTime: string
  replaceDays: string
  spec: string
  stock: string
  title: string
  totalTarget: string
  totalUnit: string
}

/** 只挑字符串字段，给形状表的 model 取值用 */
export type StringField = {
  [K in keyof FormState]: FormState[K] extends string ? K : never
}[keyof FormState]

/** 一行表单的取法：pick 走弹层，其余都落在同一个 wd-input 上 */
type RowKind = 'text' | 'digit' | 'pick'

/** 弹层目标：这一行点开后开哪个面板 */
type PickTarget =
  | 'place'
  | 'lastAt'
  | 'deadline'
  | 'remindDate'
  | 'remindTime'
  | 'period'
  | 'template'

export interface ShapeRow {
  title: string
  kind: RowKind
  /** 输入行绑哪个字段 */
  model?: StringField
  /** 校验红字挂哪一行，默认跟 model 同名；没有输入框的行才单独给 */
  prop?: string
  /** 数字输入的后缀单位 */
  suffix?: string
  placeholder?: string
  maxlength?: number
  open?: PickTarget
}

/** 三种行的小工厂：表里只写这一行独有的东西，控件、绑定、单位这些共性在这收口 */
function textRow(
  title: string,
  model: StringField,
  opt: { maxlength?: number; placeholder?: string } = {},
): ShapeRow {
  return { title, kind: 'text', model, ...opt }
}

function digitRow(
  title: string,
  model: StringField,
  opt: { suffix?: string; maxlength?: number; placeholder?: string } = {},
): ShapeRow {
  return { title, kind: 'digit', model, ...opt }
}

function pickRow(
  title: string,
  open: PickTarget,
  opt: { placeholder?: string; prop?: string } = {},
): ShapeRow {
  return { title, kind: 'pick', open, ...opt }
}

/**
 * 一张表就是整页的「怎么记」：每种形态问哪几行、什么控件、什么占位、什么单位。
 * 数组顺序即渲染顺序，位置行在物件三形态最前，参数模板收在档案末尾。
 */
export const SHAPE_ROWS: Record<ShapeKey, ShapeRow[]> = {
  archive: [
    pickRow('位置', 'place', { placeholder: '请选择 不填也行' }),
    pickRow('参数模板', 'template', { placeholder: '点这里按模板填' }),
  ],
  replace: [
    pickRow('位置', 'place', { placeholder: '请选择 不填也行' }),
    digitRow('更换周期', 'replaceDays', { suffix: '天', maxlength: 5 }),
    pickRow('上次更换', 'lastAt', { placeholder: '今天' }),
  ],
  consume: [
    pickRow('位置', 'place', { placeholder: '请选择 不填也行' }),
    textRow('规格', 'spec', { maxlength: 20, placeholder: '如 120g / 500ml' }),
    digitRow('单件可用', 'daysPerUnit', { suffix: '天', maxlength: 4 }),
    digitRow('另外囤货', 'stock', { suffix: '件', maxlength: 2 }),
    digitRow('购买金额', 'price', { maxlength: 8, placeholder: '赠品填 0，不参与均价' }),
    textRow('购买渠道', 'channel', { maxlength: 20, placeholder: '如 京东 / 超市' }),
    pickRow('购买日期', 'lastAt', { placeholder: '今天' }),
  ],
  cycle: [digitRow('每隔', 'cycleDays', { suffix: '天', maxlength: 5 })],
  frequency: [
    pickRow('本轮周期', 'period'),
    digitRow('目标次数', 'quotaTarget', { suffix: '次', maxlength: 3 }),
  ],
  total: [
    digitRow('目标值', 'totalTarget', { maxlength: 6 }),
    textRow('单位', 'totalUnit', { maxlength: 6, placeholder: '次 / 本 / km' }),
  ],
  remind: [
    pickRow('提醒日期', 'remindDate', { placeholder: '今天' }),
    pickRow('提醒时刻', 'remindTime'),
  ],
  once: [pickRow('截止日期', 'deadline', { placeholder: '不设期限', prop: 'deadline' })],
}

/** 频次型「本轮周期」的选项 */
export const PERIODS = ['今天', '本周', '本月']

/** 名称占位给例子：八个形态各举两样，比一句说明更省地方 */
export const TITLE_SAMPLES: Record<ShapeKey, string> = {
  archive: '主卫毛巾、牛仔裤',
  consume: '洗面奶、洗衣液',
  cycle: '换床单、浇花',
  frequency: '跑步、练琴',
  once: '交材料、续签合同',
  remind: '体检、缴电费',
  replace: '净水器滤芯、牙刷头',
  total: '读完这本书',
}

export const NOTE_HINTS: Partial<Record<ShapeKey, string>> = {
  archive: '收在哪、有什么讲究，写一句就够',
  consume: '收在哪、一次用多少，写一句就够',
  replace: '收在哪、多久换一次，写一句就够',
}

export const LABEL_BY_FORM: Record<SupplyForm, string> = {
  archive: '档案',
  consume: '消耗',
  replace: '更换',
}

export const LABEL_BY_TYPE: Record<TaskType, string> = {
  cycle: '周期',
  frequency: '频次',
  once: '单次',
  remind: '提醒',
  total: '累计',
}
