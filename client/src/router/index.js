import { createRouter, createWebHistory } from 'vue-router';
import DefaultLayout from '../layouts/DefaultLayout.vue';
import HomeView from '../views/HomeView.vue';
import NewEntryView from '../views/NewEntryView.vue';
import NewInvoiceView from '../views/NewInvoiceView.vue';
import AccountingImportView from '../views/AccountingImportView.vue';
import AccountingListView from '../views/AccountingListView.vue';
import AccountingNewView from '../views/AccountingNewView.vue';
import StockListView from '../views/StockListView.vue';
const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes: [
        { path: '/stock', redirect: '/logistique/stock' },
        { path: '/stock/nouveau', redirect: '/logistique/stock/nouveau' },
        { path: '/facture/nouvelle', redirect: '/logistique/factures/nouvelle' },
        {
            path: '/',
            component: DefaultLayout,
            children: [
                {
                    path: '',
                    name: 'home',
                    component: HomeView,
                    meta: { title: 'Accueil' },
                },
                {
                    path: 'logistique/stock',
                    name: 'logistique-stock',
                    component: StockListView,
                    meta: { title: 'Stock (chambres froides)' },
                },
                {
                    path: 'logistique/stock/nouveau',
                    name: 'logistique-stock-new',
                    component: NewEntryView,
                    meta: { title: 'Nouvelle entrée stock' },
                },
                {
                    path: 'logistique/factures/nouvelle',
                    name: 'logistique-invoice-new',
                    component: NewInvoiceView,
                    meta: { title: 'Nouvelle facture' },
                },
                {
                    path: 'comptabilite/ecritures',
                    name: 'comptabilite-ecritures',
                    component: AccountingListView,
                    meta: { title: 'Écritures comptables' },
                },
                {
                    path: 'comptabilite/ecritures/nouvelle',
                    name: 'comptabilite-ecriture-new',
                    component: AccountingNewView,
                    meta: { title: 'Nouvelle écriture' },
                },
                {
                    path: 'comptabilite/import-releve',
                    name: 'comptabilite-import-releve',
                    component: AccountingImportView,
                    meta: { title: 'Import relevé (OCR)' },
                },
            ],
        },
    ],
});
router.afterEach((to) => {
    const title = to.meta.title ?? 'PamExport';
    document.title = `${title} · PamExport`;
});
export default router;
