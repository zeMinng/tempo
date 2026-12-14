import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

/**
 * 个人身围：买衣服时用来对着尺码表比的那几个数。
 * 现在只有一份本地数据，等「档案 → 身体数据」页做出来后换成可编辑的。
 */
export interface BodyMeasure {
  key: string
  label: string
  /** 脚长按鞋码表的 mm 口径，其余三围都是 cm */
  unit: 'cm' | 'kg' | 'mm'
  value: number | null
}

const BODY_KEY = 'tempo:body:v1'

/** 默认值只是占位，等编辑入口做好后由用户自己填 */
const DEFAULT_MEASURES: BodyMeasure[] = [
  { key: 'shoulder', label: '肩宽', unit: 'cm', value: 44 },
  { key: 'chest', label: '胸围', unit: 'cm', value: 90 },
  { key: 'waist', label: '腰围', unit: 'cm', value: 74 },
  { key: 'hip', label: '臀围', unit: 'cm', value: 90 },
  { key: 'thigh', label: '大腿围', unit: 'cm', value: 50 },
  { key: 'foot', label: '脚长', unit: 'mm', value: 250 },
  { key: 'height', label: '身高', unit: 'cm', value: 175 },
  { key: 'weight', label: '体重', unit: 'kg', value: 60 },
]

function readStorage(): BodyMeasure[] | null {
  try {
    const raw = uni.getStorageSync(BODY_KEY) as BodyMeasure[] | string | ''
    if (!raw) {
      return null
    }
    const parsed = typeof raw === 'string' ? (JSON.parse(raw) as BodyMeasure[]) : raw
    return Array.isArray(parsed) && parsed.length ? parsed : null
  } catch {
    return null
  }
}

export const useBodyStore = defineStore('body', () => {
  const measures = ref<BodyMeasure[]>(readStorage() ?? DEFAULT_MEASURES)

  watch(
    measures,
    () => {
      try {
        uni.setStorageSync(BODY_KEY, JSON.stringify(measures.value))
      } catch {
        /* 单键超限时不落盘，下一次变更再试 */
      }
    },
    { deep: true },
  )

  /** 详情页拿它跟衣物参数对齐，按名称精确匹配，匹不上就是「—」 */
  function valueOf(label: string): number | null {
    return measures.value.find((item) => item.label === label)?.value ?? null
  }

  /** 编辑页一次提交整份，缺的键不动；值传 null 表示这项留空 */
  function update(patch: Record<string, number | null>) {
    measures.value = measures.value.map((item) =>
      Object.prototype.hasOwnProperty.call(patch, item.key)
        ? { ...item, value: patch[item.key] }
        : item,
    )
  }

  return { measures, update, valueOf }
})
