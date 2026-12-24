import type { TempoRecord } from '@/types/record'
import type { SupplyDraft, TempoSupply } from '@/types/supply'
import { request } from '@/utils/request'

export type SupplyAction = 'replace' | 'purchase' | 'open' | 'finish' | 'discard' | 'note'

export const getSupplies = () => {
  return request.get<TempoSupply[]>('/app/supplies')
}

export const getSupply = (id: string) => {
  return request.get<TempoSupply>(`/app/supplies/${id}`)
}

export const createSupply = (draft: SupplyDraft) => {
  return request.post<TempoSupply>('/app/supplies', draft)
}

export const pauseSupply = ({ id, paused }: { id: string; paused: boolean }) => {
  return request.post<TempoSupply>(`/app/supplies/${id}/${paused ? 'pause' : 'resume'}`)
}

export const logSupply = ({
  id,
  kind,
  amount,
  channel,
}: {
  id: string
  kind: SupplyAction
  amount?: number
  channel?: string
}) => {
  return request.post<TempoSupply>(`/app/supplies/${id}/logs`, { kind, amount, channel })
}

export const getSupplyLogs = (data: { start: string; end: string }) => {
  return request.get<TempoRecord[]>('/app/supply-logs', { params: data })
}
