<script setup lang="ts">
import { computed, onMounted, ref, watch, watchEffect } from 'vue'
import { useRouter } from 'vue-router'
import { createClient, listClients } from '../api/clients.js'
import type { ClientRow } from '../api/clients.js'
import {
  createInvoice,
  createInvoiceFifoCongelation,
  deleteInvoiceDraft,
  previewInvoiceFifoCongelation,
  validateInvoice,
  type FifoPreviewResponse,
} from '../api/invoices.js'
import { listStorageEntries, quoteStorageCharge } from '../api/storageEntries.js'
import { tunnelLabel, type TunnelListItem } from '../api/tunnels.js'
import type { FrozenSpecies, ServiceType, StorageChargeBreakdown, StorageEntryRow } from '../types/models.js'

const router = useRouter()

const clients = ref<ClientRow[]>([])
const pickableEntries = ref<StorageEntryRow[]>([])
const loadError = ref<string | null>(null)
const loadingMeta = ref(true)
const loadingPickable = ref(false)

const clientId = ref<number | null>(null)
const invoiceDate = ref(todayIso())

/** Assistant : client → prestation → produit/lots → quantités */
type BillingMode = 'FIFO_CONGELATION' | 'MANUAL_STOCKAGE'
const step = ref(1)
const billingMode = ref<BillingMode | null>(null)

/** --- FIFO congélation (principal) --- */
const fifoFrozenSpecies = ref<FrozenSpecies>('AUTRES')
const fifoCartonCountOut = ref(1)
const fifoTotalKg = ref('')
const fifoPreview = ref<FifoPreviewResponse | null>(null)
const fifoPreviewLoading = ref(false)
const fifoPreviewError = ref<string | null>(null)

/** --- Saisie manuelle --- */
type DraftLine = {
  storageEntryId: number | null
  cartonCountOut: number
  billedWeightKg: string
}

const lines = ref<DraftLine[]>([{ storageEntryId: null, cartonCountOut: 1, billedWeightKg: '' }])
const breakdowns = ref<(StorageChargeBreakdown | null)[]>([])
const breakdownLoading = ref(false)
const breakdownError = ref<string | null>(null)

const submitting = ref(false)
const submitError = ref<string | null>(null)
const snackbar = ref(false)
const snackbarText = ref('')

const newClientDialog = ref(false)
const newClientName = ref('')
const creatingClient = ref(false)
const newClientError = ref<string | null>(null)

/** Aperçu facture avant validation définitive */
type InvoicePreviewLineRow = {
  lotId: number
  productName: string
  entryDate: string
  detail: string
  cartons: number
  kg: string
  mru: number
}

const invoicePreviewDialog = ref(false)
const previewKind = ref<'fifo' | 'manual' | null>(null)
const previewRows = ref<InvoicePreviewLineRow[]>([])
const previewTotalMru = ref(0)
const previewSubtitle = ref('')

const fifoSpeciesItems = [
  { title: 'Poulpe', value: 'POULPE' as const },
  { title: 'Calamar', value: 'CALAMAR' as const },
  { title: 'Autres', value: 'AUTRES' as const },
]

const SPECIES_ORDER: FrozenSpecies[] = ['POULPE', 'CALAMAR', 'AUTRES']

/** Espèces présentes dans le stock congélation facturable du client (étape 3 FIFO). */
const fifoSpeciesItemsForClient = computed(() => {
  const seen = new Set<FrozenSpecies>()
  for (const e of pickableEntries.value) {
    if (e.serviceType === 'CONGELATION' && e.frozenSpecies != null) {
      seen.add(e.frozenSpecies)
    }
  }
  return SPECIES_ORDER.filter((s) => seen.has(s)).map((value) => ({
    title: fifoSpeciesItems.find((x) => x.value === value)!.title,
    value,
  }))
})

function fifoSpeciesTitle(s: FrozenSpecies): string {
  return fifoSpeciesItems.find((x) => x.value === s)?.title ?? s
}

