<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  batchCreateAccountingTransactions,
  listAccountingCategories,
  postAccountingOcrPreview,
  type AccountingCategoryRow,
  type OcrParsedLine,
} from '../api/accounting.js'

const router = useRouter()

const categories = ref<AccountingCategoryRow[]>([])
const loadError = ref<string | null>(null)

type DraftRow = OcrParsedLine & {
  selected: boolean
  categoryNum: number | null
  transactionRef: string
  recipientNumber: string
}

const draftRows = ref<DraftRow[]>([])
const rawPreview = ref('')
const ocrHint = ref<string | null>(null)
const ocrLoading = ref(false)
const ocrError = ref<string | null>(null)
const saveLoading = ref(false)
const saveResult = ref<string | null>(null)

const categoryItems = computed(() =>
  categories.value.map((c) => ({ title: `${c.num} — ${c.name}`, value: c.num })),
)

const directionItems = [
  { title: 'Entrée', value: 'ENTREE' as const },
  { title: 'Sortie', value: 'SORTIE' as const },
]

const selectedCount = computed(() => draftRows.value.filter((r) => r.selected).length)

onMounted(async () => {
  try {
    categories.value = await listAccountingCategories()
  } catch (e) {
    loadError.value = e instanceof Error ? e.message : 'Chargement catégories impossible'
  }
})

async function onFileChange(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return

  ocrError.value = null
  ocrHint.value = null
  saveResult.value = null
  ocrLoading.value = true
  draftRows.value = []
  rawPreview.value = ''

  try {
    const res = await postAccountingOcrPreview(file)
    rawPreview.value = res.rawTextPreview ?? ''
    ocrHint.value = res.hint ?? null
    draftRows.value = res.lines.map((ln) => ({
      ...ln,
      selected: true,
      categoryNum: typeof ln.categoryNum === 'number' && Number.isInteger(ln.categoryNum) ? ln.categoryNum : null,
      transactionRef: (ln.transactionRef != null && String(ln.transactionRef).trim()) ? String(ln.transactionRef).trim() : '',
      recipientNumber: (ln.recipientNumber != null && String(ln.recipientNumber).trim()) ? String(ln.recipientNumber).trim() : '',
    }))
  } catch (err) {
    ocrError.value = err instanceof Error ? err.message : 'OCR impossible'
  } finally {
    ocrLoading.value = false
  }
}

function toggleAll(v: boolean) {
  for (const r of draftRows.value) {
    r.selected = v
  }
}

async function saveSelected() {
  saveResult.value = null
  const payload = []
  for (let i = 0; i < draftRows.value.length; i++) {
    const r = draftRows.value[i]!
    if (!r.selected) continue
    if (r.categoryNum == null) {
      saveResult.value = `Ligne ${i + 1} : choisissez une catégorie.`
      return
    }
    const amt = Number(r.amount)
    if (!(amt > 0)) {
      saveResult.value = `Ligne ${i + 1} : montant invalide.`
      return
    }
    payload.push({
      transactionRef: r.transactionRef.trim() || undefined,
      transactionDate: r.transactionDate,
      description: r.description || null,
      amount: amt,
      recipientNumber: r.recipientNumber.trim() || null,
      direction: r.direction,
      categoryNum: r.categoryNum,
    })
  }

  if (payload.length === 0) {
    saveResult.value = 'Cochez au moins une ligne valide.'
    return
  }

  saveLoading.value = true
  try {
    const out = await batchCreateAccountingTransactions(payload)
    const msg = `${out.createdCount} écriture(s) enregistrée(s).`
    if (out.errorCount > 0) {
      saveResult.value = `${msg} ${out.errorCount} erreur(s) : ${out.errors.map((e) => `[${e.index + 1}] ${e.error}`).join(' ; ')}`
    } else {
      saveResult.value = msg
      await router.push({ name: 'comptabilite-ecritures' })
    }
  } catch (e) {
    saveResult.value = e instanceof Error ? e.message : 'Enregistrement impossible'
  } finally {
    saveLoading.value = false
  }
}

function confidenceLabel(c: OcrParsedLine['confidence']): string {
  if (c === 'high') return 'Fiable'
  if (c === 'medium') return 'À vérifier'
  return 'Incertain'
}
</script>

