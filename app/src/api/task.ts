import type { Field } from '@/types/field'
import type { TaskDraft, TempoTask } from '@/types/task'
import type { TempoRecord } from '@/types/record'
import { http } from '@/utils/request'

export const getTasks = () => http.get<TempoTask[]>('/app/tasks')
export const getTask = (id: string) => http.get<TempoTask>(`/app/tasks/${id}`)
export const createTask = (draft: TaskDraft) => http.post<TempoTask>('/app/tasks', { ...draft })
export const updateTask = (id: string, draft: TaskDraft) =>
  http.put<TempoTask>(`/app/tasks/${id}`, { ...draft })
export const deleteTask = (id: string) => http.delete<void>(`/app/tasks/${id}`)
export const pauseTask = (id: string, paused: boolean) =>
  http.post<TempoTask>(`/app/tasks/${id}/${paused ? 'pause' : 'resume'}`)
export function logTask(id: string, kind: 'done' | 'skipped', fields: Field[] = [], valueDelta = 1) {
  const requestId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
  return http.post<TempoTask>(`/app/tasks/${id}/logs`, { kind, fields, valueDelta, requestId })
}
export const getTaskLogs = (start: string, end: string) =>
  http.get<TempoRecord[]>('/app/task-logs', { data: { start, end } })
