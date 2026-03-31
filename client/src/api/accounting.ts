import { apiGet, apiPost } from './http.js'

export type AccountingDirection = 'ENTREE' | 'SORTIE'

export type AccountingCategoryRow = {
  num: number
  name: string
}

export type AccountingTransactionRow = {
  id: number
  transactionRef: string
  transactionDate: string
  description: string | null
  amount: string
  recipientNumber: string | null
  direction: AccountingDirection
  categoryNum: number
  categoryLabel: string
  weightKg: string | null
  unitPrice: string | null
  createdAt?: string
  updatedAt?: string
}

export function listAccountingCategories(): Promise<AccountingCategoryRow[]> {
  return apiGet<AccountingCategoryRow[]>('/api/accounting/categories')
}

export function listAccountingTransactions(params?: {
  from?: string
  to?: string
}): Promise<AccountingTransactionRow[]> {
  const q = new URLSearchParams()
  if (params?.from) q.set('from', params.from)
  if (params?.to) q.set('to', params.to)
  const s = q.toString()
  return apiGet<AccountingTransactionRow[]>(
    `/api/accounting/transactions${s ? `?${s}` : ''}`,
  )
}

export function createAccountingTransaction(body: {
  transactionRef?: string
  transactionDate: string
  description?: string | null
  amount: number | string
  recipientNumber?: string | null
  direction: string
  categoryNum: number
  weightKg?: number | string | null
  unitPrice?: number | string | null
}): Promise<AccountingTransactionRow> {
  return apiPost<AccountingTransactionRow>('/api/accounting/transactions', body)
}

export type OcrParsedLine = {
  transactionDate: string
  description: string
  amount: number
  direction: AccountingDirection
  confidence: 'low' | 'medium' | 'high'
  categoryNum?: number | null
  recipientNumber?: string | null
  transactionRef?: string | null
}

export type OcrPreviewResponse = {
  lines: OcrParsedLine[]
  /** bpm = Banque Populaire Mauritanie (blocs Trs id + MRU) */
  format?: 'bpm' | 'classic'
  rawTextPreview?: string
  hint?: string
}

/** Capture relevé (JPEG / PNG / WebP). L’OCR peut prendre 15–60 s. */
export async function postAccountingOcrPreview(file: File): Promise<OcrPreviewResponse> {
  const fd = new FormData()
  fd.append('file', file)
  const res = await fetch('/api/accounting/import/ocr-preview', {
    method: 'POST',
    body: fd,
  })
  const data = (await res.json().catch(() => ({}))) as { error?: string } & Partial<OcrPreviewResponse>
  if (!res.ok) {
    throw new Error(typeof data.error === 'string' ? data.error : res.statusText)
  }
  return data as OcrPreviewResponse
}

export type BatchCreateAccountingResponse = {
  createdCount: number
  errorCount: number
  created: AccountingTransactionRow[]
  errors: { index: number; error: string }[]
}

export function batchCreateAccountingTransactions(
  lines: {
    transactionRef?: string
    transactionDate: string
    description?: string | null
    amount: number | string
    recipientNumber?: string | null
    direction: string
    categoryNum: number
    weightKg?: number | string | null
    unitPrice?: number | string | null
  }[],
): Promise<BatchCreateAccountingResponse> {
  return apiPost<BatchCreateAccountingResponse>('/api/accounting/transactions/batch', { lines })
}
