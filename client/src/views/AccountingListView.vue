<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { listAccountingTransactions, type AccountingTransactionRow } from '../api/accounting.js'

const entries = ref<AccountingTransactionRow[]>([])
const loading = ref(true)
const error = ref<string | null>(null)

const headers = [
  { title: 'Num transaction', key: 'transactionRef', width: '140px' },
  { title: 'Date', key: 'transactionDate', width: '110px' },
  { title: 'Description', key: 'description' },
  { title: 'Montant', key: 'amount', align: 'end' as const },
  { title: 'Num destinataire', key: 'recipientNumber' },
  { title: 'Entrée / Sortie', key: 'directionLabel', width: '120px' },
  { title: 'Num Catégorie', key: 'categoryNum', width: '110px' },
  { title: 'Catégorie', key: 'categoryLabel' },
  { title: 'Poids', key: 'weightKg', align: 'end' as const },
  { title: 'PU', key: 'unitPrice', align: 'end' as const },
]

function directionLabel(d: AccountingTransactionRow['direction']): string {
  return d === 'ENTREE' ? 'Entrée' : 'Sortie'
}

const items = computed(() =>
  entries.value.map((row) => ({
    ...row,
    directionLabel: directionLabel(row.direction),
  })),
)

async function load() {
  loading.value = true
  error.value = null
  try {
    entries.value = await listAccountingTransactions()
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Chargement impossible'
    entries.value = []
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <div>
    <div class="d-flex flex-wrap align-center justify-space-between gap-4 mb-4">
      <h1 class="text-h5">Écritures comptables</h1>
      <div class="d-flex flex-wrap gap-2">
        <v-btn color="primary" to="/comptabilite/ecritures/nouvelle"> Nouvelle écriture </v-btn>
        <v-btn variant="tonal" to="/comptabilite/import-releve"> Import relevé (OCR) </v-btn>
        <v-btn icon="mdi-refresh" variant="text" :loading="loading" @click="load" />
      </div>
    </div>

    <v-alert v-if="error" type="error" class="mb-4" :text="error" />

    <v-data-table
      :headers="headers"
      :items="items"
      :loading="loading"
      :items-per-page="15"
      class="elevation-1"
    >
      <template #item.description="{ item }">
        {{ (item as AccountingTransactionRow).description ?? '—' }}
      </template>
      <template #item.recipientNumber="{ item }">
        {{ (item as AccountingTransactionRow).recipientNumber ?? '—' }}
      </template>
      <template #item.weightKg="{ item }">
        {{ (item as AccountingTransactionRow).weightKg ?? '—' }}
      </template>
      <template #item.unitPrice="{ item }">
        {{ (item as AccountingTransactionRow).unitPrice ?? '—' }}
      </template>
    </v-data-table>
  </div>
</template>
