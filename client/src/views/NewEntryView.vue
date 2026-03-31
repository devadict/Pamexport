<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { createClient, listClients } from '../api/clients.js'
import { createStorageEntry } from '../api/storageEntries.js'
import { listTunnels, tunnelLabel, type TunnelListItem } from '../api/tunnels.js'
import type { ClientRow } from '../api/clients.js'
import type { FrozenSpecies, ServiceType } from '../types/models.js'

const router = useRouter()

const clients = ref<ClientRow[]>([])
const tunnels = ref<TunnelListItem[]>([])
const loadError = ref<string | null>(null)
const loadingMeta = ref(true)

const clientId = ref<number | null>(null)
const tunnelId = ref<number | null>(null)
const serviceType = ref<ServiceType>('CONGELATION')
const frozenSpecies = ref<FrozenSpecies | null>(null)
const entryDate = ref(todayIso())
const entryTime = ref(nowTimeHm())
const productName = ref('')
const weightKg = ref('')
const cartonCount = ref(1)
const pointerName = ref('')

const submitting = ref(false)
const submitError = ref<string | null>(null)
const snackbar = ref(false)
const snackbarText = ref('')

const newClientDialog = ref(false)
const newClientName = ref('')
const creatingClient = ref(false)
const newClientError = ref<string | null>(null)

const serviceItems = [
  { title: 'Congélation', value: 'CONGELATION' as const },
  { title: 'Stockage', value: 'STOCKAGE' as const },
]

const speciesItems = [
  { title: 'Poulpe', value: 'POULPE' as const },
  { title: 'Calamar', value: 'CALAMAR' as const },
  { title: 'Autres', value: 'AUTRES' as const },
]

const tunnelSelectItems = computed(() =>
  tunnels.value.map((t) => ({
    title: tunnelLabel(t),
    value: t.id,
  })),
)

const showSpecies = computed(() => serviceType.value === 'CONGELATION')

watch(serviceType, (v) => {
  if (v === 'STOCKAGE') {
    frozenSpecies.value = null
  }
})

watch(frozenSpecies, (v) => {
  if (serviceType.value !== 'CONGELATION') return
  if (v === 'POULPE') {
    productName.value = 'Poulpe'
  } else if (v === 'CALAMAR') {
    productName.value = 'Calamar'
  } else {
    productName.value = ''
  }
})

