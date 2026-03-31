import type { AccountingDirection } from '../models/enums.js'
import { ACCOUNTING_DIRECTIONS } from '../models/enums.js'
import type { AppModels } from '../models/index.js'
import type { AccountingTransaction } from '../models/AccountingTransaction.js'

export function generateAccountingTransactionRef(): string {
  return `AUTO-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
}

export function parseAccountingDirection(raw: unknown): AccountingDirection | null {
  if (typeof raw !== 'string') return null
  const t = raw.trim()
  const u = t.toUpperCase()
  if (u === 'ENTREE' || u === 'ENTRÉE') return 'ENTREE'
  if (u === 'SORTIE') return 'SORTIE'
  const l = t.toLowerCase()
  if (l === 'entrée' || l === 'entree') return 'ENTREE'
  if (l === 'sortie') return 'SORTIE'
  return null
}

export type CreateAccountingInput = {
  transactionRef?: string
  transactionDate: string
  description?: string | null
  amount: number | string
  recipientNumber?: string | null
  direction: string
  categoryNum: number
  weightKg?: number | string | null
  unitPrice?: number | string | null
}

export type InsertResult =
  | { ok: true; row: AccountingTransaction }
  | { ok: false; error: string }

export async function insertAccountingTransaction(
  models: AppModels,
  b: CreateAccountingInput,
): Promise<InsertResult> {
  let transactionRef =
    typeof b.transactionRef === 'string' ? b.transactionRef.trim() : ''
  if (!transactionRef) {
    transactionRef = generateAccountingTransactionRef()
  }

  const existing = await models.AccountingTransaction.findOne({
    where: { transactionRef },
  })
  if (existing) {
    return { ok: false, error: `Num transaction déjà utilisé : ${transactionRef}` }
  }

  if (typeof b.transactionDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(b.transactionDate)) {
    return { ok: false, error: 'transactionDate invalide (YYYY-MM-DD)' }
  }

  const amountRaw = typeof b.amount === 'string' ? b.amount.replace(',', '.').trim() : b.amount
  const amount = Number(amountRaw)
  if (!(amount > 0) || !Number.isFinite(amount)) {
    return { ok: false, error: 'Montant invalide (nombre > 0)' }
  }

  const direction = parseAccountingDirection(b.direction)
  if (!direction || !ACCOUNTING_DIRECTIONS.includes(direction)) {
    return { ok: false, error: 'Entrée/Sortie invalide' }
  }

  const categoryNum = Number(b.categoryNum)
  if (!Number.isInteger(categoryNum) || categoryNum < 1) {
    return { ok: false, error: 'Num Catégorie invalide' }
  }

  const cat = await models.AccountingCategory.findByPk(categoryNum)
  if (!cat) {
    return { ok: false, error: `Catégorie n°${categoryNum} inconnue` }
  }

  const description =
    typeof b.description === 'string' && b.description.trim() ? b.description.trim() : null
  const recipientNumber =
    typeof b.recipientNumber === 'string' && b.recipientNumber.trim()
      ? b.recipientNumber.trim()
      : null

  let weightKg: string | null = null
  if (b.weightKg != null && b.weightKg !== '') {
    const w =
      typeof b.weightKg === 'string' ? Number(b.weightKg.replace(',', '.')) : Number(b.weightKg)
    if (!Number.isFinite(w) || !(w >= 0)) {
      return { ok: false, error: 'Poids invalide' }
    }
    weightKg = String(w)
  }

  let unitPrice: string | null = null
  if (b.unitPrice != null && b.unitPrice !== '') {
    const p =
      typeof b.unitPrice === 'string' ? Number(b.unitPrice.replace(',', '.')) : Number(b.unitPrice)
    if (!Number.isFinite(p) || !(p >= 0)) {
      return { ok: false, error: 'PU invalide' }
    }
    unitPrice = String(p)
  }

  const row = await models.AccountingTransaction.create({
    transactionRef,
    transactionDate: b.transactionDate,
    description,
    amount: String(Math.round(amount * 100) / 100),
    recipientNumber,
    direction,
    categoryNum,
    categoryLabel: cat.name,
    weightKg,
    unitPrice,
  })

  return { ok: true, row }
}
