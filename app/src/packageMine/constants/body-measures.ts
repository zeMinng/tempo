/** 个人档案：身材尺码信息 - (展示用) */
export const BODY_FIELDS = [
  { key: 'shoulder', label: '肩宽', unit: 'cm' },
  { key: 'chest', label: '胸围', unit: 'cm' },
  { key: 'waist', label: '腰围', unit: 'cm' },
  { key: 'hip', label: '臀围', unit: 'cm' },
  { key: 'thigh', label: '大腿围', unit: 'cm' },
  { key: 'foot', label: '脚长', unit: 'mm' },
  { key: 'height', label: '身高', unit: 'cm' },
  { key: 'weight', label: '体重', unit: 'kg' },
] as const

export type BodyField = (typeof BODY_FIELDS)[number]
export type BodyFieldKey = BodyField['key']

/** 个人档案：编辑身材尺码信息，基础字段+输入约束 - (编辑用) */
// 输入约束
const DEFAULT_TUNING: BodyFieldTuning = { step: 1, precision: 0, max: 200 }
const TUNING: Partial<Record<BodyFieldKey, BodyFieldTuning>> = {
  foot: { step: 5, precision: 0, max: 350 },
  weight: { step: 0.5, precision: 1, max: 200 },
}
// 编辑用的字段
export const BODY_FORM_FIELDS: BodyFormField[] = BODY_FIELDS.map((field) => ({
  ...field,
  ...(TUNING[field.key] ?? DEFAULT_TUNING),
}))

export interface BodyFieldTuning {
  step: number
  precision: number
  max: number
}
export type BodyFormField = BodyField & BodyFieldTuning
