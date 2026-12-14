/**
 * 事项类型：按进度模型分，见 docs/事项模型与今天页构想.md 第 2 节
 * cycle 周期性 / frequency 频次性 / total 累计型 / remind 提醒 / once 一次性
 */
export type ItemType = 'cycle' | 'frequency' | 'total' | 'remind' | 'once'

/** 自定义字段：定义级（事项属性）与执行级（每次记录）共用同一形状 */
export interface ItemField {
  label: string
  value: string
  /** 数字字段的单位，如 km、分钟 */
  unit?: string
}

/** 一轮频次额度 */
export interface ItemQuota {
  done: number
  target: number
  /** 本轮周期口径，如「本周」「今天」 */
  period: string
  /** 本轮结束日，用于展示剩余天数 */
  resetAt?: string
}

/** 累计型进度 */
export interface ItemProgress {
  value: number
  target: number
  unit: string
}

export interface TempoItem {
  id: string
  title: string
  type: ItemType
  /** 状态文字，如「逾期 5 天」「今天」；颜色只做辅助 */
  stateLabel: string
  /** 列表摘要，如「每 7 天」「1/3 次」「62/100 km」 */
  cycleLabel: string
  /** 周期规则全文，如「每 7 天」 */
  cycle?: string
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
  createdAt?: string
  /** 频次型的本轮额度 */
  quota?: ItemQuota
  /** 累计型的目标进度 */
  progress?: ItemProgress
  /** 定义级字段 */
  fields?: ItemField[]
  /** 上次执行记录：执行级字段 + 发生时间 */
  lastLog?: { at: string; fields: ItemField[] }
}

/**
 * 物件形态：档案只存参数，更换按天数到期，消耗会用完并复购。
 * 见 PRD 3.2；首页第一、二层的数据源都是物件
 */
export type ThingForm = 'archive' | 'replace' | 'consume'

/** 一件现实中的东西：这条毛巾、这瓶洗面奶 */
export interface TempoThing {
  id: string
  title: string
  form: ThingForm
  /** 二级类别，卡片副文用 */
  category?: string
  /** 放在哪：主卫、阳台、工位 */
  place?: string
  /** 位置字典稳定编码；place 保留展示名 */
  placeCode?: string
  /** 更换型与周期性事项一对一，详情页复用同一份数据 */
  itemId?: string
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
  attrs?: ItemField[]
  /** 消耗型规格，如 120g / 500ml，只作展示 */
  spec?: string
  /** 购买渠道，复购时用来对比「还是那家吗」 */
  channel?: string
  /** 备注：收在哪、注意什么 */
  note?: string
  /** 已退役：不再参与首页与提醒，历史记录仍保留 */
  retired?: boolean
}

/**
 * 新增物件的草稿：页面只收集用户填的原始值（天数、日期都是纯数字或 YYYY-MM-DD），
 * 换算成 usedDays / daysLeft 是 store 的事，页面不算时间。
 */
export interface ThingDraft {
  title: string
  form: ThingForm
  category?: string
  categoryCode?: string
  place?: string
  placeCode?: string
  note?: string
  attrs?: ItemField[]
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

/** 新增事项的草稿，同样只收集原始值 */
export interface ItemDraft {
  title: string
  type: ItemType
  category?: string
  categoryCode?: string
  note?: string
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
  fields?: ItemField[]
}

/**
 * 节律格子的视图数据：物件与「频次 / 累计」事项在这里统一成同一形状，
 * 页面只负责拼数据，格子不关心底层是物还是事项
 */
export interface RhythmTileData {
  id: string
  kind: 'thing' | 'item'
  name: string
  /** 格子右下角的短文案：剩 12 天 / 1/3 次 / 7/20 本 */
  value: string
  /** 环的弧长比例 0–1 */
  ratio: number
  daysLeft?: number
  /** 逾期或今天到期时把数字转红 */
  alert?: boolean
}

/**
 * 日历回看的一条记录：写入时的快照，事项后来改名、改类别或被删都不影响它
 */
export interface TempoRecord {
  id: string
  /** YYYY-MM-DD，归到发生的自然日 */
  date: string
  /** HH:mm */
  time: string
  title: string
  type: ItemType
  category?: string
  /** 已完成记 done，跳过记 skipped */
  status: 'done' | 'skipped'
  /** 当次执行字段 */
  fields?: ItemField[]
}
