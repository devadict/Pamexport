<script setup lang="ts">
import { computed, ref } from 'vue'
import { deleteStorageEntry } from '../api/storageEntries.js'
import { useStorageEntries } from '../composables/useStorageEntries.js'
import type { StorageEntryRow } from '../types/models.js'

const { entries, loading, error, onlyActive, load } = useStorageEntries({ active: true })

const headers = [
  { title: 'ID', key: 'id', width: '72px' },
  { title: 'Client', key: 'client.name' },
  { title: 'Produit', key: 'productName' },
  { title: 'Espèce', key: 'frozenSpecies' },
  { title: 'Service', key: 'serviceType' },
  { title: 'Kg restant', key: 'remainingWeightKgFormatted' },
  { title: 'Cartons', key: 'remainingCartonsOnly' },
  { title: 'Entrée', key: 'entryDate' },
  { title: 'Emplacement', key: 'location' },
  { title: '', key: 'actions', sortable: false, align: 'end' as const, width: '56px' },
]

function formatKgOneDecimal(raw: string | undefined): string {
  if (raw == null || raw === '') return '—'
  const n = Number(String(raw).replace(',', '.'))
  if (!Number.isFinite(n)) return '—'
  return new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(n)
}

const items = computed(() =>
  entries.value.map((row: StorageEntryRow) => ({
    ...row,
    location: tunnelLabel(row),
    remainingWeightKgFormatted: formatKgOneDecimal(row.remainingWeightKg),
    remainingCartonsOnly:
      row.exitDate == null ? (row.remainingCartonCount ?? row.cartonCount) : 0,
  })),
)

function tunnelLabel(row: StorageEntryRow): string {
  const ch = row.tunnel?.chamber?.code ?? '?'
  const t = row.tunnel?.code ?? '?'
  return `${ch} / ${t}`
}

const confirmOpen = ref(false)
const pendingDelete = ref<StorageEntryRow | null>(null)
const deleting = ref(false)
const deleteError = ref<string | null>(null)

function askDelete(row: StorageEntryRow) {
  pendingDelete.value = row
  deleteError.value = null
  confirmOpen.value = true
}

function cancelDelete() {
  confirmOpen.value = false
  pendingDelete.value = null
}

async function confirmDelete() {
  if (!pendingDelete.value) return
  deleting.value = true
  deleteError.value = null
  try {
    await deleteStorageEntry(pendingDelete.value.id)
    confirmOpen.value = false
    pendingDelete.value = null
    await load()
  } catch (e) {
    deleteError.value = e instanceof Error ? e.message : 'Suppression impossible'
  } finally {
    deleting.value = false
  }
}
</script>

<template>
  <div>
    <div class="d-flex flex-wrap align-center justify-space-between gap-4 mb-4">
      <h1 class="text-h5">Stock</h1>
      <div class="d-flex flex-wrap align-center gap-3">
        <v-switch
          v-model="onlyActive"
          hide-details
          color="primary"
          label="Encore en chambre seulement"
          density="compact"
          @update:model-value="load"
        />
        <v-btn icon="mdi-refresh" variant="text" :loading="loading" @click="load" />
      </div>
    </div>

    <v-alert v-if="error" type="error" class="mb-4" :text="error" />

    <v-data-table
      :headers="headers"
      :items="items"
      :loading="loading"
      :items-per-page="10"
      class="elevation-1"
    >
      <template #item.client.name="{ item }">
        {{ item.client?.name ?? '—' }}
      </template>
      <template #item.frozenSpecies="{ item }">
        {{ item.frozenSpecies ?? '—' }}
      </template>
      <template #item.actions="{ item }">
        <v-tooltip text="Supprimer la ligne">
          <template #activator="{ props }">
            <v-btn
              v-bind="props"
              icon="mdi-delete-outline"
              variant="text"
              color="error"
              size="small"
              @click="askDelete(item as StorageEntryRow)"
            />
          </template>
        </v-tooltip>
      </template>
    </v-data-table>

    <v-dialog v-model="confirmOpen" max-width="420" persistent>
      <v-card title="Supprimer l’entrée ?">
        <v-card-text>
          <p v-if="pendingDelete" class="text-body-2">
            Entrée n°{{ pendingDelete.id }} — {{ pendingDelete.productName }} ({{
              pendingDelete.client?.name ?? 'Client'
            }}). Cette action est définitive.
          </p>
          <v-alert v-if="deleteError" type="error" density="compact" class="mt-2" :text="deleteError" />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" :disabled="deleting" @click="cancelDelete"> Annuler </v-btn>
          <v-btn color="error" :loading="deleting" @click="confirmDelete"> Supprimer </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>
