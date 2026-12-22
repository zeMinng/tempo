/** 自定义字段：定义级（任务属性）与执行级（每次记录）共用同一形状 */
export interface Field {
  label: string
  value: string
  /** 数字字段的单位，如 km、分钟 */
  unit?: string
}
