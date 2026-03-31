<script setup lang="ts">
import { ref } from 'vue'
import { RouterView } from 'vue-router'

const drawer = ref(true)
const logistiqueOpen = ref(true)
const comptabiliteOpen = ref(true)
</script>

<template>
  <v-app>
    <v-navigation-drawer v-model="drawer" border="0" width="280">
      <v-list-item class="py-4" title="PamExport" subtitle="Application" />
      <v-divider />
      <v-list density="compact" nav>
        <v-list-item to="/" title="Accueil" prepend-icon="mdi-home" link />

        <v-list-group v-model="logistiqueOpen" fluid>
          <template #activator="{ props }">
            <v-list-item
              v-bind="props"
              title="Logistique"
              subtitle="Chambres froides · stock · factures"
              prepend-icon="mdi-warehouse"
            />
          </template>
          <v-list-item
            to="/logistique/stock"
            title="Stock actuel"
            prepend-icon="mdi-view-list-outline"
            link
            class="ps-4"
          />
          <v-list-item
            to="/logistique/stock/nouveau"
            title="Nouvelle entrée"
            prepend-icon="mdi-package-variant-closed-plus"
            link
            class="ps-4"
          />
          <v-list-item
            to="/logistique/factures/nouvelle"
            title="Nouvelle facture"
            prepend-icon="mdi-file-document-outline"
            link
            class="ps-4"
          />
        </v-list-group>

        <v-list-group v-model="comptabiliteOpen" fluid>
          <template #activator="{ props }">
            <v-list-item
              v-bind="props"
              title="Comptabilité"
              subtitle="Écritures · catégories"
              prepend-icon="mdi-calculator-variant"
            />
          </template>
          <v-list-item
            to="/comptabilite/ecritures"
            title="Écritures"
            prepend-icon="mdi-format-list-bulleted"
            link
            class="ps-4"
          />
          <v-list-item
            to="/comptabilite/ecritures/nouvelle"
            title="Nouvelle écriture"
            prepend-icon="mdi-playlist-plus"
            link
            class="ps-4"
          />
          <v-list-item
            to="/comptabilite/import-releve"
            title="Import relevé (OCR)"
            prepend-icon="mdi-camera-document"
            link
            class="ps-4"
          />
        </v-list-group>
      </v-list>
    </v-navigation-drawer>

    <v-app-bar color="primary" density="comfortable">
      <v-app-bar-nav-icon @click="drawer = !drawer" />
      <v-app-bar-title>PamExport</v-app-bar-title>
    </v-app-bar>

    <v-main>
      <v-container fluid class="pa-6">
        <RouterView />
      </v-container>
    </v-main>
  </v-app>
</template>
