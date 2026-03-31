<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  createAccountingTransaction,
  listAccountingCategories,
  type AccountingCategoryRow,
} from '../api/accounting.js'

const router = useRouter()

const categories = ref<AccountingCategoryRow[]>([])
const loadError = ref<string | null>(null)
const loadingMeta = ref(true)

const transactionRef = ref('')
const transactionDate = ref(todayIso())
const description = ref('')
const amount = ref('')
const recipientNumber = ref('')
const direction = ref<'ENTREE' | 'SORTIE' | ''>('')
const categoryNum = ref<number | null>(null)
const weightKg = ref('')
const unitPrice = ref('')

const submitting = ref(false)
const submitError = ref<string | null>(null)
const snackbar = ref(false)
const snackbarText = ref('')

const directionItems = [
  { title: 'Entrée', value: 'ENTREE' as const },
  { title: 'Sortie', value: 'SORTIE' as const },
]

const categoryItems = computed(() =>
  categories.value.map((c) => ({ title: `${c.num} — ${c.name}`, value: c.num })),
)

function todayIso(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

async function loadMeta() {
  loadingMeta.value = true
  loadError.value = null
  try {
    categories.value = await listAccountingCategories()
  } catch (e) {
    loadError.value = e instanceof Error ? e.message : 'Impossible de charger les catégories'
  } finally {
    loadingMeta.value = false
  }
}

onMounted(loadMeta)

async function onSubmit() {
  submitError.value = null
  if (!/^\d{4}-\d{2}-\d{2}$/.test(transactionDate.value)) {
    submitError.value = 'Date invalide'
    return
  }
  const a = Number(amount.value.replace(',', '.'))
  if (!(a > 0) || !Number.isFinite(a)) {
    submitError.value = 'Montant requis (nombre > 0)'
    return
  }
  if (direction.value !== 'ENTREE' && direction.value !== 'SORTIE') {
    submitError.value = 'Choisissez Entrée ou Sortie'
    return
  }
  if (categoryNum.value == null) {
    submitError.value = 'Choisissez une catégorie'
    return
  }

  submitting.value = true
  try {
    await createAccountingTransaction({
      transactionRef: transactionRef.value.trim() || undefined,
      transactionDate: transactionDate.value,
      description: description.value.trim() || null,
      amount: a,
      recipientNumber: recipientNumber.value.trim() || null,
      direction: direction.value,
      categoryNum: categoryNum.value,
      weightKg: weightKg.value.trim() ? weightKg.value.trim().replace(',', '.') : null,
      unitPrice: unitPrice.value.trim() ? unitPrice.value.trim().replace(',', '.') : null,
    })
    snackbarText.value = 'Écriture enregistrée'
    snackbar.value = true
    await router.push({ name: 'comptabilite-ecritures' })
  } catch (e) {
    submitError.value = e instanceof Error ? e.message : 'Enregistrement impossible'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <v-row justify="center">
    <v-col cols="12" lg="10" xl="8">
      <div class="d-flex flex-wrap align-center gap-2 mb-4">
        <v-btn :to="{ name: 'comptabilite-ecritures' }" variant="text" prepend-icon="mdi-arrow-left">
          Retour à la liste
        </v-btn>
        <h1 class="text-h5">Nouvelle écriture</h1>
      </div>

      <v-alert v-if="loadError" type="error" class="mb-4" :text="loadError" />
      <v-skeleton-loader v-else-if="loadingMeta" type="article" class="mb-4" />

      <v-card v-else elevation="2" class="pa-4">
        <v-card-subtitle class="text-wrap px-0 pt-0 pb-4">
          Laissez « Num transaction » vide pour générer un identifiant automatique.
        </v-card-subtitle>
        <form @submit.prevent="onSubmit">
          <v-row>
            <v-col cols="12" md="6">
              <v-text-field
                v-model="transactionRef"
                label="Num transaction"
                placeholder="Auto si vide"
                variant="outlined"
                density="comfortable"
                hide-details="auto"
              />
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field
                v-model="transactionDate"
                label="Date *"
                type="date"
                variant="outlined"
                density="comfortable"
                hide-details="auto"
                required
              />
            </v-col>
            <v-col cols="12">
              <v-textarea
                v-model="description"
                label="Description"
                variant="outlined"
                density="comfortable"
                rows="2"
                hide-details="auto"
              />
            </v-col>
            <v-col cols="12" md="4">
              <v-text-field
                v-model="amount"
                label="Montant *"
                type="text"
                inputmode="decimal"
                variant="outlined"
                density="comfortable"
                hide-details="auto"
                required
              />
            </v-col>
            <v-col cols="12" md="4">
              <v-text-field
                v-model="recipientNumber"
                label="Num destinataire"
                variant="outlined"
                density="comfortable"
                hide-details="auto"
              />
            </v-col>
            <v-col cols="12" md="4">
              <v-select
                v-model="direction"
                :items="directionItems"
                item-title="title"
                item-value="value"
                label="Entrée / Sortie *"
                variant="outlined"
                density="comfortable"
                hide-details="auto"
                clearable
              />
            </v-col>
            <v-col cols="12" md="6">
              <v-select
                v-model="categoryNum"
                :items="categoryItems"
                item-title="title"
                item-value="value"
                label="Catégorie (Num + nom) *"
                variant="outlined"
                density="comfortable"
                hide-details="auto"
              />
            </v-col>
            <v-col cols="12" md="3">
              <v-text-field
                v-model="weightKg"
                label="Poids"
                type="text"
                inputmode="decimal"
                variant="outlined"
                density="comfortable"
                hide-details="auto"
              />
            </v-col>
            <v-col cols="12" md="3">
              <v-text-field
                v-model="unitPrice"
                label="PU"
                type="text"
                inputmode="decimal"
                variant="outlined"
                density="comfortable"
                hide-details="auto"
              />
            </v-col>
          </v-row>

          <v-alert v-if="submitError" type="error" density="compact" class="mt-2" :text="submitError" />

          <div class="d-flex flex-wrap gap-3 mt-6">
            <v-btn type="submit" color="primary" size="large" :loading="submitting"> Enregistrer </v-btn>
            <v-btn type="button" variant="text" :to="{ name: 'comptabilite-ecritures' }"> Annuler </v-btn>
          </div>
        </form>
      </v-card>
    </v-col>
  </v-row>

  <v-snackbar v-model="snackbar" :timeout="3000">
    {{ snackbarText }}
  </v-snackbar>
</template>
