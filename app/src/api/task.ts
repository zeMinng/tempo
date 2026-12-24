import type { Field } from '@/types/field'
import type { TempoRecord } from '@/types/record'
import type { TaskDraft, TempoTask } from '@/types/task'
import { request } from '@/utils/request'

export const getTasks = () => {
  return request.get<TempoTask[]>('/app/tasks')
}

export const getTask = (id: string) => {
  return request.get<TempoTask>(`/app/tasks/${id}`)
}

export const createTask = (draft: TaskDraft) => {
  return request.post<TempoTask>('/app/tasks', draft)
}

export const updateTask = ({ id, draft }: { id: string; draft: TaskDraft }) => {
  return request.put<TempoTask>(`/app/tasks/${id}`, draft)
}

export const deleteTask = (id: string) => {
  return request.delete<void>(`/app/tasks/${id}`)
}

export const pauseTask = ({ id, paused }: { id: string; paused: boolean }) => {
  return request.post<TempoTask>(`/app/tasks/${id}/${paused ? 'pause' : 'resume'}`)
}

export const logTask = ({
  id,
  kind,
  fields = [],
  valueDelta = 1,
}: {
  id: string
  kind: 'done' | 'skipped'
  fields?: Field[]
  valueDelta?: number
}) => {
  const requestId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
  return request.post<TempoTask>(`/app/tasks/${id}/logs`, { kind, fields, valueDelta, requestId })
}

export const getTaskLogs = (data: { start: string; end: string }) => {
  return request.get<TempoRecord[]>('/app/task-logs', { params: data })
}
