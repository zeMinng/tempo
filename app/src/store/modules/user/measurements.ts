import { defineStore } from 'pinia'

import type { ProfileMeasuresPayload } from '@/api/profile'

interface MeasurementsState {
  /** 八项身材数值；字段名与单位由展示页面自己定义 */
  values: Partial<ProfileMeasuresPayload>
}

/**
 * 身材尺寸 store：八项数值，字段名与单位由页面（BODY_FIELDS）定义。
 * 页面调 GET/PUT /app/profile/measures 后交给 set()；登出、换账号时 reset()。
 */
export const useMeasurementsStore = defineStore('measurements', {
  state: (): MeasurementsState => ({
    values: {},
  }),

  actions: {
    set(payload: Partial<ProfileMeasuresPayload>) {
      this.values = { ...payload }
    },

    reset() {
      this.values = {}
    },
  },
  persist: true,
})
