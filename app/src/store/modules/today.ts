import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import type { TempoRecord } from '@/types/record'
import type { TempoSupply } from '@/types/supply'
import type { TempoTask } from '@/types/task'

/**
 * 只放页面共享的数据与纯状态操作。
 * 接口请求一律在页面里发起，拿到结果再 set / upsert 进来。
 */
export const useTodayStore = defineStore('today', () => {
  const tasks = ref<TempoTask[]>([])
  const supplies = ref<TempoSupply[]>([])
  const records = ref<TempoRecord[]>([])

  function setTasks(rows: TempoTask[]) {
    tasks.value = rows
  }

  function setSupplies(rows: TempoSupply[]) {
    supplies.value = rows
  }

  /** 按区间覆盖已有的流水，区间外保留 */
  function setRecords(start: string, end: string, rows: TempoRecord[]) {
    records.value = [...records.value.filter((row) => row.date < start || row.date > end), ...rows]
  }

  function upsertTask(task: TempoTask) {
    const index = tasks.value.findIndex((row) => row.id === task.id)
    if (index === -1) tasks.value.unshift(task)
    else tasks.value[index] = task
    return task
  }

  function upsertSupply(supply: TempoSupply) {
    const index = supplies.value.findIndex((row) => row.id === supply.id)
    if (index === -1) supplies.value.unshift(supply)
    else supplies.value[index] = supply
    return supply
  }

  function recordsOf(date: string) {
    return records.value
      .filter((row) => row.date === date)
      // oxlint-disable-next-line unicorn/no-array-sort -- filter 已产生新数组，不会改动 state
      .sort((left, right) => right.time.localeCompare(left.time))
  }

  const recordDates = computed(() => new Set(records.value.map((row) => row.date)))

  function findTaskById(id: string) {
    return tasks.value.find((row) => row.id === id) ?? null
  }

  function findSupplyById(id: string) {
    return supplies.value.find((row) => row.id === id) ?? null
  }

  return {
    tasks,
    supplies,
    recordDates,
    recordsOf,
    setTasks,
    setSupplies,
    setRecords,
    upsertTask,
    upsertSupply,
    findTaskById,
    findSupplyById,
  }
})