<template>
  <div>
    <div class="d-flex flex-wrap align-center justify-space-between gap-4 mb-4">
      <div>
        <v-btn :to="{ name: 'comptabilite-ecritures' }" variant="text" prepend-icon="mdi-arrow-left" class="mb-1">
          Retour
        </v-btn>
        <h1 class="text-h5">Import relevé (OCR)</h1>
        <p class="text-body-2 text-medium-emphasis mb-0">
          Capture BPM (MRU) : chaque opération avec « Trs id » est reconnue automatiquement (Dr/Cr, date, catégorie,
          destinataire). Sinon : une ligne par écriture avec date et montant en fin de ligne. Relisez avant
          d’enregistrer.
        </p>
      </div>
    </div>

    <v-alert v-if="loadError" type="error" class="mb-4" :text="loadError" />

    <v-card class="pa-4 mb-6" elevation="2">
      <v-card-title class="text-subtitle-1 px-0 pt-0"> 1. Choisir une image </v-card-title>
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        :disabled="ocrLoading || !!loadError"
        @change="onFileChange"
      />
      <v-progress-linear v-if="ocrLoading" indeterminate color="primary" class="mt-4" />
      <v-alert v-if="ocrError" type="error" density="compact" class="mt-4" :text="ocrError" />
      <v-alert v-if="ocrHint" type="info" density="compact" class="mt-4" :text="ocrHint" />
    </v-card>

    <v-card v-if="draftRows.length > 0" class="pa-4 mb-6" elevation="2">
      <v-card-title class="text-subtitle-1 px-0 pt-0"> 2. Vérifier et catégoriser </v-card-title>
      <div class="d-flex flex-wrap align-center gap-2 mt-2 mb-4">
        <v-btn variant="text" @click="toggleAll(true)"> Tout cocher </v-btn>
        <v-btn variant="text" @click="toggleAll(false)"> Tout décocher </v-btn>
      </div>

      <v-sheet
        v-for="(row, i) in draftRows"
        :key="i"
        border
        rounded="lg"
        class="pa-3 mb-3"
      >
        <div class="d-flex flex-wrap align-center gap-2 mb-2">
          <v-checkbox v-model="row.selected" hide-details density="compact" label="Importer" />
          <v-chip size="small" variant="tonal">{{ confidenceLabel(row.confidence) }}</v-chip>
        </div>
        <v-row dense>
          <v-col cols="12" sm="6" md="2">
            <v-text-field v-model="row.transactionDate" label="Date" type="date" density="compact" variant="outlined" hide-details="auto" />
          </v-col>
          <v-col cols="12" sm="6" md="2">
            <v-text-field v-model.number="row.amount" label="Montant" type="number" step="0.01" min="0" density="compact" variant="outlined" hide-details="auto" />
          </v-col>
          <v-col cols="12" sm="6" md="2">
            <v-select
              v-model="row.direction"
              :items="directionItems"
              item-title="title"
              item-value="value"
              label="Entrée / Sortie"
              density="compact"
              variant="outlined"
              hide-details="auto"
            />
          </v-col>
          <v-col cols="12" sm="6" md="2">
            <v-select
              v-model="row.categoryNum"
              :items="categoryItems"
              item-title="title"
              item-value="value"
              label="Catégorie *"
              density="compact"
              variant="outlined"
              hide-details="auto"
            />
          </v-col>
          <v-col cols="12" sm="6" md="2">
            <v-text-field
              v-model="row.transactionRef"
              label="Num transaction (Trs id)"
              density="compact"
              variant="outlined"
              hide-details="auto"
            />
          </v-col>
          <v-col cols="12" sm="6" md="2">
            <v-text-field
              v-model="row.recipientNumber"
              label="N° destinataire"
              density="compact"
              variant="outlined"
              hide-details="auto"
            />
          </v-col>
          <v-col cols="12">
            <v-textarea v-model="row.description" label="Description" rows="2" density="compact" variant="outlined" hide-details="auto" />
          </v-col>
        </v-row>
      </v-sheet>

      <v-alert v-if="saveResult" type="warning" density="compact" class="mb-4" :text="saveResult" />

      <v-btn
        color="primary"
        size="large"
        :loading="saveLoading"
        :disabled="selectedCount === 0"
        @click="saveSelected"
      >
        Enregistrer {{ selectedCount }} ligne(s)
      </v-btn>
    </v-card>

    <v-expansion-panels v-if="rawPreview" class="mb-6">
      <v-expansion-panel title="Texte brut OCR (aperçu)">
        <v-expansion-panel-text>
          <pre class="text-caption text-wrap" style="white-space: pre-wrap">{{ rawPreview }}</pre>
        </v-expansion-panel-text>
      </v-expansion-panel>
    </v-expansion-panels>
  </div>
</template>
