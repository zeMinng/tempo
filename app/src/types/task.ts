import type { Field } from '@/types/field'

/**
 * 任务类型：按进度模型分，见 docs/事项模型与今天页构想.md 第 2 节
 * cycle 周期性 / frequency 频次性 / total 累计型 / remind 提醒 / once 一次性
 */
export type TaskType = 'cycle' | 'frequency' | 'total' | 'remind' | 'once'

/** 一轮频次额度 */
export interface TaskQuota {
  done: number
  target: number
  /** 本轮周期口径，如「本周」「今天」 */
  period: string
  /** 本轮结束日，用于展示剩余天数 */
  resetAt?: string
}

/** 累计型进度 */
export interface TaskProgress {
  value: number
  target: number
  unit: string
}

/** 一条任务：服务端根据日志算好倒计时、额度与进度后下发 */
export interface TempoTask {
  id: string
  title: string
  type: TaskType
  /** 状态文字，如「逾期 5 天」「今天」；颜色只做辅助 */
  stateLabel: string
  /** 列表摘要，如「每 7 天」「1/3 次」「62/100 km」 */
  cycleLabel: string
  /** 周期规则全文，如「每 7 天」 */
  cycle?: string
  cycleDays?: number
  quotaPeriod?: string
  quotaTarget?: number
  totalTarget?: number
  totalUnit?: string
  deadline?: string
  remindDate?: string
  remindTime?: string
  firstDate?: string
  lastDone?: string
  nextDue?: string
  remind?: string
  /** 两级类别，如「生活 › 家居」 */
  category?: string
  /** 字典类别稳定编码；category 保留展示路径 */
  categoryCode?: string
  tags?: string
  /** 载体：这辆电动车、这盆绿萝 */
  carrier?: string
  note?: string
  /** 封面图地址，未上传时为空 */
  cover?: string
  /** 本轮起点与终点，对应进度环的区间 */
  periodStart?: string
  periodEnd?: string
  /** 本轮剩余天数，负数表示逾期 */
  daysLeft?: number
  /** 今天完成的时间（HH:mm），有值即归入「今天已完成」 */
  doneAt?: string
  /** 本轮总天数，用于换算环的角度 */
  totalDays?: number
  paused?: boolean
  /** 一次性与提醒型做完后为真，用于离开首页 */
  completed?: boolean
  /** 与物件档案一对一时的物件 id，页面跳转到物件详情 */
  supplyId?: string
  createdAt?: string
  /** 频次型的本轮额度 */
  quota?: TaskQuota
  /** 累计型的目标进度 */
  progress?: TaskProgress
  /** 定义级字段 */
  fields?: Field[]
  /** 上次执行记录：执行级字段 + 发生时间 */
  lastLog?: { at: string; fields: Field[] }
}

/** 新增任务的草稿，页面只收集用户填的原始值 */
export interface TaskDraft {
  title: string
  type: TaskType
  category?: string
  categoryCode?: string
  note?: string
  /** 封面图地址，先上传拿到地址再随草稿提交 */
  cover?: string
  /** 周期：每隔多少天 */
  cycleDays?: number
  /** 频次：本轮周期口径与目标次数 */
  quotaPeriod?: string
  quotaTarget?: number
  /** 累计：目标值与单位 */
  totalTarget?: number
  totalUnit?: string
  /** 一次性：截止日期 YYYY-MM-DD */
  deadline?: string
  /** 提醒：提醒日期 YYYY-MM-DD 与时刻 HH:mm */
  remindDate?: string
  remindTime?: string
  /** 自定义字段：内置项不够用时自己加，如「距离 5 公里」 */
  fields?: Field[]
}
