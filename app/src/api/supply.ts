import type { SupplyDraft, TempoSupply } from '@/types/supply'
import type { TempoRecord } from '@/types/record'
import { http } from '@/utils/request'

export const getSupplies = () => http.get<TempoSupply[]>('/app/supplies')
export const getSupply = (id: string) => http.get<TempoSupply>(`/app/supplies/${id}`)
export const createSupply = (draft: SupplyDraft) =>
  http.post<TempoSupply>('/app/supplies', { ...draft })
export const pauseSupply = (id: string, paused: boolean) =>
  http.post<TempoSupply>(`/app/supplies/${id}/${paused ? 'pause' : 'resume'}`)
export type SupplyAction = 'replace' | 'purchase' | 'open' | 'finish' | 'discard' | 'note'
export const logSupply = (id: string, kind: SupplyAction, amount?: number, channel?: string) =>
  http.post<TempoSupply>(`/app/supplies/${id}/logs`, { kind, amount, channel })
export const getSupplyLogs = (start: string, end: string) =>
  http.get<TempoRecord[]>('/app/supply-logs', { data: { start, end } })