function todayIso(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function nowTimeHm(): string {
  const d = new Date()
  const h = String(d.getHours()).padStart(2, '0')
  const min = String(d.getMinutes()).padStart(2, '0')
  return `${h}:${min}`
}

async function loadMeta() {
  loadingMeta.value = true
  loadError.value = null
  try {
    const [c, t] = await Promise.all([listClients(), listTunnels()])
    clients.value = c
    tunnels.value = t
  } catch (e) {
    loadError.value = e instanceof Error ? e.message : 'Impossible de charger les listes'
  } finally {
    loadingMeta.value = false
  }
}

onMounted(loadMeta)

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

async function onSubmit() {
  submitError.value = null
  if (clientId.value == null) {
    submitError.value = 'Choisis un client'
    return
  }
  if (tunnelId.value == null) {
    submitError.value = 'Choisis un emplacement (tunnel)'
    return
  }
  if (!productName.value.trim()) {
    submitError.value = 'Nom du produit requis'
    return
  }
  if (!weightKg.value.trim()) {
    submitError.value = 'Poids au dépôt (kg) requis'
    return
  }
  if (!pointerName.value.trim()) {
    submitError.value = 'Nom du pointeur requis'
    return
  }
  if (serviceType.value === 'CONGELATION' && frozenSpecies.value == null) {
    submitError.value = 'Espèce tarifaire requise pour la congélation'
    return
  }
  const cc = Number(cartonCount.value)
  if (!Number.isInteger(cc) || cc < 1) {
    submitError.value = 'Nombre de cartons : entier ≥ 1'
    return
  }

  submitting.value = true
  try {
    await createStorageEntry({
      clientId: clientId.value,
      tunnelId: tunnelId.value,
      serviceType: serviceType.value,
      frozenSpecies: serviceType.value === 'CONGELATION' ? frozenSpecies.value : null,
      entryDate: entryDate.value,
      entryTime: entryTime.value.length === 5 ? `${entryTime.value}:00` : entryTime.value,
      exitDate: null,
      productName: productName.value.trim(),
      weightKg: weightKg.value.trim(),
      cartonCount: cc,
      pointerName: pointerName.value.trim(),
    })
    snackbarText.value = 'Entrée enregistrée'
    snackbar.value = true
    router.push({ name: 'logistique-stock' })
  } catch (e) {
    submitError.value = e instanceof Error ? e.message : 'Erreur à l’enregistrement'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <v-row justify="center">
    <v-col cols="12" lg="10" xl="8">
      <div class="d-flex flex-wrap align-center gap-2 mb-4">
        <v-btn :to="{ name: 'logistique-stock' }" variant="text" prepend-icon="mdi-arrow-left">
          Retour au stock
        </v-btn>
        <h1 class="text-h5">Nouvelle entrée</h1>
      </div>

      <v-alert v-if="loadError" type="error" class="mb-4" :text="loadError" />
      <v-skeleton-loader v-else-if="loadingMeta" type="article" class="mb-4" />

      <v-card v-else elevation="2" class="pa-4">
        <v-card-subtitle class="px-0 pb-4">
          Enregistre un dépôt (poids au dépôt, emplacement, client).
        </v-card-subtitle>

        <v-alert
          v-if="clients.length === 0"
          type="warning"
          variant="tonal"
          class="mb-4"
          text="Aucun client : ajoute-en un avec le bouton ci-dessous."
        />

        <v-alert
          v-if="tunnels.length === 0"
          type="warning"
          variant="tonal"
          class="mb-4"
        >
          <div class="text-body-2">
            <strong>Aucun emplacement (tunnel)</strong> : la liste vient de l’API (<code>/api/tunnels</code>) et est vide.
          </div>
          <ul class="text-body-2 mt-2 mb-0 pl-4">
            <li>
              Dans le dossier <code>server</code>, exécutez
              <code>npm run seed:layout</code>
              (idéalement avec l’API arrêtée si le fichier SQLite est verrouillé).
            </li>
            <li>
              Vérifiez que vous inspectez le <strong>même</strong> fichier SQLite que le serveur : au démarrage de l’API, la console affiche
              <code>SQLite (fichier utilisé par cette API) : …</code>
            </li>
            <li>
              Ouvrez
              <a href="/api/tunnels" target="_blank" rel="noopener">/api/tunnels</a>
              : vous devez voir un tableau JSON avec des tunnels.
            </li>
          </ul>
        </v-alert>

        <v-form @submit.prevent="onSubmit">
          <v-row dense>
            <v-col cols="12" md="6">
              <div class="d-flex flex-wrap gap-2 align-start">
                <v-select
                  v-model="clientId"
                  :items="clients"
                  item-title="name"
                  item-value="id"
                  label="Client *"
                  variant="outlined"
                  density="comfortable"
                  clearable
                  hide-details="auto"
                  class="flex-grow-1"
                />
                <v-btn color="primary" variant="tonal" class="mt-1" @click="newClientDialog = true">
                  Nouveau client
                </v-btn>
              </div>
            </v-col>
            <v-col cols="12" md="6">
              <v-select
                v-model="tunnelId"
                :items="tunnelSelectItems"
                item-title="title"
                item-value="value"
                label="Emplacement (chambre / tunnel) *"
                variant="outlined"
                density="comfortable"
                clearable
                hide-details="auto"
                no-data-text="Aucun tunnel — voir l’alerte jaune ci-dessus"
              />
            </v-col>
            <v-col cols="12" md="6">
              <v-select
                v-model="serviceType"
                :items="serviceItems"
                item-title="title"
                item-value="value"
                label="Prestation *"
                variant="outlined"
                density="comfortable"
                hide-details="auto"
              />
            </v-col>
            <v-col v-if="showSpecies" cols="12" md="6">
              <v-select
                v-model="frozenSpecies"
                :items="speciesItems"
                item-title="title"
                item-value="value"
                label="Espèce (tarif congélation) *"
                placeholder="Choisir une espèce"
                variant="outlined"
                density="comfortable"
                clearable
                hide-details="auto"
              />
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field
                v-model="entryDate"
                label="Date d’entrée *"
                type="date"
                variant="outlined"
                density="comfortable"
                hide-details="auto"
              />
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field
                v-model="entryTime"
                label="Heure d’entrée *"
                type="time"
                variant="outlined"
                density="comfortable"
                hide-details="auto"
              />
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field
                v-model="productName"
                label="Nom du produit *"
                variant="outlined"
                density="comfortable"
                hide-details="auto"
              />
            </v-col>
            <v-col cols="12" md="4">
              <v-text-field
                v-model="weightKg"
                label="Poids au dépôt (kg) *"
                type="text"
                inputmode="decimal"
                variant="outlined"
                density="comfortable"
                hide-details="auto"
              />
            </v-col>
            <v-col cols="12" md="4">
              <v-text-field
                v-model.number="cartonCount"
                label="Nombre de cartons *"
                type="number"
                min="1"
                step="1"
                variant="outlined"
                density="comfortable"
                hide-details="auto"
              />
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field
                v-model="pointerName"
                label="Nom du pointeur *"
                variant="outlined"
                density="comfortable"
                hide-details="auto"
              />
            </v-col>
          </v-row>

          <v-alert v-if="submitError" type="error" class="mt-4" density="compact" :text="submitError" />

          <div class="d-flex flex-wrap gap-3 mt-6">
            <v-btn type="submit" color="primary" :loading="submitting" size="large"> Enregistrer </v-btn>
            <v-btn type="button" variant="text" @click="router.push({ name: 'logistique-stock' })">
              Annuler
            </v-btn>
          </div>
        </v-form>
      </v-card>

      <v-dialog v-model="newClientDialog" max-width="420">
        <v-card title="Nouveau client">
          <v-card-text>
            <v-text-field
              v-model="newClientName"
              label="Nom de l’entreprise *"
              variant="outlined"
              density="comfortable"
              autofocus
              @keyup.enter="submitNewClient"
            />
            <v-alert v-if="newClientError" type="error" density="compact" class="mt-2" :text="newClientError" />
          </v-card-text>
          <v-card-actions>
            <v-spacer />
            <v-btn variant="text" @click="newClientDialog = false"> Fermer </v-btn>
            <v-btn color="primary" :loading="creatingClient" @click="submitNewClient"> Créer </v-btn>
          </v-card-actions>
        </v-card>
      </v-dialog>

      <v-snackbar v-model="snackbar" :timeout="2500">{{ snackbarText }}</v-snackbar>
    </v-col>
  </v-row>
</template>
