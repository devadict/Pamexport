import type { FrozenSpecies } from '../models/enums.js'

/** Montant dû sur une période : voir `./billing.js` (`computeStorageCharge`). */

/** MRU/kg/semaine — congélation (hors 15 premiers jours). */
export const FROZEN_RATE_MRU_PER_KG_WEEK: Record<FrozenSpecies, number> = {
  POULPE: 14,
  CALAMAR: 12,
  AUTRES: 0.8,
}

/** MRU/kg/semaine — stockage (dès la 1ʳᵉ semaine, pas de jours gratuits). */
export const STORAGE_RATE_MRU_PER_KG_WEEK = 0.5

export const CONGELATION_FREE_DAYS = 15
export const DAYS_PER_BILLING_WEEK = 7

/** Tarif congélation à la sortie : uniquement `frozenSpecies` (AUTRES = tarif autres, sans regarder `productName`). */
export function frozenRateMruPerKgWeek(species: FrozenSpecies): number {
  return FROZEN_RATE_MRU_PER_KG_WEEK[species]
}
