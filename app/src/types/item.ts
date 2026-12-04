/** 事项在「今天」等看板上的展示数据，接口未接入前由页面静态提供 */
export interface TempoItem {
  id: string
  title: string
  /** 状态文字，如「今天」「逾期 5 天」「已完成」；颜色只做辅助 */
  stateLabel: string
  /** 列表摘要，如「每 7 天」「09:12」 */
  cycleLabel: string
  /** 事项类型，固定到期类不展示进度环 */
  type?: 'cycle' | 'deadline'
  /** 周期规则全文，如「每 7 天（间隔天数）」 */
  cycle?: string
  firstDate?: string
  lastDone?: string
  nextDue?: string
  remind?: string
  category?: string
  tags?: string
  note?: string
  /** 本轮起点与终点，对应进度环的区间 */
  periodStart?: string
  periodEnd?: string
  /** 本轮剩余天数，负数表示逾期 */
  daysLeft?: number
  /** 本轮总天数，用于换算环的角度 */
  totalDays?: number
  paused?: boolean
  createdAt?: string
}
