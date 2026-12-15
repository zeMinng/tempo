import { defineStore } from 'pinia'
import { ref } from 'vue'

import { getProfileMeasures, updateProfileMeasures } from '@/api/profile'

/** 个人身围，数值保存在用户私有的服务端资料中。 */
export interface BodyMeasure {
  key: string
  label: string
  unit: 'cm' | 'kg' | 'mm'
  value: number | null
}

const BODY_FIELDS = [
  { key: 'shoulder', label: '肩宽', unit: 'cm' },
  { key: 'chest', label: '胸围', unit: 'cm' },
  { key: 'waist', label: '腰围', unit: 'cm' },
  { key: 'hip', label: '臀围', unit: 'cm' },
  { key: 'thigh', label: '大腿围', unit: 'cm' },
  { key: 'foot', label: '脚长', unit: 'mm' },
  { key: 'height', label: '身高', unit: 'cm' },
  { key: 'weight', label: '体重', unit: 'kg' },
] as const

export const useBodyStore = defineStore('body', () => {
  const measures = ref<BodyMeasure[]>(BODY_FIELDS.map((field) => ({ ...field, value: null })))

  async function load() {
    // Drop pre-server demo values; body data now always comes from the signed-in account.
    try { uni.removeStorageSync('tempo:body:v1') } catch { /* storage cleanup is best effort */ }
    const remote = await getProfileMeasures()
    measures.value = BODY_FIELDS.map((field) => ({ ...field, value: remote[field.key] ?? null }))
  }

  /** 一次提交完整八项，null 表示清空。 */
  async function update(patch: Record<string, number | null>) {
    const values = Object.fromEntries(BODY_FIELDS.map((field) => [field.key, patch[field.key] ?? null]))
    await updateProfileMeasures(values as Parameters<typeof updateProfileMeasures>[0])
    measures.value = BODY_FIELDS.map((field) => ({ ...field, value: values[field.key] }))
  }

  function valueOf(label: string): number | null {
    return measures.value.find((item) => item.label === label)?.value ?? null
  }

  function reset() {
    measures.value = BODY_FIELDS.map((field) => ({ ...field, value: null }))
  }

  return { load, measures, reset, update, valueOf }
})
