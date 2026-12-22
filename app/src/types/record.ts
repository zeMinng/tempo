import type { Field } from '@/types/field'
import type { TaskType } from '@/types/task'

/**
 * 日历回看的一条记录：写入时的快照，任务后来改名、改类别或被删都不影响它
 */
export interface TempoRecord {
  id: string
  /** YYYY-MM-DD，归到发生的自然日 */
  date: string
  /** HH:mm */
  time: string
  title: string
  type: TaskType
  category?: string
  /** 已完成记 done，跳过记 skipped */
  status: 'done' | 'skipped'
  /** 当次执行字段 */
  fields?: Field[]
  /** 物件动作类型，物件流水才有 */
  kind?: string
}
