import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import { getTask, getTaskLogs, getTasks, logTask, pauseTask } from '@/api/task'
import { getSupply, getSupplyLogs, getSupplies, logSupply, pauseSupply, type SupplyAction } from '@/api/supply'
import type { Field } from '@/types/field'
import type { TempoTask } from '@/types/task'
import type { TempoSupply } from '@/types/supply'
import type { TempoRecord } from '@/types/record'

export const useTodayStore = defineStore('today', () => {
  const tasks = ref<TempoTask[]>([])
  const supplies = ref<TempoSupply[]>([])
  const records = ref<TempoRecord[]>([])

  function upsertTask(task: TempoTask) {
    const index = tasks.value.findIndex((row) => row.id === task.id)
    if (index < 0) tasks.value.unshift(task)
    else tasks.value[index] = task
    return task
  }

  function upsertSupply(supply: TempoSupply) {
    const index = supplies.value.findIndex((row) => row.id === supply.id)
    if (index < 0) supplies.value.unshift(supply)
    else supplies.value[index] = supply
    return supply
  }

  /** 首页与清单页共用：一次拉齐任务和物件两份清单 */
  async function refreshAll() {
    const [taskRows, supplyRows] = await Promise.all([getTasks(), getSupplies()])
    tasks.value = taskRows
    supplies.value = supplyRows
  }

  async function loadTask(id: string) {
    return upsertTask(await getTask(id))
  }

  async function loadSupply(id: string) {
    return upsertSupply(await getSupply(id))
  }

  async function loadRecords(start: string, end: string) {
    const [taskRows, supplyRows] = await Promise.all([getTaskLogs(start, end), getSupplyLogs(start, end)])
    records.value = [
      ...records.value.filter((row) => row.date < start || row.date > end),
      ...taskRows, ...supplyRows,
    ]
  }

  function recordsOf(date: string) {
    return records.value.filter((row) => row.date === date).sort((a, b) => b.time.localeCompare(a.time))
  }

  const recordDates = computed(() => new Set(records.value.map((row) => row.date)))

  async function finish(task: TempoTask, valueDelta = 1, fields: Field[] = []) {
    return upsertTask(await logTask(task.id, 'done', fields, valueDelta))
  }
  async function skip(task: TempoTask) {
    return upsertTask(await logTask(task.id, 'skipped'))
  }
  async function togglePause(task: TempoTask) {
    return upsertTask(await pauseTask(task.id, !task.paused))
  }
  async function actOnSupply(supply: TempoSupply, kind: SupplyAction, amount?: number, channel?: string) {
    return upsertSupply(await logSupply(supply.id, kind, amount, channel))
  }
  async function toggleSupplyPause(supply: TempoSupply) {
    return upsertSupply(await pauseSupply(supply.id, !supply.paused))
  }
  function findTaskById(id: string) {
    return tasks.value.find((row) => row.id === id) ?? null
  }
  function findSupplyById(id: string) {
    return supplies.value.find((row) => row.id === id) ?? null
  }
  return {
    tasks, supplies, recordDates, recordsOf, refreshAll, loadTask, loadSupply, loadRecords,
    upsertTask, upsertSupply, finish, skip, togglePause, actOnSupply, toggleSupplyPause,
    findTaskById, findSupplyById,
  }
})
