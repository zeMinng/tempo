import { defineStore } from 'pinia'

import type { TempoRecord } from '@/types/record'
import type { TempoSupply } from '@/types/supply'
import type { TempoTask } from '@/types/task'

interface TodayState {
  tasks: TempoTask[]
  supplies: TempoSupply[]
  records: TempoRecord[]
}

/**
 * 只放页面共享的数据与纯状态操作。
 * 接口请求一律在页面里发起，拿到结果再 set / upsert 进来。
 */
export const useTodayStore = defineStore('today', {
  state: (): TodayState => ({
    tasks: [],
    supplies: [],
    records: [],
  }),

  getters: {
    recordDates: (state) => new Set(state.records.map((row) => row.date)),
  },

  actions: {
    setTasks(rows: TempoTask[]) {
      this.tasks = rows
    },

    setSupplies(rows: TempoSupply[]) {
      this.supplies = rows
    },

    /** 按区间覆盖已有的流水，区间外保留 */
    setRecords(start: string, end: string, rows: TempoRecord[]) {
      this.records = [...this.records.filter((row) => row.date < start || row.date > end), ...rows]
    },

    upsertTask(task: TempoTask) {
      const index = this.tasks.findIndex((row) => row.id === task.id)
      if (index === -1) this.tasks.unshift(task)
      else this.tasks[index] = task
      return task
    },

    upsertSupply(supply: TempoSupply) {
      const index = this.supplies.findIndex((row) => row.id === supply.id)
      if (index === -1) this.supplies.unshift(supply)
      else this.supplies[index] = supply
      return supply
    },

    recordsOf(date: string) {
      return (
        this.records
          .filter((row) => row.date === date)
          // oxlint-disable-next-line unicorn/no-array-sort -- filter 已产生新数组，不会改动 state
          .sort((left, right) => right.time.localeCompare(left.time))
      )
    },

    findTaskById(id: string) {
      return this.tasks.find((row) => row.id === id) ?? null
    },

    findSupplyById(id: string) {
      return this.supplies.find((row) => row.id === id) ?? null
    },
  },

  persist: true,
})
