/** Types alignés sur les réponses JSON du serveur. */

export type ServiceType = 'CONGELATION' | 'STOCKAGE'
export type FrozenSpecies = 'POULPE' | 'CALAMAR' | 'AUTRES'

export type ClientBrief = {
  id: number
  name: string
  email: string | null
  phone: string | null
}

export type ChamberBrief = {
  id: number
  code: string
}

export type TunnelWithChamber = {
  id: number
  code: string
  chamberId: number
  chamber?: ChamberBrief
}

export type StorageEntryRow = {
  id: number
  clientId: number
  tunnelId: number
  serviceType: ServiceType
  frozenSpecies: FrozenSpecies | null
  entryDate: string
  entryTime: string
  exitDate: string | null
  productName: string
  weightKg: string
  cartonCount: number
  /** Cartons encore en chambre (décrémenté à chaque facture validée). */
  remainingCartonCount: number
  /**
   * Poids moyen par carton (kg), dérivé de la pesée : weightKg / cartonCount.
   * Fourni par l’API ; peut être recalculé côté client si absent.
   */
  weightKgPerCarton?: string
  /**
   * Kg encore en chambre (estimé) : weightKgPerCarton × remainingCartonCount.
   */
  remainingWeightKg?: string
  pointerName: string
  createdAt?: string
  updatedAt?: string
  client?: ClientBrief
  tunnel?: TunnelWithChamber
}

export type StorageChargeBreakdown = {
  serviceType: ServiceType
  storageDaysInclusive: number
  billableWeeks: number
  rateMruPerKgWeek: number
  weightKg: number
  totalMru: number
}

export type InvoiceStatus = 'DRAFT' | 'VALIDATED'

export type InvoiceLineRow = {
  id: number
  invoiceId: number
  storageEntryId: number
  cartonCountOut: number
  billedWeightKg: string
  totalMru: string | null
  chargeBreakdown: StorageChargeBreakdown | null
  storageEntry?: Pick<
    StorageEntryRow,
    | 'id'
    | 'productName'
    | 'frozenSpecies'
    | 'serviceType'
    | 'entryDate'
    | 'weightKg'
    | 'cartonCount'
    | 'remainingCartonCount'
    | 'weightKgPerCarton'
    | 'remainingWeightKg'
    | 'exitDate'
  >
}

export type InvoiceRow = {
  id: number
  clientId: number
  status: InvoiceStatus
  invoiceDate: string
  invoiceNumber: string | null
  totalMru: string | null
  client?: ClientBrief
  lines?: InvoiceLineRow[]
}
