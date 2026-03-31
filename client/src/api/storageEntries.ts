import { apiDelete, apiGet, apiPost } from './http.js'
import type { FrozenSpecies, ServiceType, StorageChargeBreakdown, StorageEntryRow } from '../types/models.js'

export type ListStorageEntriesParams = {
  clientId?: number
  active?: boolean
  /** Lots facturables : encore en chambre et cartons restants &gt; 0. */
  pickable?: boolean
  serviceType?: ServiceType
}

export async function listStorageEntries(
  params?: ListStorageEntriesParams,
): Promise<StorageEntryRow[]> {
  const q = new URLSearchParams()
  if (params?.clientId != null) q.set('clientId', String(params.clientId))
  if (params?.active === true) q.set('active', 'true')
  if (params?.active === false) q.set('active', 'false')
  if (params?.pickable === true) q.set('pickable', 'true')
  if (params?.serviceType) q.set('serviceType', params.serviceType)
  const qs = q.toString()
  const path = qs ? `/api/storage-entries?${qs}` : '/api/storage-entries'
  return apiGet<StorageEntryRow[]>(path)
}

export type QuoteBody = {
  serviceType: ServiceType
  frozenSpecies?: FrozenSpecies | null
  weightKg: number
  entryDate: string
  exitDate: string
}

export function quoteStorageCharge(body: QuoteBody): Promise<StorageChargeBreakdown> {
  return apiPost<StorageChargeBreakdown>('/api/storage-entries/quote', body)
}

export type CreateStorageEntryBody = {
  clientId: number
  tunnelId: number
  serviceType: ServiceType
  frozenSpecies?: FrozenSpecies | null
  entryDate: string
  entryTime: string
  exitDate?: string | null
  productName: string
  weightKg: string | number
  cartonCount: number
  pointerName: string
}

export function createStorageEntry(body: CreateStorageEntryBody): Promise<StorageEntryRow> {
  return apiPost<StorageEntryRow>('/api/storage-entries', body)
}

export function deleteStorageEntry(id: number): Promise<void> {
  return apiDelete(`/api/storage-entries/${id}`)
}
