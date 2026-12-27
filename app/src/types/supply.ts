import type { Field } from '@/types/field'

/**
 * 物件形态：档案只存参数，更换按天数到期，消耗会用完并复购。
 * 见 PRD 3.2；首页第一、二层的数据源都是物件
 */
export type SupplyForm = 'archive' | 'replace' | 'consume'

/** 一件现实中的东西：这条毛巾、这瓶洗面奶 */
export interface TempoSupply {
  id: string
  title: string
  form: SupplyForm
  /** 二级类别，卡片副文用 */
  category?: string
  /** 放在哪：主卫、阳台、工位 */
  place?: string
  /** 位置字典稳定编码；place 保留展示名 */
  placeCode?: string
  /** 更换型与周期性任务一对一，详情页复用同一份数据 */
  taskId?: string
  /** 一轮总天数：更换间隔或消耗品的单件可用天数 */
  spanDays?: number
  /** 已用天数，更换型专用；换了归零 */
  usedDays?: number
  /** 消耗型剩余天数，负数表示已经用完 */
  daysLeft?: number
  /** 消耗型囤货件数 */
  stock?: number
  /** 上次与本次单价，用来算涨跌 */
  lastPrice?: number
  price?: number
  /** 上次动作日期，如「9月20日」 */
  lastAt?: string
  paused?: boolean
  /** 今天完成的时间（HH:mm），有值即归入「今天已完成」 */
  doneAt?: string
  /** 档案型的自定义参数，一屏列全，不做折叠 */
  attrs?: Field[]
  /** 消耗型规格，如 120g / 500ml，只作展示 */
  spec?: string
  /** 购买渠道，复购时用来对比「还是那家吗」 */
  channel?: string
  /** 备注：收在哪、注意什么 */
  note?: string
  /** 封面图地址，未上传时为空 */
  cover?: string
  /** 消耗品是否有正在使用的一件 */
  active?: boolean
  /** 已退役：不再参与首页与提醒，历史记录仍保留 */
  retired?: boolean
}

/**
 * 新增物件的草稿：页面只收集用户填的原始值（天数、日期都是纯数字或 YYYY-MM-DD），
 * 换算成 usedDays / daysLeft 是服务端的事，页面不算时间。
 */
export interface SupplyDraft {
  title: string
  form: SupplyForm
  category?: string
  categoryCode?: string
  place?: string
  placeCode?: string
  note?: string
  /** 封面图地址，先上传拿到地址再随草稿提交 */
  cover?: string
  attrs?: Field[]
  /** 更换型：多久换一次 */
  replaceDays?: number
  /** 更换型与消耗型：上一次动作的日期，YYYY-MM-DD；空即今天 */
  lastAt?: string
  /** 消耗型：规格、单件可用天数、囤货件数 */
  spec?: string
  daysPerUnit?: number
  stock?: number
  /** 消耗型首笔购买：金额、渠道，金额为 0 视为赠品，不进均价 */
  price?: number
  channel?: string
}
