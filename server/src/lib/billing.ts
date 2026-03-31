import type { FrozenSpecies, ServiceType } from '../models/enums.js'
import {
  CONGELATION_FREE_DAYS,
  DAYS_PER_BILLING_WEEK,
  STORAGE_RATE_MRU_PER_KG_WEEK,
  frozenRateMruPerKgWeek,
} from './pricing.js'

export type ComputeStorageChargeInput = {
  serviceType: ServiceType
  frozenSpecies: FrozenSpecies | null
  weightKg: number
  /** DATEONLY YYYY-MM-DD (jour calendaire 1 = entrée) */
  entryDate: string
  exitDate: string
}

export type StorageChargeBreakdown = {
  serviceType: ServiceType
  storageDaysInclusive: number
  billableWeeks: number
  rateMruPerKgWeek: number
  weightKg: number
  /** MRU arrondi à 2 décimales */
  totalMru: number
}

function parseDateOnlyUtc(dateStr: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr)
  if (!m) {
    throw new Error(`Invalid date (expected YYYY-MM-DD): ${dateStr}`)
  }
  const y = Number(m[1])
  const mo = Number(m[2])
  const d = Number(m[3])
  return new Date(Date.UTC(y, mo - 1, d))
}

/** Nombre de jours calendaires inclus entre deux DATEONLY (entrée et sortie compris). */
export function calendarDaysInclusive(entryDate: string, exitDate: string): number {
  const start = parseDateOnlyUtc(entryDate)
  const end = parseDateOnlyUtc(exitDate)
  if (end.getTime() < start.getTime()) {
    throw new Error('exitDate must be on or after entryDate')
  }
  const diffMs = end.getTime() - start.getTime()
  return Math.floor(diffMs / 86_400_000) + 1
}

/**
 * Semaines facturables — congélation : jours 1–15 gratuits, puis blocs 16–22, 23–29, …
 * Toute semaine touchée par la période est comptée en entier.
 */
export function billableWeeksCongelation(storageDaysInclusive: number): number {
  if (storageDaysInclusive <= CONGELATION_FREE_DAYS) {
    return 0
  }
  return Math.floor((storageDaysInclusive - CONGELATION_FREE_DAYS - 1) / DAYS_PER_BILLING_WEEK) + 1
}

/**
 * Semaines facturables — stockage : dès le jour 1, blocs 1–7, 8–14, …
 */
export function billableWeeksStockage(storageDaysInclusive: number): number {
  if (storageDaysInclusive < 1) {
    return 0
  }
  return Math.floor((storageDaysInclusive - 1) / DAYS_PER_BILLING_WEEK) + 1
}

/**
 * Montant dû pour une entrée jusqu’à une date de sortie (règles métier actuelles).
 * CONGELATION exige `frozenSpecies` ; STOCKAGE utilise 0,5 MRU/kg/semaine (ignore l’espèce).
 */
export function computeStorageCharge(input: ComputeStorageChargeInput): StorageChargeBreakdown {
  const { serviceType, frozenSpecies, weightKg, entryDate, exitDate } = input

  if (!(weightKg > 0) || !Number.isFinite(weightKg)) {
    throw new Error('weightKg must be a positive number')
  }

  const storageDaysInclusive = calendarDaysInclusive(entryDate, exitDate)

  let billableWeeks: number
  let rateMruPerKgWeek: number

  if (serviceType === 'CONGELATION') {
    if (frozenSpecies == null) {
      throw new Error('frozenSpecies is required for CONGELATION')
    }
    billableWeeks = billableWeeksCongelation(storageDaysInclusive)
    rateMruPerKgWeek = frozenRateMruPerKgWeek(frozenSpecies)
  } else {
    billableWeeks = billableWeeksStockage(storageDaysInclusive)
    rateMruPerKgWeek = STORAGE_RATE_MRU_PER_KG_WEEK
  }

  const rawTotal = weightKg * rateMruPerKgWeek * billableWeeks
  const totalMru = Math.round(rawTotal * 100) / 100

  return {
    serviceType,
    storageDaysInclusive,
    billableWeeks,
    rateMruPerKgWeek,
    weightKg,
    totalMru,
  }
}
