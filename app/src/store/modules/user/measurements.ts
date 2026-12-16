import { defineStore } from 'pinia'

import type { ProfileMeasuresPayload } from '@/api/profile'

interface MeasurementsState {
  /** 八项身材数值；字段名与单位由展示页面自己定义 */
  values: Partial<ProfileMeasuresPayload>
}

/**
 * 身材尺寸 store（useMeasurementsStore）：当前账号身高、体重、胸围、腰围等八项数值。
 *
 * - 管什么：只存八项数值 values，字段中文名与单位由展示页面（BODY_FIELDS）自己定义
 * - 类型：服务端态 store，跟着登录态走，不参与首页看板；store 不碰接口
 * - 数据来源：页面调 GET /app/profile/measures、PUT /app/profile/measures/update 后把结果交给 set()
 * - 持久化：不持久化；登录、登出时由 useUserStore 调 reset()，避免跨账号复用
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
