import { apiDelete, apiGet, apiPost } from './http.js'
import type { FrozenSpecies, InvoiceRow, StorageChargeBreakdown } from '../types/models.js'

export type CreateInvoiceLineInput = {
  storageEntryId: number
  cartonCountOut: number
  billedWeightKg: number | string
}

export type CreateInvoiceBody = {
  clientId: number
  invoiceDate: string
  lines: CreateInvoiceLineInput[]
}

export function listInvoices(): Promise<InvoiceRow[]> {
  return apiGet<InvoiceRow[]>('/api/invoices')
}

export function getInvoice(id: number): Promise<InvoiceRow> {
  return apiGet<InvoiceRow>(`/api/invoices/${id}`)
}

export function createInvoice(body: CreateInvoiceBody): Promise<InvoiceRow> {
  return apiPost<InvoiceRow>('/api/invoices', body)
}

export function validateInvoice(id: number): Promise<InvoiceRow> {
  return apiPost<InvoiceRow>(`/api/invoices/${id}/validate`, {})
}

export function deleteInvoiceDraft(id: number): Promise<void> {
  return apiDelete(`/api/invoices/${id}`)
}

export type FifoCongelationInvoiceBody = {
  clientId: number
  invoiceDate: string
  frozenSpecies: FrozenSpecies
  cartonCountOut: number
  billedWeightKg: number | string
}

export type FifoPreviewLine = {
  storageEntryId: number
  cartonCountOut: number
  billedWeightKg: string
  productName: string
  entryDate: string
  breakdown: StorageChargeBreakdown
}

export type FifoPreviewResponse = {
  lines: FifoPreviewLine[]
  totalMru: number
}

export function previewInvoiceFifoCongelation(body: FifoCongelationInvoiceBody): Promise<FifoPreviewResponse> {
  return apiPost<FifoPreviewResponse>('/api/invoices/fifo-congelation/preview', body)
}

export function createInvoiceFifoCongelation(body: FifoCongelationInvoiceBody): Promise<InvoiceRow> {
  return apiPost<InvoiceRow>('/api/invoices/fifo-congelation', body)
}
