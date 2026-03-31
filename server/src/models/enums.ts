/** Prestation : congélation (15 j gratuits puis semaines 16–22…) ou stockage (0,5 MRU/kg/semaine dès jour 1). */
export const SERVICE_TYPES = ['CONGELATION', 'STOCKAGE'] as const
export type ServiceType = (typeof SERVICE_TYPES)[number]

/** Catégorie tarifaire congélation (MRU/kg/semaine) ; null si service = STOCKAGE. */
export const FROZEN_SPECIES = ['POULPE', 'CALAMAR', 'AUTRES'] as const
export type FrozenSpecies = (typeof FROZEN_SPECIES)[number]

/** Libellés affichage ; le tarif à la sortie utilise la clé (FrozenSpecies), pas ce texte. */
export const FROZEN_SPECIES_LABELS: Record<FrozenSpecies, string> = {
  POULPE: 'Poulpe',
  CALAMAR: 'Calamar',
  AUTRES: 'Autres',
}

export const INVOICE_STATUSES = ['DRAFT', 'VALIDATED'] as const
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number]

export const ACCOUNTING_DIRECTIONS = ['ENTREE', 'SORTIE'] as const
export type AccountingDirection = (typeof ACCOUNTING_DIRECTIONS)[number]
