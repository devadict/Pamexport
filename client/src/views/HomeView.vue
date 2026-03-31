<template>
  <v-row justify="center">
    <v-col cols="12" md="10" lg="8">
      <v-card elevation="2" class="pa-2">
        <v-card-title class="text-h5"> Bienvenue </v-card-title>
        <v-card-text class="text-body-1">
          PamExport regroupe plusieurs volets métier. <strong>Logistique</strong> : stock chambre froide, entrées,
          factures. <strong>Comptabilité</strong> : écritures avec catégories (référentiel 1–54).
        </v-card-text>
        <v-card-actions class="flex-wrap gap-2 px-4 pb-4">
          <v-btn color="primary" variant="elevated" to="/logistique/stock"> Voir le stock </v-btn>
          <v-btn variant="outlined" to="/logistique/stock/nouveau"> Nouvelle entrée </v-btn>
          <v-btn variant="outlined" to="/logistique/factures/nouvelle"> Nouvelle facture </v-btn>
          <v-btn variant="outlined" to="/comptabilite/ecritures"> Écritures comptables </v-btn>
        </v-card-actions>
      </v-card>
    </v-col>
  </v-row>
</template>