function todayIso(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function entryLabel(e: StorageEntryRow): string {
  const loc = e.tunnel ? tunnelLabel(e.tunnel as TunnelListItem) : '—'
  const rem = e.remainingCartonCount ?? e.cartonCount
  const kgRest =
    e.remainingWeightKg != null && e.remainingWeightKg !== ''
      ? ` · ${e.remainingWeightKg} kg rest.`
      : ''
  return `#${e.id} · ${e.productName} · ${rem}/${e.cartonCount} ctn${kgRest} · ${loc}`
}

const clientItems = computed(() =>
  clients.value.map((c) => ({ title: c.name, value: c.id })),
)

const selectedClientName = computed(() => {
  if (clientId.value == null) return ''
  return clients.value.find((c) => c.id === clientId.value)?.name ?? ''
})

const isManualBilling = computed(() => billingMode.value === 'MANUAL_STOCKAGE')

const stepSubtitle = computed(() => {
  if (step.value === 1) return 'Client et date de facture / sortie'
  if (step.value === 2) return 'Congélation ou stockage'
  if (step.value === 3) {
    if (billingMode.value === 'FIFO_CONGELATION') return 'Espèce (produit)'
    return 'Lots à inclure sur la facture'
  }
  return 'Cartons, poids et aperçu'
})

const canAdvanceStep1 = computed(
  () => clientId.value != null && /^\d{4}-\d{2}-\d{2}$/.test(invoiceDate.value),
)

const pickableFilteredCount = computed(() => {
  if (billingMode.value === 'MANUAL_STOCKAGE') {
    return pickableEntries.value.filter((e) => e.serviceType === 'STOCKAGE').length
  }
  return 0
})

/** Lots congélation encore facturables pour le client (pour l’étape espèce FIFO). */
const pickableCongelationSpeciesCount = computed(() => fifoSpeciesItemsForClient.value.length)

const hasPickableCongelation = computed(() => pickableCongelationSpeciesCount.value > 0)

const hasPickableStockage = computed(() =>
  pickableEntries.value.some((e) => e.serviceType === 'STOCKAGE'),
)

const pickableHasInvoiceOptions = computed(
  () => hasPickableCongelation.value || hasPickableStockage.value,
)

const canAdvanceStep3 = computed(() => {
  const mode = billingMode.value
  if (mode === 'FIFO_CONGELATION') {
    if (loadingPickable.value) return false
    const items = fifoSpeciesItemsForClient.value
    if (items.length === 0) return false
    return items.some((i) => i.value === fifoFrozenSpecies.value)
  }
  if (mode === 'MANUAL_STOCKAGE') {
    if (pickableFilteredCount.value === 0) return false
    if (lines.value.length === 0) return false
    const ids = lines.value.map((l) => l.storageEntryId)
    if (ids.some((id) => id == null)) return false
    if (new Set(ids).size !== ids.length) return false
    return true
  }
  return false
})

const canGoNext = computed(() => {
  if (step.value === 1) return canAdvanceStep1.value
  if (step.value === 2) {
    if (loadingPickable.value || clientId.value == null) return false
    return billingMode.value != null
  }
  if (step.value === 3) return canAdvanceStep3.value
  return false
})

function goNextStep() {
  if (!canGoNext.value || step.value >= 4) return
  step.value += 1
}

function goPrevStep() {
  if (step.value <= 1) return
  step.value -= 1
}

function formatDateFr(iso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

function openFifoInvoicePreview() {
  submitError.value = null
  if (fifoSubmitDisabled.value || !fifoPreview.value || fifoPreview.value.lines.length === 0) {
    return
  }
  const speciesLabel = fifoSpeciesTitle(fifoFrozenSpecies.value)
  previewSubtitle.value = `Congélation — sortie FIFO · ${speciesLabel}`
  previewRows.value = fifoPreview.value.lines.map((row) => ({
    lotId: row.storageEntryId,
    productName: row.productName,
    entryDate: row.entryDate,
    detail: `Sem. facturables : ${row.breakdown.billableWeeks} · ${row.breakdown.rateMruPerKgWeek} MRU/kg/sem.`,
    cartons: row.cartonCountOut,
    kg: row.billedWeightKg,
    mru: row.breakdown.totalMru,
  }))
  previewTotalMru.value = fifoPreview.value.totalMru
  previewKind.value = 'fifo'
  invoicePreviewDialog.value = true
}

function openManualInvoicePreview() {
  submitError.value = null
  if (clientId.value == null) {
    submitError.value = 'Choisissez un client'
    return
  }
  const rows: InvoicePreviewLineRow[] = []
  for (let i = 0; i < lines.value.length; i++) {
    const entry = selectedEntry(i)
    const b = breakdowns.value[i]
    const ln = lines.value[i]
    if (!entry || !b || ln.storageEntryId == null) {
      submitError.value = 'Complétez chaque ligne (lot, cartons, kg) et attendez le calcul du tarif.'
      return
    }
    const svc =
      entry.serviceType === 'CONGELATION'
        ? `Congélation · ${entry.frozenSpecies ?? '—'}`
        : 'Stockage'
    rows.push({
      lotId: entry.id,
      productName: entry.productName,
      entryDate: entry.entryDate,
      detail: `${svc} · sem. ${b.billableWeeks} · ${b.rateMruPerKgWeek} MRU/kg/sem.`,
      cartons: ln.cartonCountOut,
      kg: ln.billedWeightKg.trim(),
      mru: b.totalMru,
    })
  }
  if (rows.length === 0 || totalMruPreview.value <= 0) {
    submitError.value = 'Aucune ligne valide ou total MRU nul.'
    return
  }
  previewSubtitle.value = 'Saisie manuelle par lot'
  previewRows.value = rows
  previewTotalMru.value = totalMruPreview.value
  previewKind.value = 'manual'
  invoicePreviewDialog.value = true
}

async function confirmInvoiceAfterPreview() {
  if (previewKind.value === 'fifo') {
    await submitFifoInvoice()
  } else if (previewKind.value === 'manual') {
    await submitManualInvoice()
  }
}

function closeInvoicePreviewDialog() {
  invoicePreviewDialog.value = false
  submitError.value = null
}

const usedEntryIds = computed(() => {
  const s = new Set<number>()
  for (const ln of lines.value) {
    if (ln.storageEntryId != null) s.add(ln.storageEntryId)
  }
  return s
})

function pickableItemsForLine(lineIndex: number) {
  let pool = pickableEntries.value.filter(
    (e) => e.id === lines.value[lineIndex]?.storageEntryId || !usedEntryIds.value.has(e.id),
  )
  const mode = billingMode.value
  if (mode === 'MANUAL_STOCKAGE') {
    pool = pool.filter((e) => e.serviceType === 'STOCKAGE')
  }
  return pool.map((e) => ({ title: entryLabel(e), value: e.id }))
}

function selectedEntry(lineIndex: number): StorageEntryRow | undefined {
  const id = lines.value[lineIndex]?.storageEntryId
  if (id == null) return undefined
  return pickableEntries.value.find((e) => e.id === id)
}

async function loadMeta() {
  loadingMeta.value = true
  loadError.value = null
  try {
    clients.value = await listClients()
  } catch (e) {
    loadError.value = e instanceof Error ? e.message : 'Impossible de charger les clients'
  } finally {
    loadingMeta.value = false
  }
}

async function loadPickable() {
  if (clientId.value == null) {
    pickableEntries.value = []
    return
  }
  loadingPickable.value = true
  try {
    pickableEntries.value = await listStorageEntries({
      clientId: clientId.value,
      pickable: true,
    })
  } catch (e) {
    loadError.value = e instanceof Error ? e.message : 'Impossible de charger les lots'
    pickableEntries.value = []
  } finally {
    loadingPickable.value = false
  }
}

onMounted(loadMeta)

watch(clientId, () => {
  step.value = 1
  billingMode.value = null
  lines.value = [{ storageEntryId: null, cartonCountOut: 1, billedWeightKg: '' }]
  breakdowns.value = []
  fifoPreview.value = null
  fifoPreviewError.value = null
  loadPickable()
})

watch(billingMode, (n, o) => {
  if (n === o) return
  fifoPreview.value = null
  fifoPreviewError.value = null
  if (n === 'FIFO_CONGELATION' || n === 'MANUAL_STOCKAGE') {
    lines.value = [{ storageEntryId: null, cartonCountOut: 1, billedWeightKg: '' }]
    breakdowns.value = []
  }
  if (n === 'FIFO_CONGELATION' && o === 'MANUAL_STOCKAGE') {
    fifoCartonCountOut.value = 1
    fifoTotalKg.value = ''
  }
})

watchEffect(() => {
  if (billingMode.value !== 'FIFO_CONGELATION') return
  const items = fifoSpeciesItemsForClient.value
  if (items.length === 0) return
  if (!items.some((i) => i.value === fifoFrozenSpecies.value)) {
    fifoFrozenSpecies.value = items[0]!.value
  }
})

/** Étape 2 : n’afficher que les modes pour lesquels le client a du stock ; forcer le mode s’il n’y en a qu’un. */
watchEffect(() => {
  if (clientId.value == null || loadingPickable.value) return
  const c = hasPickableCongelation.value
  const s = hasPickableStockage.value
  if (!c && !s) {
    billingMode.value = null
    return
  }
  if (c && !s) {
    billingMode.value = 'FIFO_CONGELATION'
    return
  }
  if (!c && s) {
    billingMode.value = 'MANUAL_STOCKAGE'
    return
  }
  const cur = billingMode.value
  if (cur !== 'FIFO_CONGELATION' && cur !== 'MANUAL_STOCKAGE') {
    billingMode.value = null
  }
})

let fifoPreviewTimer: ReturnType<typeof setTimeout> | null = null
async function runFifoPreview() {
  fifoPreviewError.value = null
  fifoPreview.value = null
  if (clientId.value == null || !/^\d{4}-\d{2}-\d{2}$/.test(invoiceDate.value)) {
    return
  }
  const cc = Number(fifoCartonCountOut.value)
  const kg = Number(fifoTotalKg.value.replace(',', '.'))
  if (!Number.isInteger(cc) || cc < 1 || !(kg > 0) || !Number.isFinite(kg)) {
    return
  }
  fifoPreviewLoading.value = true
  try {
    fifoPreview.value = await previewInvoiceFifoCongelation({
      clientId: clientId.value,
      invoiceDate: invoiceDate.value,
      frozenSpecies: fifoFrozenSpecies.value,
      cartonCountOut: cc,
      billedWeightKg: fifoTotalKg.value.trim().replace(',', '.'),
    })
  } catch (e) {
    fifoPreviewError.value = e instanceof Error ? e.message : 'Aperçu impossible'
    fifoPreview.value = null
  } finally {
    fifoPreviewLoading.value = false
  }
}

watch(
  [clientId, invoiceDate, fifoFrozenSpecies, fifoCartonCountOut, fifoTotalKg],
  () => {
    if (fifoPreviewTimer) clearTimeout(fifoPreviewTimer)
    fifoPreviewTimer = setTimeout(() => {
      void runFifoPreview()
    }, 400)
  },
)

watch(
  [lines, invoiceDate, clientId, pickableEntries],
  async () => {
    breakdownError.value = null
    const n = lines.value.length
    const next: (StorageChargeBreakdown | null)[] = Array(n).fill(null)
    if (clientId.value == null) {
      breakdowns.value = next
      return
    }
    breakdownLoading.value = true
    try {
      for (let i = 0; i < n; i++) {
        const ln = lines.value[i]
        const entry = pickableEntries.value.find((e) => e.id === ln.storageEntryId)
        const w = Number(ln.billedWeightKg.replace(',', '.'))
        if (
          !entry ||
          !(w > 0) ||
          !Number.isFinite(w) ||
          !/^\d{4}-\d{2}-\d{2}$/.test(invoiceDate.value)
        ) {
          next[i] = null
          continue
        }
        let frozenSpecies: FrozenSpecies | null = entry.frozenSpecies
        const serviceType: ServiceType = entry.serviceType
        if (serviceType === 'STOCKAGE') frozenSpecies = null
        try {
          next[i] = await quoteStorageCharge({
            serviceType,
            frozenSpecies,
            weightKg: w,
            entryDate: entry.entryDate,
            exitDate: invoiceDate.value,
          })
        } catch {
          next[i] = null
        }
      }
      breakdowns.value = next
    } finally {
      breakdownLoading.value = false
    }
  },
  { deep: true },
)

function addLine() {
  lines.value.push({ storageEntryId: null, cartonCountOut: 1, billedWeightKg: '' })
}

function removeLine(i: number) {
  if (lines.value.length <= 1) return
  lines.value.splice(i, 1)
}

const totalMruPreview = computed(() => {
  let t = 0
  for (const b of breakdowns.value) {
    if (b) t += b.totalMru
  }
  return Math.round(t * 100) / 100
})

async function submitNewClient() {
  newClientError.value = null
  const name = newClientName.value.trim()
  if (!name) {
    newClientError.value = 'Nom requis'
    return
  }
  creatingClient.value = true
  try {
    const row = await createClient({ name })
    clients.value = [...clients.value, row].sort((a, b) => a.name.localeCompare(b.name))
    clientId.value = row.id
    newClientDialog.value = false
    newClientName.value = ''
    snackbarText.value = 'Client créé'
    snackbar.value = true
  } catch (e) {
    newClientError.value = e instanceof Error ? e.message : 'Erreur'
  } finally {
    creatingClient.value = false
  }
}

async function submitFifoInvoice() {
  submitError.value = null
  if (clientId.value == null) {
    submitError.value = 'Choisissez un client'
    return
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(invoiceDate.value)) {
    submitError.value = 'Date de facture invalide'
    return
  }
  const cc = Number(fifoCartonCountOut.value)
  const kgStr = fifoTotalKg.value.trim().replace(',', '.')
  const kg = Number(kgStr)
  if (!Number.isInteger(cc) || cc < 1) {
    submitError.value = 'Nombre de cartons sortis invalide'
    return
  }
  if (!(kg > 0) || !Number.isFinite(kg)) {
    submitError.value = 'Poids total facturé (kg) requis'
    return
  }

  submitting.value = true
  let draftId: number | null = null
  try {
    const draft = await createInvoiceFifoCongelation({
      clientId: clientId.value,
      invoiceDate: invoiceDate.value,
      frozenSpecies: fifoFrozenSpecies.value,
      cartonCountOut: cc,
      billedWeightKg: kgStr,
    })
    draftId = draft.id
    const validated = await validateInvoice(draft.id)
    snackbarText.value = `Facture ${validated.invoiceNumber ?? '#' + validated.id} validée — ${validated.totalMru} MRU`
    snackbar.value = true
    invoicePreviewDialog.value = false
    previewKind.value = null
    await router.push({ name: 'logistique-stock' })
  } catch (e) {
    submitError.value = e instanceof Error ? e.message : 'Enregistrement impossible'
    if (draftId != null) {
      try {
        await deleteInvoiceDraft(draftId)
      } catch {
        /* brouillon laissé si suppression impossible */
      }
    }
  } finally {
    submitting.value = false
  }
}

async function submitManualInvoice() {
  submitError.value = null
  if (clientId.value == null) {
    submitError.value = 'Choisissez un client'
    return
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(invoiceDate.value)) {
    submitError.value = 'Date de facture invalide'
    return
  }
  const payloadLines: { storageEntryId: number; cartonCountOut: number; billedWeightKg: string }[] = []
  const seenLots = new Set<number>()
  for (let i = 0; i < lines.value.length; i++) {
    const ln = lines.value[i]
    const entry = selectedEntry(i)
    if (ln.storageEntryId == null || !entry) {
      submitError.value = 'Chaque ligne doit avoir un lot sélectionné'
      return
    }
    if (seenLots.has(ln.storageEntryId)) {
      submitError.value =
        'Un même lot ne peut apparaître qu’une fois par facture (fusionnez les quantités sur une ligne).'
      return
    }
    seenLots.add(ln.storageEntryId)
    if (!Number.isInteger(ln.cartonCountOut) || ln.cartonCountOut < 1) {
      submitError.value = 'Nombre de cartons sortis invalide'
      return
    }
    const rem = entry.remainingCartonCount ?? entry.cartonCount
    if (ln.cartonCountOut > rem) {
      submitError.value = `Ligne ${i + 1} : pas assez de cartons (restant ${rem})`
      return
    }
    const wStr = ln.billedWeightKg.trim().replace(',', '.')
    const w = Number(wStr)
    if (!(w > 0) || !Number.isFinite(w)) {
      submitError.value = `Ligne ${i + 1} : poids facturé (kg) requis`
      return
    }
    payloadLines.push({
      storageEntryId: ln.storageEntryId,
      cartonCountOut: ln.cartonCountOut,
      billedWeightKg: wStr,
    })
  }

  submitting.value = true
  let draftId: number | null = null
  try {
    const draft = await createInvoice({
      clientId: clientId.value,
      invoiceDate: invoiceDate.value,
      lines: payloadLines,
    })
    draftId = draft.id
    const validated = await validateInvoice(draft.id)
    snackbarText.value = `Facture ${validated.invoiceNumber ?? '#' + validated.id} validée — ${validated.totalMru} MRU`
    snackbar.value = true
    invoicePreviewDialog.value = false
    previewKind.value = null
    await router.push({ name: 'logistique-stock' })
  } catch (e) {
    submitError.value = e instanceof Error ? e.message : 'Enregistrement impossible'
    if (draftId != null) {
      try {
        await deleteInvoiceDraft(draftId)
      } catch {
        /* brouillon laissé si suppression impossible */
      }
    }
  } finally {
    submitting.value = false
  }
}

const fifoSubmitDisabled = computed(() => {
  if (clientId.value == null) return true
  const cc = Number(fifoCartonCountOut.value)
  const kg = Number(fifoTotalKg.value.replace(',', '.'))
  if (!Number.isInteger(cc) || cc < 1 || !(kg > 0)) return true
  return fifoPreview.value == null || fifoPreviewError.value != null
})

const manualPreviewDisabled = computed(() => {
  if (clientId.value == null) return true
  for (let i = 0; i < lines.value.length; i++) {
    if (!selectedEntry(i) || !breakdowns.value[i]) return true
  }
  return totalMruPreview.value <= 0
})
</script>

<template>
  <div>
    <div class="d-flex flex-wrap align-center justify-space-between gap-4 mb-4">
      <h1 class="text-h5">Nouvelle facture (sortie stock)</h1>
      <v-btn variant="text" :to="{ name: 'logistique-stock' }"> Retour au stock </v-btn>
    </div>

    <v-alert v-if="loadError" type="error" class="mb-4" :text="loadError" />

    <v-card v-if="!loadingMeta" max-width="960" elevation="2" class="pa-2 mb-6">
      <v-card-title class="text-subtitle-1"> Assistant facture </v-card-title>
      <v-card-subtitle class="text-wrap">
        Étape {{ step }} sur 4 — {{ stepSubtitle }}
      </v-card-subtitle>
      <v-card-text>
        <div class="d-flex flex-wrap gap-2 mb-6">
          <v-chip
            v-for="n in 4"
            :key="n"
            :color="step === n ? 'primary' : undefined"
            :variant="step === n ? 'flat' : 'tonal'"
            size="small"
          >
            {{ n }}. {{ ['Client', 'Prestation', 'Produit', 'Quantités'][n - 1] }}
          </v-chip>
        </div>

        <!-- Étape 1 : client + date -->
        <div v-show="step === 1">
          <v-row>
            <v-col cols="12" md="6">
              <div class="d-flex align-start gap-2">
                <v-select
                  v-model="clientId"
                  :items="clientItems"
                  item-title="title"
                  item-value="value"
                  label="Entreprise (client)"
                  clearable
                  hide-details="auto"
                  density="comfortable"
                  class="flex-grow-1"
                />
                <v-btn class="mt-1" icon="mdi-account-plus" variant="tonal" @click="newClientDialog = true" />
              </div>
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field
                v-model="invoiceDate"
                label="Date de facture / sortie"
                type="date"
                hide-details="auto"
                density="comfortable"
              />
            </v-col>
          </v-row>
        </div>

        <!-- Étape 2 : congélation vs stockage (options selon stock client) -->
        <div v-show="step === 2">
          <v-alert
            v-if="clientId != null && !loadingPickable && !pickableHasInvoiceOptions"
            type="warning"
            density="compact"
            class="mb-4"
            text="Aucun lot facturable (congélation ni stockage) pour ce client. Revenez à l’étape précédente ou enregistrez des entrées."
          />
          <p v-else class="text-body-2 text-medium-emphasis mb-4">
            <template v-if="hasPickableCongelation && hasPickableStockage">
              Choisissez le type de sortie. La congélation utilise une <strong>sortie FIFO</strong> par espèce ; le
              stockage demande le choix des lots puis les quantités.
            </template>
            <template v-else-if="hasPickableCongelation">
              Ce client n’a que du <strong>stock congélation</strong> facturable : sortie FIFO par espèce.
            </template>
            <template v-else>
              Ce client n’a que du <strong>stockage</strong> facturable : choix des lots puis quantités.
            </template>
          </p>
          <v-radio-group
            v-model="billingMode"
            hide-details
            density="comfortable"
            :disabled="loadingPickable || !pickableHasInvoiceOptions"
          >
            <v-radio
              v-if="hasPickableCongelation"
              value="FIFO_CONGELATION"
              class="align-start mb-4"
            >
              <template #label>
                <div>
                  <span class="font-weight-medium">Congélation</span>
                  <v-chip
                    v-if="hasPickableStockage"
                    size="x-small"
                    color="primary"
                    variant="flat"
                    class="ms-2"
                  >
                    Recommandé
                  </v-chip>
                  <span class="text-caption text-medium-emphasis d-block mt-1">
                    Sortie FIFO : lots du client du plus ancien au plus récent ; poids total réparti au prorata des
                    cartons.
                  </span>
                </div>
              </template>
            </v-radio>
            <v-radio v-if="hasPickableStockage" value="MANUAL_STOCKAGE" class="align-start">
              <template #label>
                <div>
                  <span class="font-weight-medium">Stockage</span>
                  <span class="text-caption text-medium-emphasis d-block mt-1">
                    Entrées en stockage uniquement : vous choisissez les lots puis les cartons et le poids à l’étape
                    suivante.
                  </span>
                </div>
              </template>
            </v-radio>
          </v-radio-group>
        </div>

        <!-- Étape 3 : produit (FIFO = espèce) ou lots uniquement -->
        <div v-show="step === 3 && billingMode === 'FIFO_CONGELATION'">
          <p class="text-body-2 text-medium-emphasis mb-4">
            Seules les espèces encore présentes en stock congélation pour ce client sont proposées.
          </p>
          <v-alert
            v-if="clientId != null && !loadingPickable && pickableCongelationSpeciesCount === 0"
            type="warning"
            density="compact"
            class="mb-4"
            text="Aucun lot congélation facturable pour ce client. Revenez en arrière ou vérifiez les entrées."
          />
          <v-select
            v-model="fifoFrozenSpecies"
            :items="fifoSpeciesItemsForClient"
            item-title="title"
            item-value="value"
            label="Espèce (produit congélation)"
            :disabled="clientId == null || loadingPickable || fifoSpeciesItemsForClient.length === 0"
            :loading="loadingPickable"
            hide-details="auto"
            density="comfortable"
            max-width="420"
            no-data-text="Aucune espèce en stock congélation"
          />
        </div>

        <div v-show="step === 3 && isManualBilling">
          <v-alert
            v-if="clientId != null && !loadingPickable && pickableFilteredCount === 0"
            type="warning"
            density="compact"
            class="mb-4"
            text="Aucun lot facturable pour ce type de prestation et ce client. Revenez en arrière ou choisissez un autre mode."
          />
          <p v-else class="text-body-2 text-medium-emphasis mb-4">
            Sélectionnez un lot par ligne. Les cartons et le poids seront saisis à l’étape suivante.
          </p>

          <v-sheet
            v-for="(ln, i) in lines"
            :key="'m-' + i + '-' + (ln.storageEntryId ?? 'x')"
            border
            rounded="lg"
            class="mb-4 pa-4"
          >
            <div class="d-flex align-center justify-space-between mb-2">
              <span class="text-caption text-medium-emphasis">Ligne {{ i + 1 }}</span>
              <v-btn
                v-if="lines.length > 1"
                icon="mdi-close"
                size="small"
                variant="text"
                @click="removeLine(i)"
              />
            </div>
            <v-autocomplete
              v-model="ln.storageEntryId"
              :items="pickableItemsForLine(i)"
              item-title="title"
              item-value="value"
              label="Lot (stockage)"
              :disabled="clientId == null || loadingPickable || pickableFilteredCount === 0"
              :loading="loadingPickable"
              clearable
              hide-details="auto"
              density="comfortable"
              no-data-text="Aucun lot stockage disponible pour ce client"
            />
          </v-sheet>

          <v-btn
            variant="tonal"
            prepend-icon="mdi-plus"
            class="mb-2"
            :disabled="clientId == null || pickableFilteredCount === 0"
            @click="addLine"
          >
            Ajouter une ligne
          </v-btn>
        </div>

        <!-- Étape 4 : quantités + aperçu FIFO -->
        <div v-show="step === 4 && billingMode === 'FIFO_CONGELATION'">
          <v-row>
            <v-col cols="12" md="6">
              <v-text-field
                v-model.number="fifoCartonCountOut"
                label="Cartons sortis (total)"
                type="number"
                min="1"
                hide-details="auto"
                density="comfortable"
              />
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field
                v-model="fifoTotalKg"
                label="Poids total facturé à la sortie (kg)"
                type="text"
                hide-details="auto"
                density="comfortable"
              />
            </v-col>
          </v-row>

          <v-alert v-if="fifoPreviewLoading" type="info" density="compact" class="mt-2" text="Calcul de l’aperçu…" />
          <v-alert
            v-if="fifoPreviewError"
            type="warning"
            density="compact"
            class="mt-2"
            :text="fifoPreviewError"
          />

          <div v-if="fifoPreview && fifoPreview.lines.length > 0" class="mt-4">
            <div class="text-subtitle-2 mb-2">Répartition (aperçu)</div>
            <v-table density="compact" class="elevation-1 rounded">
              <thead>
                <tr>
                  <th>Lot</th>
                  <th>Produit</th>
                  <th>Entrée</th>
                  <th class="text-end">Cartons</th>
                  <th class="text-end">Kg ligne</th>
                  <th class="text-end">MRU ligne</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(row, idx) in fifoPreview.lines" :key="idx + '-' + row.storageEntryId">
                  <td>#{{ row.storageEntryId }}</td>
                  <td>{{ row.productName }}</td>
                  <td>{{ row.entryDate }}</td>
                  <td class="text-end">{{ row.cartonCountOut }}</td>
                  <td class="text-end">{{ row.billedWeightKg }}</td>
                  <td class="text-end">{{ row.breakdown.totalMru }}</td>
                </tr>
              </tbody>
            </v-table>
            <p class="text-h6 mt-3">Total estimé : {{ fifoPreview.totalMru }} MRU</p>
          </div>

          <v-alert v-if="submitError" type="error" density="compact" class="mt-4" :text="submitError" />

          <div class="d-flex flex-wrap gap-3 mt-4">
            <v-btn
              color="primary"
              size="large"
              prepend-icon="mdi-file-eye-outline"
              :disabled="fifoSubmitDisabled"
              @click="openFifoInvoicePreview"
            >
              Aperçu de la facture
            </v-btn>
            <span class="text-body-2 text-medium-emphasis align-self-center">
              La validation définitive et la sortie de stock se font après confirmation dans la boîte de dialogue.
            </span>
          </div>
        </div>

        <!-- Étape 4 : quantités manuelles + aperçu -->
        <div v-show="step === 4 && isManualBilling">
          <p class="text-body-2 text-medium-emphasis mb-4">
            Pour chaque lot choisi, indiquez les cartons sortis et le poids facturé (kg).
          </p>

          <v-sheet
            v-for="(ln, i) in lines"
            :key="'q-' + i + '-' + (ln.storageEntryId ?? 'x')"
            border
            rounded="lg"
            class="mb-6 pa-4"
          >
            <div class="text-subtitle-2 mb-2">Ligne {{ i + 1 }}</div>
            <p v-if="selectedEntry(i)" class="text-body-2 mb-3">
              <strong>{{ selectedEntry(i)!.productName }}</strong>
              · espèce : {{ selectedEntry(i)!.frozenSpecies ?? '—' }} · service :
              {{ selectedEntry(i)!.serviceType }} · cartons restants :
              {{ selectedEntry(i)!.remainingCartonCount ?? selectedEntry(i)!.cartonCount }} /
              {{ selectedEntry(i)!.cartonCount }}
            </p>
            <v-alert
              v-else
              type="warning"
              density="compact"
              class="mb-3"
              text="Lot manquant — revenez à l’étape précédente."
            />
            <v-row>
              <v-col cols="12" sm="6">
                <v-text-field
                  v-model.number="ln.cartonCountOut"
                  label="Cartons sortis"
                  type="number"
                  min="1"
                  hide-details="auto"
                  density="comfortable"
                  :disabled="!selectedEntry(i)"
                />
              </v-col>
              <v-col cols="12" sm="6">
                <v-text-field
                  v-model="ln.billedWeightKg"
                  label="Poids facturé à la sortie (kg)"
                  type="text"
                  hide-details="auto"
                  density="comfortable"
                  :disabled="!selectedEntry(i)"
                />
              </v-col>
              <v-col v-if="breakdowns[i]" cols="12">
                <v-sheet border rounded class="pa-3 text-body-2">
                  <div>
                    Jours : {{ breakdowns[i]!.storageDaysInclusive }} · Semaines facturables :
                    {{ breakdowns[i]!.billableWeeks }} · Tarif : {{ breakdowns[i]!.rateMruPerKgWeek }} MRU/kg/sem.
                  </div>
                  <div class="mt-1 font-weight-medium">Ligne : {{ breakdowns[i]!.totalMru }} MRU</div>
                </v-sheet>
              </v-col>
            </v-row>
          </v-sheet>

          <v-alert v-if="breakdownLoading" type="info" density="compact" class="mb-2" text="Calcul du tarif…" />
          <v-alert v-if="breakdownError" type="warning" density="compact" class="mb-2" :text="breakdownError" />

          <div v-if="totalMruPreview > 0" class="text-h6 mb-4">Total estimé : {{ totalMruPreview }} MRU</div>

          <v-alert v-if="submitError" type="error" density="compact" class="mb-4" :text="submitError" />

          <v-btn
            color="primary"
            size="large"
            prepend-icon="mdi-file-eye-outline"
            :disabled="manualPreviewDisabled"
            @click="openManualInvoicePreview"
          >
            Aperçu de la facture
          </v-btn>
        </div>

        <v-divider class="my-6" />

        <div class="d-flex flex-wrap align-center gap-2">
          <v-btn
            v-if="step > 1"
            variant="text"
            prepend-icon="mdi-arrow-left"
            @click="goPrevStep"
          >
            Précédent
          </v-btn>
          <v-spacer />
          <v-btn
            v-if="step < 4"
            color="primary"
            append-icon="mdi-arrow-right"
            :disabled="!canGoNext"
            @click="goNextStep"
          >
            Suivant
          </v-btn>
        </div>
      </v-card-text>
    </v-card>

    <v-skeleton-loader v-else type="article" />

    <v-dialog v-model="invoicePreviewDialog" max-width="720" scrollable>
      <v-card>
        <v-card-title class="text-h6"> Aperçu de la facture </v-card-title>
        <v-card-subtitle class="text-wrap">
          Document non final — le numéro (ex. FAC-2026-00001) sera attribué à la validation.
        </v-card-subtitle>
        <v-divider />
        <v-card-text class="pt-4">
          <div class="text-body-1 mb-1"><strong>Client :</strong> {{ selectedClientName || '—' }}</div>
          <div class="text-body-2 mb-1">
            <strong>Date de facture / sortie :</strong> {{ formatDateFr(invoiceDate) }}
          </div>
          <div class="text-body-2 mb-4 text-medium-emphasis">{{ previewSubtitle }}</div>

          <v-table density="comfortable" class="border rounded">
            <thead>
              <tr>
                <th>Lot</th>
                <th>Produit</th>
                <th>Entrée</th>
                <th class="text-end">Ctn</th>
                <th class="text-end">Kg</th>
                <th class="text-end">MRU</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(r, idx) in previewRows" :key="idx + '-' + r.lotId">
                <td>#{{ r.lotId }}</td>
                <td>
                  <div>{{ r.productName }}</div>
                  <div class="text-caption text-medium-emphasis">{{ r.detail }}</div>
                </td>
                <td>{{ formatDateFr(r.entryDate) }}</td>
                <td class="text-end">{{ r.cartons }}</td>
                <td class="text-end">{{ r.kg }}</td>
                <td class="text-end">{{ r.mru }}</td>
              </tr>
            </tbody>
          </v-table>

          <p class="text-h6 mt-4 mb-0">
            Total MRU : <strong>{{ previewTotalMru }}</strong>
          </p>
          <v-alert
            v-if="submitError"
            type="error"
            density="compact"
            class="mt-4"
            :text="submitError"
          />
        </v-card-text>
        <v-divider />
        <v-card-actions class="pa-4">
          <v-btn variant="text" :disabled="submitting" @click="closeInvoicePreviewDialog"> Fermer </v-btn>
          <v-spacer />
          <v-btn
            color="primary"
            size="large"
            :loading="submitting"
            :disabled="previewKind == null"
            @click="confirmInvoiceAfterPreview"
          >
            Valider la facture et sortir le stock
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="newClientDialog" max-width="420">
      <v-card title="Nouveau client">
        <v-card-text>
          <v-text-field v-model="newClientName" label="Nom" autofocus @keyup.enter="submitNewClient" />
          <v-alert v-if="newClientError" type="error" density="compact" class="mt-2" :text="newClientError" />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="newClientDialog = false">Annuler</v-btn>
          <v-btn color="primary" :loading="creatingClient" @click="submitNewClient">Créer</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-snackbar v-model="snackbar" :timeout="4000">
      {{ snackbarText }}
    </v-snackbar>
  </div>
</template>
