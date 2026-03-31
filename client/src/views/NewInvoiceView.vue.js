import { computed, onMounted, ref, watch, watchEffect } from 'vue';
import { useRouter } from 'vue-router';
import { createClient, listClients } from '../api/clients.js';
import { createInvoice, createInvoiceFifoCongelation, deleteInvoiceDraft, previewInvoiceFifoCongelation, validateInvoice, } from '../api/invoices.js';
import { listStorageEntries, quoteStorageCharge } from '../api/storageEntries.js';
import { tunnelLabel } from '../api/tunnels.js';
const router = useRouter();
const clients = ref([]);
const pickableEntries = ref([]);
const loadError = ref(null);
const loadingMeta = ref(true);
const loadingPickable = ref(false);
const clientId = ref(null);
const invoiceDate = ref(todayIso());
const step = ref(1);
const billingMode = ref(null);
/** --- FIFO congélation (principal) --- */
const fifoFrozenSpecies = ref('AUTRES');
const fifoCartonCountOut = ref(1);
const fifoTotalKg = ref('');
const fifoPreview = ref(null);
const fifoPreviewLoading = ref(false);
const fifoPreviewError = ref(null);
const lines = ref([{ storageEntryId: null, cartonCountOut: 1, billedWeightKg: '' }]);
const breakdowns = ref([]);
const breakdownLoading = ref(false);
const breakdownError = ref(null);
const submitting = ref(false);
const submitError = ref(null);
const snackbar = ref(false);
const snackbarText = ref('');
const newClientDialog = ref(false);
const newClientName = ref('');
const creatingClient = ref(false);
const newClientError = ref(null);
const invoicePreviewDialog = ref(false);
const previewKind = ref(null);
const previewRows = ref([]);
const previewTotalMru = ref(0);
const previewSubtitle = ref('');
const fifoSpeciesItems = [
    { title: 'Poulpe', value: 'POULPE' },
    { title: 'Calamar', value: 'CALAMAR' },
    { title: 'Autres', value: 'AUTRES' },
];
const SPECIES_ORDER = ['POULPE', 'CALAMAR', 'AUTRES'];
/** Espèces présentes dans le stock congélation facturable du client (étape 3 FIFO). */
const fifoSpeciesItemsForClient = computed(() => {
    const seen = new Set();
    for (const e of pickableEntries.value) {
        if (e.serviceType === 'CONGELATION' && e.frozenSpecies != null) {
            seen.add(e.frozenSpecies);
        }
    }
    return SPECIES_ORDER.filter((s) => seen.has(s)).map((value) => ({
        title: fifoSpeciesItems.find((x) => x.value === value).title,
        value,
    }));
});
function fifoSpeciesTitle(s) {
    return fifoSpeciesItems.find((x) => x.value === s)?.title ?? s;
}
function todayIso() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}
function entryLabel(e) {
    const loc = e.tunnel ? tunnelLabel(e.tunnel) : '—';
    const rem = e.remainingCartonCount ?? e.cartonCount;
    const kgRest = e.remainingWeightKg != null && e.remainingWeightKg !== ''
        ? ` · ${e.remainingWeightKg} kg rest.`
        : '';
    return `#${e.id} · ${e.productName} · ${rem}/${e.cartonCount} ctn${kgRest} · ${loc}`;
}
const clientItems = computed(() => clients.value.map((c) => ({ title: c.name, value: c.id })));
const selectedClientName = computed(() => {
    if (clientId.value == null)
        return '';
    return clients.value.find((c) => c.id === clientId.value)?.name ?? '';
});
const isManualBilling = computed(() => billingMode.value === 'MANUAL_STOCKAGE');
const stepSubtitle = computed(() => {
    if (step.value === 1)
        return 'Client et date de facture / sortie';
    if (step.value === 2)
        return 'Congélation ou stockage';
    if (step.value === 3) {
        if (billingMode.value === 'FIFO_CONGELATION')
            return 'Espèce (produit)';
        return 'Lots à inclure sur la facture';
    }
    return 'Cartons, poids et aperçu';
});
const canAdvanceStep1 = computed(() => clientId.value != null && /^\d{4}-\d{2}-\d{2}$/.test(invoiceDate.value));
const pickableFilteredCount = computed(() => {
    if (billingMode.value === 'MANUAL_STOCKAGE') {
        return pickableEntries.value.filter((e) => e.serviceType === 'STOCKAGE').length;
    }
    return 0;
});
/** Lots congélation encore facturables pour le client (pour l’étape espèce FIFO). */
const pickableCongelationSpeciesCount = computed(() => fifoSpeciesItemsForClient.value.length);
const hasPickableCongelation = computed(() => pickableCongelationSpeciesCount.value > 0);
const hasPickableStockage = computed(() => pickableEntries.value.some((e) => e.serviceType === 'STOCKAGE'));
const pickableHasInvoiceOptions = computed(() => hasPickableCongelation.value || hasPickableStockage.value);
const canAdvanceStep3 = computed(() => {
    const mode = billingMode.value;
    if (mode === 'FIFO_CONGELATION') {
        if (loadingPickable.value)
            return false;
        const items = fifoSpeciesItemsForClient.value;
        if (items.length === 0)
            return false;
        return items.some((i) => i.value === fifoFrozenSpecies.value);
    }
    if (mode === 'MANUAL_STOCKAGE') {
        if (pickableFilteredCount.value === 0)
            return false;
        if (lines.value.length === 0)
            return false;
        const ids = lines.value.map((l) => l.storageEntryId);
        if (ids.some((id) => id == null))
            return false;
        if (new Set(ids).size !== ids.length)
            return false;
        return true;
    }
    return false;
});
const canGoNext = computed(() => {
    if (step.value === 1)
        return canAdvanceStep1.value;
    if (step.value === 2) {
        if (loadingPickable.value || clientId.value == null)
            return false;
        return billingMode.value != null;
    }
    if (step.value === 3)
        return canAdvanceStep3.value;
    return false;
});
function goNextStep() {
    if (!canGoNext.value || step.value >= 4)
        return;
    step.value += 1;
}
function goPrevStep() {
    if (step.value <= 1)
        return;
    step.value -= 1;
}
function formatDateFr(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso))
        return iso;
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
}
function openFifoInvoicePreview() {
    submitError.value = null;
    if (fifoSubmitDisabled.value || !fifoPreview.value || fifoPreview.value.lines.length === 0) {
        return;
    }
    const speciesLabel = fifoSpeciesTitle(fifoFrozenSpecies.value);
    previewSubtitle.value = `Congélation — sortie FIFO · ${speciesLabel}`;
    previewRows.value = fifoPreview.value.lines.map((row) => ({
        lotId: row.storageEntryId,
        productName: row.productName,
        entryDate: row.entryDate,
        detail: `Sem. facturables : ${row.breakdown.billableWeeks} · ${row.breakdown.rateMruPerKgWeek} MRU/kg/sem.`,
        cartons: row.cartonCountOut,
        kg: row.billedWeightKg,
        mru: row.breakdown.totalMru,
    }));
    previewTotalMru.value = fifoPreview.value.totalMru;
    previewKind.value = 'fifo';
    invoicePreviewDialog.value = true;
}
function openManualInvoicePreview() {
    submitError.value = null;
    if (clientId.value == null) {
        submitError.value = 'Choisissez un client';
        return;
    }
    const rows = [];
    for (let i = 0; i < lines.value.length; i++) {
        const entry = selectedEntry(i);
        const b = breakdowns.value[i];
        const ln = lines.value[i];
        if (!entry || !b || ln.storageEntryId == null) {
            submitError.value = 'Complétez chaque ligne (lot, cartons, kg) et attendez le calcul du tarif.';
            return;
        }
        const svc = entry.serviceType === 'CONGELATION'
            ? `Congélation · ${entry.frozenSpecies ?? '—'}`
            : 'Stockage';
        rows.push({
            lotId: entry.id,
            productName: entry.productName,
            entryDate: entry.entryDate,
            detail: `${svc} · sem. ${b.billableWeeks} · ${b.rateMruPerKgWeek} MRU/kg/sem.`,
            cartons: ln.cartonCountOut,
            kg: ln.billedWeightKg.trim(),
            mru: b.totalMru,
        });
    }
    if (rows.length === 0 || totalMruPreview.value <= 0) {
        submitError.value = 'Aucune ligne valide ou total MRU nul.';
        return;
    }
    previewSubtitle.value = 'Saisie manuelle par lot';
    previewRows.value = rows;
    previewTotalMru.value = totalMruPreview.value;
    previewKind.value = 'manual';
    invoicePreviewDialog.value = true;
}
async function confirmInvoiceAfterPreview() {
    if (previewKind.value === 'fifo') {
        await submitFifoInvoice();
    }
    else if (previewKind.value === 'manual') {
        await submitManualInvoice();
    }
}
function closeInvoicePreviewDialog() {
    invoicePreviewDialog.value = false;
    submitError.value = null;
}
const usedEntryIds = computed(() => {
    const s = new Set();
    for (const ln of lines.value) {
        if (ln.storageEntryId != null)
            s.add(ln.storageEntryId);
    }
    return s;
});
function pickableItemsForLine(lineIndex) {
    let pool = pickableEntries.value.filter((e) => e.id === lines.value[lineIndex]?.storageEntryId || !usedEntryIds.value.has(e.id));
    const mode = billingMode.value;
    if (mode === 'MANUAL_STOCKAGE') {
        pool = pool.filter((e) => e.serviceType === 'STOCKAGE');
    }
    return pool.map((e) => ({ title: entryLabel(e), value: e.id }));
}
function selectedEntry(lineIndex) {
    const id = lines.value[lineIndex]?.storageEntryId;
    if (id == null)
        return undefined;
    return pickableEntries.value.find((e) => e.id === id);
}
async function loadMeta() {
    loadingMeta.value = true;
    loadError.value = null;
    try {
        clients.value = await listClients();
    }
    catch (e) {
        loadError.value = e instanceof Error ? e.message : 'Impossible de charger les clients';
    }
    finally {
        loadingMeta.value = false;
    }
}
async function loadPickable() {
    if (clientId.value == null) {
        pickableEntries.value = [];
        return;
    }
    loadingPickable.value = true;
    try {
        pickableEntries.value = await listStorageEntries({
            clientId: clientId.value,
            pickable: true,
        });
    }
    catch (e) {
        loadError.value = e instanceof Error ? e.message : 'Impossible de charger les lots';
        pickableEntries.value = [];
    }
    finally {
        loadingPickable.value = false;
    }
}
onMounted(loadMeta);
watch(clientId, () => {
    step.value = 1;
    billingMode.value = null;
    lines.value = [{ storageEntryId: null, cartonCountOut: 1, billedWeightKg: '' }];
    breakdowns.value = [];
    fifoPreview.value = null;
    fifoPreviewError.value = null;
    loadPickable();
});
watch(billingMode, (n, o) => {
    if (n === o)
        return;
    fifoPreview.value = null;
    fifoPreviewError.value = null;
    if (n === 'FIFO_CONGELATION' || n === 'MANUAL_STOCKAGE') {
        lines.value = [{ storageEntryId: null, cartonCountOut: 1, billedWeightKg: '' }];
        breakdowns.value = [];
    }
    if (n === 'FIFO_CONGELATION' && o === 'MANUAL_STOCKAGE') {
        fifoCartonCountOut.value = 1;
        fifoTotalKg.value = '';
    }
});
watchEffect(() => {
    if (billingMode.value !== 'FIFO_CONGELATION')
        return;
    const items = fifoSpeciesItemsForClient.value;
    if (items.length === 0)
        return;
    if (!items.some((i) => i.value === fifoFrozenSpecies.value)) {
        fifoFrozenSpecies.value = items[0].value;
    }
});
/** Étape 2 : n’afficher que les modes pour lesquels le client a du stock ; forcer le mode s’il n’y en a qu’un. */
watchEffect(() => {
    if (clientId.value == null || loadingPickable.value)
        return;
    const c = hasPickableCongelation.value;
    const s = hasPickableStockage.value;
    if (!c && !s) {
        billingMode.value = null;
        return;
    }
    if (c && !s) {
        billingMode.value = 'FIFO_CONGELATION';
        return;
    }
    if (!c && s) {
        billingMode.value = 'MANUAL_STOCKAGE';
        return;
    }
    const cur = billingMode.value;
    if (cur !== 'FIFO_CONGELATION' && cur !== 'MANUAL_STOCKAGE') {
        billingMode.value = null;
    }
});
let fifoPreviewTimer = null;
async function runFifoPreview() {
    fifoPreviewError.value = null;
    fifoPreview.value = null;
    if (clientId.value == null || !/^\d{4}-\d{2}-\d{2}$/.test(invoiceDate.value)) {
        return;
    }
    const cc = Number(fifoCartonCountOut.value);
    const kg = Number(fifoTotalKg.value.replace(',', '.'));
    if (!Number.isInteger(cc) || cc < 1 || !(kg > 0) || !Number.isFinite(kg)) {
        return;
    }
    fifoPreviewLoading.value = true;
    try {
        fifoPreview.value = await previewInvoiceFifoCongelation({
            clientId: clientId.value,
            invoiceDate: invoiceDate.value,
            frozenSpecies: fifoFrozenSpecies.value,
            cartonCountOut: cc,
            billedWeightKg: fifoTotalKg.value.trim().replace(',', '.'),
        });
    }
    catch (e) {
        fifoPreviewError.value = e instanceof Error ? e.message : 'Aperçu impossible';
        fifoPreview.value = null;
    }
    finally {
        fifoPreviewLoading.value = false;
    }
}
watch([clientId, invoiceDate, fifoFrozenSpecies, fifoCartonCountOut, fifoTotalKg], () => {
    if (fifoPreviewTimer)
        clearTimeout(fifoPreviewTimer);
    fifoPreviewTimer = setTimeout(() => {
        void runFifoPreview();
    }, 400);
});
watch([lines, invoiceDate, clientId, pickableEntries], async () => {
    breakdownError.value = null;
    const n = lines.value.length;
    const next = Array(n).fill(null);
    if (clientId.value == null) {
        breakdowns.value = next;
        return;
    }
    breakdownLoading.value = true;
    try {
        for (let i = 0; i < n; i++) {
            const ln = lines.value[i];
            const entry = pickableEntries.value.find((e) => e.id === ln.storageEntryId);
            const w = Number(ln.billedWeightKg.replace(',', '.'));
            if (!entry ||
                !(w > 0) ||
                !Number.isFinite(w) ||
                !/^\d{4}-\d{2}-\d{2}$/.test(invoiceDate.value)) {
                next[i] = null;
                continue;
            }
            let frozenSpecies = entry.frozenSpecies;
            const serviceType = entry.serviceType;
            if (serviceType === 'STOCKAGE')
                frozenSpecies = null;
            try {
                next[i] = await quoteStorageCharge({
                    serviceType,
                    frozenSpecies,
                    weightKg: w,
                    entryDate: entry.entryDate,
                    exitDate: invoiceDate.value,
                });
            }
            catch {
                next[i] = null;
            }
        }
        breakdowns.value = next;
    }
    finally {
        breakdownLoading.value = false;
    }
}, { deep: true });
function addLine() {
    lines.value.push({ storageEntryId: null, cartonCountOut: 1, billedWeightKg: '' });
}
function removeLine(i) {
    if (lines.value.length <= 1)
        return;
    lines.value.splice(i, 1);
}
const totalMruPreview = computed(() => {
    let t = 0;
    for (const b of breakdowns.value) {
        if (b)
            t += b.totalMru;
    }
    return Math.round(t * 100) / 100;
});
async function submitNewClient() {
    newClientError.value = null;
    const name = newClientName.value.trim();
    if (!name) {
        newClientError.value = 'Nom requis';
        return;
    }
    creatingClient.value = true;
    try {
        const row = await createClient({ name });
        clients.value = [...clients.value, row].sort((a, b) => a.name.localeCompare(b.name));
        clientId.value = row.id;
        newClientDialog.value = false;
        newClientName.value = '';
        snackbarText.value = 'Client créé';
        snackbar.value = true;
    }
    catch (e) {
        newClientError.value = e instanceof Error ? e.message : 'Erreur';
    }
    finally {
        creatingClient.value = false;
    }
}
async function submitFifoInvoice() {
    submitError.value = null;
    if (clientId.value == null) {
        submitError.value = 'Choisissez un client';
        return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(invoiceDate.value)) {
        submitError.value = 'Date de facture invalide';
        return;
    }
    const cc = Number(fifoCartonCountOut.value);
    const kgStr = fifoTotalKg.value.trim().replace(',', '.');
    const kg = Number(kgStr);
    if (!Number.isInteger(cc) || cc < 1) {
        submitError.value = 'Nombre de cartons sortis invalide';
        return;
    }
    if (!(kg > 0) || !Number.isFinite(kg)) {
        submitError.value = 'Poids total facturé (kg) requis';
        return;
    }
    submitting.value = true;
    let draftId = null;
    try {
        const draft = await createInvoiceFifoCongelation({
            clientId: clientId.value,
            invoiceDate: invoiceDate.value,
            frozenSpecies: fifoFrozenSpecies.value,
            cartonCountOut: cc,
            billedWeightKg: kgStr,
        });
        draftId = draft.id;
        const validated = await validateInvoice(draft.id);
        snackbarText.value = `Facture ${validated.invoiceNumber ?? '#' + validated.id} validée — ${validated.totalMru} MRU`;
        snackbar.value = true;
        invoicePreviewDialog.value = false;
        previewKind.value = null;
        await router.push({ name: 'logistique-stock' });
    }
    catch (e) {
        submitError.value = e instanceof Error ? e.message : 'Enregistrement impossible';
        if (draftId != null) {
            try {
                await deleteInvoiceDraft(draftId);
            }
            catch {
                /* brouillon laissé si suppression impossible */
            }
        }
    }
    finally {
        submitting.value = false;
    }
}
async function submitManualInvoice() {
    submitError.value = null;
    if (clientId.value == null) {
        submitError.value = 'Choisissez un client';
        return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(invoiceDate.value)) {
        submitError.value = 'Date de facture invalide';
        return;
    }
    const payloadLines = [];
    const seenLots = new Set();
    for (let i = 0; i < lines.value.length; i++) {
        const ln = lines.value[i];
        const entry = selectedEntry(i);
        if (ln.storageEntryId == null || !entry) {
            submitError.value = 'Chaque ligne doit avoir un lot sélectionné';
            return;
        }
        if (seenLots.has(ln.storageEntryId)) {
            submitError.value =
                'Un même lot ne peut apparaître qu’une fois par facture (fusionnez les quantités sur une ligne).';
            return;
        }
        seenLots.add(ln.storageEntryId);
        if (!Number.isInteger(ln.cartonCountOut) || ln.cartonCountOut < 1) {
            submitError.value = 'Nombre de cartons sortis invalide';
            return;
        }
        const rem = entry.remainingCartonCount ?? entry.cartonCount;
        if (ln.cartonCountOut > rem) {
            submitError.value = `Ligne ${i + 1} : pas assez de cartons (restant ${rem})`;
            return;
        }
        const wStr = ln.billedWeightKg.trim().replace(',', '.');
        const w = Number(wStr);
        if (!(w > 0) || !Number.isFinite(w)) {
            submitError.value = `Ligne ${i + 1} : poids facturé (kg) requis`;
            return;
        }
        payloadLines.push({
            storageEntryId: ln.storageEntryId,
            cartonCountOut: ln.cartonCountOut,
            billedWeightKg: wStr,
        });
    }
    submitting.value = true;
    let draftId = null;
    try {
        const draft = await createInvoice({
            clientId: clientId.value,
            invoiceDate: invoiceDate.value,
            lines: payloadLines,
        });
        draftId = draft.id;
        const validated = await validateInvoice(draft.id);
        snackbarText.value = `Facture ${validated.invoiceNumber ?? '#' + validated.id} validée — ${validated.totalMru} MRU`;
        snackbar.value = true;
        invoicePreviewDialog.value = false;
        previewKind.value = null;
        await router.push({ name: 'logistique-stock' });
    }
    catch (e) {
        submitError.value = e instanceof Error ? e.message : 'Enregistrement impossible';
        if (draftId != null) {
            try {
                await deleteInvoiceDraft(draftId);
            }
            catch {
                /* brouillon laissé si suppression impossible */
            }
        }
    }
    finally {
        submitting.value = false;
    }
}
const fifoSubmitDisabled = computed(() => {
    if (clientId.value == null)
        return true;
    const cc = Number(fifoCartonCountOut.value);
    const kg = Number(fifoTotalKg.value.replace(',', '.'));
    if (!Number.isInteger(cc) || cc < 1 || !(kg > 0))
        return true;
    return fifoPreview.value == null || fifoPreviewError.value != null;
});
const manualPreviewDisabled = computed(() => {
    if (clientId.value == null)
        return true;
    for (let i = 0; i < lines.value.length; i++) {
        if (!selectedEntry(i) || !breakdowns.value[i])
            return true;
    }
    return totalMruPreview.value <= 0;
});
const __VLS_ctx = {
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
__VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
__VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
    ...{ class: "d-flex flex-wrap align-center justify-space-between gap-4 mb-4" },
});
/** @type {__VLS_StyleScopedClasses['d-flex']} */ ;
/** @type {__VLS_StyleScopedClasses['flex-wrap']} */ ;
/** @type {__VLS_StyleScopedClasses['align-center']} */ ;
/** @type {__VLS_StyleScopedClasses['justify-space-between']} */ ;
/** @type {__VLS_StyleScopedClasses['gap-4']} */ ;
/** @type {__VLS_StyleScopedClasses['mb-4']} */ ;
__VLS_asFunctionalElement1(__VLS_intrinsics.h1, __VLS_intrinsics.h1)({
    ...{ class: "text-h5" },
});
/** @type {__VLS_StyleScopedClasses['text-h5']} */ ;
let __VLS_0;
/** @ts-ignore @type {typeof __VLS_components.vBtn | typeof __VLS_components.VBtn | typeof __VLS_components.vBtn | typeof __VLS_components.VBtn} */
vBtn;
// @ts-ignore
const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    variant: "text",
    to: ({ name: 'logistique-stock' }),
}));
const __VLS_2 = __VLS_1({
    variant: "text",
    to: ({ name: 'logistique-stock' }),
}, ...__VLS_functionalComponentArgsRest(__VLS_1));
const { default: __VLS_5 } = __VLS_3.slots;
var __VLS_3;
if (__VLS_ctx.loadError) {
    let __VLS_6;
    /** @ts-ignore @type {typeof __VLS_components.vAlert | typeof __VLS_components.VAlert} */
    vAlert;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        type: "error",
        ...{ class: "mb-4" },
        text: (__VLS_ctx.loadError),
    }));
    const __VLS_8 = __VLS_7({
        type: "error",
        ...{ class: "mb-4" },
        text: (__VLS_ctx.loadError),
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    /** @type {__VLS_StyleScopedClasses['mb-4']} */ ;
}
if (!__VLS_ctx.loadingMeta) {
    let __VLS_11;
    /** @ts-ignore @type {typeof __VLS_components.vCard | typeof __VLS_components.VCard | typeof __VLS_components.vCard | typeof __VLS_components.VCard} */
    vCard;
    // @ts-ignore
    const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
        maxWidth: "960",
        elevation: "2",
        ...{ class: "pa-2 mb-6" },
    }));
    const __VLS_13 = __VLS_12({
        maxWidth: "960",
        elevation: "2",
        ...{ class: "pa-2 mb-6" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_12));
    /** @type {__VLS_StyleScopedClasses['pa-2']} */ ;
    /** @type {__VLS_StyleScopedClasses['mb-6']} */ ;
    const { default: __VLS_16 } = __VLS_14.slots;
    let __VLS_17;
    /** @ts-ignore @type {typeof __VLS_components.vCardTitle | typeof __VLS_components.VCardTitle | typeof __VLS_components.vCardTitle | typeof __VLS_components.VCardTitle} */
    vCardTitle;
    // @ts-ignore
    const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
        ...{ class: "text-subtitle-1" },
    }));
    const __VLS_19 = __VLS_18({
        ...{ class: "text-subtitle-1" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_18));
    /** @type {__VLS_StyleScopedClasses['text-subtitle-1']} */ ;
    const { default: __VLS_22 } = __VLS_20.slots;
    // @ts-ignore
    [loadError, loadError, loadingMeta,];
    var __VLS_20;
    let __VLS_23;
    /** @ts-ignore @type {typeof __VLS_components.vCardSubtitle | typeof __VLS_components.VCardSubtitle | typeof __VLS_components.vCardSubtitle | typeof __VLS_components.VCardSubtitle} */
    vCardSubtitle;
    // @ts-ignore
    const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
        ...{ class: "text-wrap" },
    }));
    const __VLS_25 = __VLS_24({
        ...{ class: "text-wrap" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_24));
    /** @type {__VLS_StyleScopedClasses['text-wrap']} */ ;
    const { default: __VLS_28 } = __VLS_26.slots;
    (__VLS_ctx.step);
    (__VLS_ctx.stepSubtitle);
    // @ts-ignore
    [step, stepSubtitle,];
    var __VLS_26;
    let __VLS_29;
    /** @ts-ignore @type {typeof __VLS_components.vCardText | typeof __VLS_components.VCardText | typeof __VLS_components.vCardText | typeof __VLS_components.VCardText} */
    vCardText;
    // @ts-ignore
    const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({}));
    const __VLS_31 = __VLS_30({}, ...__VLS_functionalComponentArgsRest(__VLS_30));
    const { default: __VLS_34 } = __VLS_32.slots;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "d-flex flex-wrap gap-2 mb-6" },
    });
    /** @type {__VLS_StyleScopedClasses['d-flex']} */ ;
    /** @type {__VLS_StyleScopedClasses['flex-wrap']} */ ;
    /** @type {__VLS_StyleScopedClasses['gap-2']} */ ;
    /** @type {__VLS_StyleScopedClasses['mb-6']} */ ;
    for (const [n] of __VLS_vFor((4))) {
        let __VLS_35;
        /** @ts-ignore @type {typeof __VLS_components.vChip | typeof __VLS_components.VChip | typeof __VLS_components.vChip | typeof __VLS_components.VChip} */
        vChip;
        // @ts-ignore
        const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
            key: (n),
            color: (__VLS_ctx.step === n ? 'primary' : undefined),
            variant: (__VLS_ctx.step === n ? 'flat' : 'tonal'),
            size: "small",
        }));
        const __VLS_37 = __VLS_36({
            key: (n),
            color: (__VLS_ctx.step === n ? 'primary' : undefined),
            variant: (__VLS_ctx.step === n ? 'flat' : 'tonal'),
            size: "small",
        }, ...__VLS_functionalComponentArgsRest(__VLS_36));
        const { default: __VLS_40 } = __VLS_38.slots;
        (n);
        (['Client', 'Prestation', 'Produit', 'Quantités'][n - 1]);
        // @ts-ignore
        [step, step,];
        var __VLS_38;
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
    __VLS_asFunctionalDirective(__VLS_directives.vShow, {})(null, { ...__VLS_directiveBindingRestFields, value: (__VLS_ctx.step === 1) }, null, null);
    let __VLS_41;
    /** @ts-ignore @type {typeof __VLS_components.vRow | typeof __VLS_components.VRow | typeof __VLS_components.vRow | typeof __VLS_components.VRow} */
    vRow;
    // @ts-ignore
    const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({}));
    const __VLS_43 = __VLS_42({}, ...__VLS_functionalComponentArgsRest(__VLS_42));
    const { default: __VLS_46 } = __VLS_44.slots;
    let __VLS_47;
    /** @ts-ignore @type {typeof __VLS_components.vCol | typeof __VLS_components.VCol | typeof __VLS_components.vCol | typeof __VLS_components.VCol} */
    vCol;
    // @ts-ignore
    const __VLS_48 = __VLS_asFunctionalComponent1(__VLS_47, new __VLS_47({
        cols: "12",
        md: "6",
    }));
    const __VLS_49 = __VLS_48({
        cols: "12",
        md: "6",
    }, ...__VLS_functionalComponentArgsRest(__VLS_48));
    const { default: __VLS_52 } = __VLS_50.slots;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "d-flex align-start gap-2" },
    });
    /** @type {__VLS_StyleScopedClasses['d-flex']} */ ;
    /** @type {__VLS_StyleScopedClasses['align-start']} */ ;
    /** @type {__VLS_StyleScopedClasses['gap-2']} */ ;
    let __VLS_53;
    /** @ts-ignore @type {typeof __VLS_components.vSelect | typeof __VLS_components.VSelect} */
    vSelect;
    // @ts-ignore
    const __VLS_54 = __VLS_asFunctionalComponent1(__VLS_53, new __VLS_53({
        modelValue: (__VLS_ctx.clientId),
        items: (__VLS_ctx.clientItems),
        itemTitle: "title",
        itemValue: "value",
        label: "Entreprise (client)",
        clearable: true,
        hideDetails: "auto",
        density: "comfortable",
        ...{ class: "flex-grow-1" },
    }));
    const __VLS_55 = __VLS_54({
        modelValue: (__VLS_ctx.clientId),
        items: (__VLS_ctx.clientItems),
        itemTitle: "title",
        itemValue: "value",
        label: "Entreprise (client)",
        clearable: true,
        hideDetails: "auto",
        density: "comfortable",
        ...{ class: "flex-grow-1" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_54));
    /** @type {__VLS_StyleScopedClasses['flex-grow-1']} */ ;
    let __VLS_58;
    /** @ts-ignore @type {typeof __VLS_components.vBtn | typeof __VLS_components.VBtn} */
    vBtn;
    // @ts-ignore
    const __VLS_59 = __VLS_asFunctionalComponent1(__VLS_58, new __VLS_58({
        ...{ 'onClick': {} },
        ...{ class: "mt-1" },
        icon: "mdi-account-plus",
        variant: "tonal",
    }));
    const __VLS_60 = __VLS_59({
        ...{ 'onClick': {} },
        ...{ class: "mt-1" },
        icon: "mdi-account-plus",
        variant: "tonal",
    }, ...__VLS_functionalComponentArgsRest(__VLS_59));
    let __VLS_63;
    const __VLS_64 = ({ click: {} },
        { onClick: (...[$event]) => {
                if (!(!__VLS_ctx.loadingMeta))
                    return;
                __VLS_ctx.newClientDialog = true;
                // @ts-ignore
                [step, clientId, clientItems, newClientDialog,];
            } });
    /** @type {__VLS_StyleScopedClasses['mt-1']} */ ;
    var __VLS_61;
    var __VLS_62;
    // @ts-ignore
    [];
    var __VLS_50;
    let __VLS_65;
    /** @ts-ignore @type {typeof __VLS_components.vCol | typeof __VLS_components.VCol | typeof __VLS_components.vCol | typeof __VLS_components.VCol} */
    vCol;
    // @ts-ignore
    const __VLS_66 = __VLS_asFunctionalComponent1(__VLS_65, new __VLS_65({
        cols: "12",
        md: "6",
    }));
    const __VLS_67 = __VLS_66({
        cols: "12",
        md: "6",
    }, ...__VLS_functionalComponentArgsRest(__VLS_66));
    const { default: __VLS_70 } = __VLS_68.slots;
    let __VLS_71;
    /** @ts-ignore @type {typeof __VLS_components.vTextField | typeof __VLS_components.VTextField} */
    vTextField;
    // @ts-ignore
    const __VLS_72 = __VLS_asFunctionalComponent1(__VLS_71, new __VLS_71({
        modelValue: (__VLS_ctx.invoiceDate),
        label: "Date de facture / sortie",
        type: "date",
        hideDetails: "auto",
        density: "comfortable",
    }));
    const __VLS_73 = __VLS_72({
        modelValue: (__VLS_ctx.invoiceDate),
        label: "Date de facture / sortie",
        type: "date",
        hideDetails: "auto",
        density: "comfortable",
    }, ...__VLS_functionalComponentArgsRest(__VLS_72));
    // @ts-ignore
    [invoiceDate,];
    var __VLS_68;
    // @ts-ignore
    [];
    var __VLS_44;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
    __VLS_asFunctionalDirective(__VLS_directives.vShow, {})(null, { ...__VLS_directiveBindingRestFields, value: (__VLS_ctx.step === 2) }, null, null);
    if (__VLS_ctx.clientId != null && !__VLS_ctx.loadingPickable && !__VLS_ctx.pickableHasInvoiceOptions) {
        let __VLS_76;
        /** @ts-ignore @type {typeof __VLS_components.vAlert | typeof __VLS_components.VAlert} */
        vAlert;
        // @ts-ignore
        const __VLS_77 = __VLS_asFunctionalComponent1(__VLS_76, new __VLS_76({
            type: "warning",
            density: "compact",
            ...{ class: "mb-4" },
            text: "Aucun lot facturable (congélation ni stockage) pour ce client. Revenez à l’étape précédente ou enregistrez des entrées.",
        }));
        const __VLS_78 = __VLS_77({
            type: "warning",
            density: "compact",
            ...{ class: "mb-4" },
            text: "Aucun lot facturable (congélation ni stockage) pour ce client. Revenez à l’étape précédente ou enregistrez des entrées.",
        }, ...__VLS_functionalComponentArgsRest(__VLS_77));
        /** @type {__VLS_StyleScopedClasses['mb-4']} */ ;
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "text-body-2 text-medium-emphasis mb-4" },
        });
        /** @type {__VLS_StyleScopedClasses['text-body-2']} */ ;
        /** @type {__VLS_StyleScopedClasses['text-medium-emphasis']} */ ;
        /** @type {__VLS_StyleScopedClasses['mb-4']} */ ;
        if (__VLS_ctx.hasPickableCongelation && __VLS_ctx.hasPickableStockage) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
        }
        else if (__VLS_ctx.hasPickableCongelation) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
        }
        else {
            __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
        }
    }
    let __VLS_81;
    /** @ts-ignore @type {typeof __VLS_components.vRadioGroup | typeof __VLS_components.VRadioGroup | typeof __VLS_components.vRadioGroup | typeof __VLS_components.VRadioGroup} */
    vRadioGroup;
    // @ts-ignore
    const __VLS_82 = __VLS_asFunctionalComponent1(__VLS_81, new __VLS_81({
        modelValue: (__VLS_ctx.billingMode),
        hideDetails: true,
        density: "comfortable",
        disabled: (__VLS_ctx.loadingPickable || !__VLS_ctx.pickableHasInvoiceOptions),
    }));
    const __VLS_83 = __VLS_82({
        modelValue: (__VLS_ctx.billingMode),
        hideDetails: true,
        density: "comfortable",
        disabled: (__VLS_ctx.loadingPickable || !__VLS_ctx.pickableHasInvoiceOptions),
    }, ...__VLS_functionalComponentArgsRest(__VLS_82));
    const { default: __VLS_86 } = __VLS_84.slots;
    if (__VLS_ctx.hasPickableCongelation) {
        let __VLS_87;
        /** @ts-ignore @type {typeof __VLS_components.vRadio | typeof __VLS_components.VRadio | typeof __VLS_components.vRadio | typeof __VLS_components.VRadio} */
        vRadio;
        // @ts-ignore
        const __VLS_88 = __VLS_asFunctionalComponent1(__VLS_87, new __VLS_87({
            value: "FIFO_CONGELATION",
            ...{ class: "align-start mb-4" },
        }));
        const __VLS_89 = __VLS_88({
            value: "FIFO_CONGELATION",
            ...{ class: "align-start mb-4" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_88));
        /** @type {__VLS_StyleScopedClasses['align-start']} */ ;
        /** @type {__VLS_StyleScopedClasses['mb-4']} */ ;
        const { default: __VLS_92 } = __VLS_90.slots;
        {
            const { label: __VLS_93 } = __VLS_90.slots;
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "font-weight-medium" },
            });
            /** @type {__VLS_StyleScopedClasses['font-weight-medium']} */ ;
            if (__VLS_ctx.hasPickableStockage) {
                let __VLS_94;
                /** @ts-ignore @type {typeof __VLS_components.vChip | typeof __VLS_components.VChip | typeof __VLS_components.vChip | typeof __VLS_components.VChip} */
                vChip;
                // @ts-ignore
                const __VLS_95 = __VLS_asFunctionalComponent1(__VLS_94, new __VLS_94({
                    size: "x-small",
                    color: "primary",
                    variant: "flat",
                    ...{ class: "ms-2" },
                }));
                const __VLS_96 = __VLS_95({
                    size: "x-small",
                    color: "primary",
                    variant: "flat",
                    ...{ class: "ms-2" },
                }, ...__VLS_functionalComponentArgsRest(__VLS_95));
                /** @type {__VLS_StyleScopedClasses['ms-2']} */ ;
                const { default: __VLS_99 } = __VLS_97.slots;
                // @ts-ignore
                [step, clientId, loadingPickable, loadingPickable, pickableHasInvoiceOptions, pickableHasInvoiceOptions, hasPickableCongelation, hasPickableCongelation, hasPickableCongelation, hasPickableStockage, hasPickableStockage, billingMode,];
                var __VLS_97;
            }
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "text-caption text-medium-emphasis d-block mt-1" },
            });
            /** @type {__VLS_StyleScopedClasses['text-caption']} */ ;
            /** @type {__VLS_StyleScopedClasses['text-medium-emphasis']} */ ;
            /** @type {__VLS_StyleScopedClasses['d-block']} */ ;
            /** @type {__VLS_StyleScopedClasses['mt-1']} */ ;
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        var __VLS_90;
    }
    if (__VLS_ctx.hasPickableStockage) {
        let __VLS_100;
        /** @ts-ignore @type {typeof __VLS_components.vRadio | typeof __VLS_components.VRadio | typeof __VLS_components.vRadio | typeof __VLS_components.VRadio} */
        vRadio;
        // @ts-ignore
        const __VLS_101 = __VLS_asFunctionalComponent1(__VLS_100, new __VLS_100({
            value: "MANUAL_STOCKAGE",
            ...{ class: "align-start" },
        }));
        const __VLS_102 = __VLS_101({
            value: "MANUAL_STOCKAGE",
            ...{ class: "align-start" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_101));
        /** @type {__VLS_StyleScopedClasses['align-start']} */ ;
        const { default: __VLS_105 } = __VLS_103.slots;
        {
            const { label: __VLS_106 } = __VLS_103.slots;
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "font-weight-medium" },
            });
            /** @type {__VLS_StyleScopedClasses['font-weight-medium']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "text-caption text-medium-emphasis d-block mt-1" },
            });
            /** @type {__VLS_StyleScopedClasses['text-caption']} */ ;
            /** @type {__VLS_StyleScopedClasses['text-medium-emphasis']} */ ;
            /** @type {__VLS_StyleScopedClasses['d-block']} */ ;
            /** @type {__VLS_StyleScopedClasses['mt-1']} */ ;
            // @ts-ignore
            [hasPickableStockage,];
        }
        // @ts-ignore
        [];
        var __VLS_103;
    }
    // @ts-ignore
    [];
    var __VLS_84;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
    __VLS_asFunctionalDirective(__VLS_directives.vShow, {})(null, { ...__VLS_directiveBindingRestFields, value: (__VLS_ctx.step === 3 && __VLS_ctx.billingMode === 'FIFO_CONGELATION') }, null, null);
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "text-body-2 text-medium-emphasis mb-4" },
    });
    /** @type {__VLS_StyleScopedClasses['text-body-2']} */ ;
    /** @type {__VLS_StyleScopedClasses['text-medium-emphasis']} */ ;
    /** @type {__VLS_StyleScopedClasses['mb-4']} */ ;
    if (__VLS_ctx.clientId != null && !__VLS_ctx.loadingPickable && __VLS_ctx.pickableCongelationSpeciesCount === 0) {
        let __VLS_107;
        /** @ts-ignore @type {typeof __VLS_components.vAlert | typeof __VLS_components.VAlert} */
        vAlert;
        // @ts-ignore
        const __VLS_108 = __VLS_asFunctionalComponent1(__VLS_107, new __VLS_107({
            type: "warning",
            density: "compact",
            ...{ class: "mb-4" },
            text: "Aucun lot congélation facturable pour ce client. Revenez en arrière ou vérifiez les entrées.",
        }));
        const __VLS_109 = __VLS_108({
            type: "warning",
            density: "compact",
            ...{ class: "mb-4" },
            text: "Aucun lot congélation facturable pour ce client. Revenez en arrière ou vérifiez les entrées.",
        }, ...__VLS_functionalComponentArgsRest(__VLS_108));
        /** @type {__VLS_StyleScopedClasses['mb-4']} */ ;
    }
    let __VLS_112;
    /** @ts-ignore @type {typeof __VLS_components.vSelect | typeof __VLS_components.VSelect} */
    vSelect;
    // @ts-ignore
    const __VLS_113 = __VLS_asFunctionalComponent1(__VLS_112, new __VLS_112({
        modelValue: (__VLS_ctx.fifoFrozenSpecies),
        items: (__VLS_ctx.fifoSpeciesItemsForClient),
        itemTitle: "title",
        itemValue: "value",
        label: "Espèce (produit congélation)",
        disabled: (__VLS_ctx.clientId == null || __VLS_ctx.loadingPickable || __VLS_ctx.fifoSpeciesItemsForClient.length === 0),
        loading: (__VLS_ctx.loadingPickable),
        hideDetails: "auto",
        density: "comfortable",
        maxWidth: "420",
        noDataText: "Aucune espèce en stock congélation",
    }));
    const __VLS_114 = __VLS_113({
        modelValue: (__VLS_ctx.fifoFrozenSpecies),
        items: (__VLS_ctx.fifoSpeciesItemsForClient),
        itemTitle: "title",
        itemValue: "value",
        label: "Espèce (produit congélation)",
        disabled: (__VLS_ctx.clientId == null || __VLS_ctx.loadingPickable || __VLS_ctx.fifoSpeciesItemsForClient.length === 0),
        loading: (__VLS_ctx.loadingPickable),
        hideDetails: "auto",
        density: "comfortable",
        maxWidth: "420",
        noDataText: "Aucune espèce en stock congélation",
    }, ...__VLS_functionalComponentArgsRest(__VLS_113));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
    __VLS_asFunctionalDirective(__VLS_directives.vShow, {})(null, { ...__VLS_directiveBindingRestFields, value: (__VLS_ctx.step === 3 && __VLS_ctx.isManualBilling) }, null, null);
    if (__VLS_ctx.clientId != null && !__VLS_ctx.loadingPickable && __VLS_ctx.pickableFilteredCount === 0) {
        let __VLS_117;
        /** @ts-ignore @type {typeof __VLS_components.vAlert | typeof __VLS_components.VAlert} */
        vAlert;
        // @ts-ignore
        const __VLS_118 = __VLS_asFunctionalComponent1(__VLS_117, new __VLS_117({
            type: "warning",
            density: "compact",
            ...{ class: "mb-4" },
            text: "Aucun lot facturable pour ce type de prestation et ce client. Revenez en arrière ou choisissez un autre mode.",
        }));
        const __VLS_119 = __VLS_118({
            type: "warning",
            density: "compact",
            ...{ class: "mb-4" },
            text: "Aucun lot facturable pour ce type de prestation et ce client. Revenez en arrière ou choisissez un autre mode.",
        }, ...__VLS_functionalComponentArgsRest(__VLS_118));
        /** @type {__VLS_StyleScopedClasses['mb-4']} */ ;
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "text-body-2 text-medium-emphasis mb-4" },
        });
        /** @type {__VLS_StyleScopedClasses['text-body-2']} */ ;
        /** @type {__VLS_StyleScopedClasses['text-medium-emphasis']} */ ;
        /** @type {__VLS_StyleScopedClasses['mb-4']} */ ;
    }
    for (const [ln, i] of __VLS_vFor((__VLS_ctx.lines))) {
        let __VLS_122;
        /** @ts-ignore @type {typeof __VLS_components.vSheet | typeof __VLS_components.VSheet | typeof __VLS_components.vSheet | typeof __VLS_components.VSheet} */
        vSheet;
        // @ts-ignore
        const __VLS_123 = __VLS_asFunctionalComponent1(__VLS_122, new __VLS_122({
            key: ('m-' + i + '-' + (ln.storageEntryId ?? 'x')),
            border: true,
            rounded: "lg",
            ...{ class: "mb-4 pa-4" },
        }));
        const __VLS_124 = __VLS_123({
            key: ('m-' + i + '-' + (ln.storageEntryId ?? 'x')),
            border: true,
            rounded: "lg",
            ...{ class: "mb-4 pa-4" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_123));
        /** @type {__VLS_StyleScopedClasses['mb-4']} */ ;
        /** @type {__VLS_StyleScopedClasses['pa-4']} */ ;
        const { default: __VLS_127 } = __VLS_125.slots;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "d-flex align-center justify-space-between mb-2" },
        });
        /** @type {__VLS_StyleScopedClasses['d-flex']} */ ;
        /** @type {__VLS_StyleScopedClasses['align-center']} */ ;
        /** @type {__VLS_StyleScopedClasses['justify-space-between']} */ ;
        /** @type {__VLS_StyleScopedClasses['mb-2']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "text-caption text-medium-emphasis" },
        });
        /** @type {__VLS_StyleScopedClasses['text-caption']} */ ;
        /** @type {__VLS_StyleScopedClasses['text-medium-emphasis']} */ ;
        (i + 1);
        if (__VLS_ctx.lines.length > 1) {
            let __VLS_128;
            /** @ts-ignore @type {typeof __VLS_components.vBtn | typeof __VLS_components.VBtn} */
            vBtn;
            // @ts-ignore
            const __VLS_129 = __VLS_asFunctionalComponent1(__VLS_128, new __VLS_128({
                ...{ 'onClick': {} },
                icon: "mdi-close",
                size: "small",
                variant: "text",
            }));
            const __VLS_130 = __VLS_129({
                ...{ 'onClick': {} },
                icon: "mdi-close",
                size: "small",
                variant: "text",
            }, ...__VLS_functionalComponentArgsRest(__VLS_129));
            let __VLS_133;
            const __VLS_134 = ({ click: {} },
                { onClick: (...[$event]) => {
                        if (!(!__VLS_ctx.loadingMeta))
                            return;
                        if (!(__VLS_ctx.lines.length > 1))
                            return;
                        __VLS_ctx.removeLine(i);
                        // @ts-ignore
                        [step, step, clientId, clientId, clientId, loadingPickable, loadingPickable, loadingPickable, loadingPickable, billingMode, pickableCongelationSpeciesCount, fifoFrozenSpecies, fifoSpeciesItemsForClient, fifoSpeciesItemsForClient, isManualBilling, pickableFilteredCount, lines, lines, removeLine,];
                    } });
            var __VLS_131;
            var __VLS_132;
        }
        let __VLS_135;
        /** @ts-ignore @type {typeof __VLS_components.vAutocomplete | typeof __VLS_components.VAutocomplete} */
        vAutocomplete;
        // @ts-ignore
        const __VLS_136 = __VLS_asFunctionalComponent1(__VLS_135, new __VLS_135({
            modelValue: (ln.storageEntryId),
            items: (__VLS_ctx.pickableItemsForLine(i)),
            itemTitle: "title",
            itemValue: "value",
            label: "Lot (stockage)",
            disabled: (__VLS_ctx.clientId == null || __VLS_ctx.loadingPickable || __VLS_ctx.pickableFilteredCount === 0),
            loading: (__VLS_ctx.loadingPickable),
            clearable: true,
            hideDetails: "auto",
            density: "comfortable",
            noDataText: "Aucun lot stockage disponible pour ce client",
        }));
        const __VLS_137 = __VLS_136({
            modelValue: (ln.storageEntryId),
            items: (__VLS_ctx.pickableItemsForLine(i)),
            itemTitle: "title",
            itemValue: "value",
            label: "Lot (stockage)",
            disabled: (__VLS_ctx.clientId == null || __VLS_ctx.loadingPickable || __VLS_ctx.pickableFilteredCount === 0),
            loading: (__VLS_ctx.loadingPickable),
            clearable: true,
            hideDetails: "auto",
            density: "comfortable",
            noDataText: "Aucun lot stockage disponible pour ce client",
        }, ...__VLS_functionalComponentArgsRest(__VLS_136));
        // @ts-ignore
        [clientId, loadingPickable, loadingPickable, pickableFilteredCount, pickableItemsForLine,];
        var __VLS_125;
        // @ts-ignore
        [];
    }
    let __VLS_140;
    /** @ts-ignore @type {typeof __VLS_components.vBtn | typeof __VLS_components.VBtn | typeof __VLS_components.vBtn | typeof __VLS_components.VBtn} */
    vBtn;
    // @ts-ignore
    const __VLS_141 = __VLS_asFunctionalComponent1(__VLS_140, new __VLS_140({
        ...{ 'onClick': {} },
        variant: "tonal",
        prependIcon: "mdi-plus",
        ...{ class: "mb-2" },
        disabled: (__VLS_ctx.clientId == null || __VLS_ctx.pickableFilteredCount === 0),
    }));
    const __VLS_142 = __VLS_141({
        ...{ 'onClick': {} },
        variant: "tonal",
        prependIcon: "mdi-plus",
        ...{ class: "mb-2" },
        disabled: (__VLS_ctx.clientId == null || __VLS_ctx.pickableFilteredCount === 0),
    }, ...__VLS_functionalComponentArgsRest(__VLS_141));
    let __VLS_145;
    const __VLS_146 = ({ click: {} },
        { onClick: (__VLS_ctx.addLine) });
    /** @type {__VLS_StyleScopedClasses['mb-2']} */ ;
    const { default: __VLS_147 } = __VLS_143.slots;
    // @ts-ignore
    [clientId, pickableFilteredCount, addLine,];
    var __VLS_143;
    var __VLS_144;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
    __VLS_asFunctionalDirective(__VLS_directives.vShow, {})(null, { ...__VLS_directiveBindingRestFields, value: (__VLS_ctx.step === 4 && __VLS_ctx.billingMode === 'FIFO_CONGELATION') }, null, null);
    let __VLS_148;
    /** @ts-ignore @type {typeof __VLS_components.vRow | typeof __VLS_components.VRow | typeof __VLS_components.vRow | typeof __VLS_components.VRow} */
    vRow;
    // @ts-ignore
    const __VLS_149 = __VLS_asFunctionalComponent1(__VLS_148, new __VLS_148({}));
    const __VLS_150 = __VLS_149({}, ...__VLS_functionalComponentArgsRest(__VLS_149));
    const { default: __VLS_153 } = __VLS_151.slots;
    let __VLS_154;
    /** @ts-ignore @type {typeof __VLS_components.vCol | typeof __VLS_components.VCol | typeof __VLS_components.vCol | typeof __VLS_components.VCol} */
    vCol;
    // @ts-ignore
    const __VLS_155 = __VLS_asFunctionalComponent1(__VLS_154, new __VLS_154({
        cols: "12",
        md: "6",
    }));
    const __VLS_156 = __VLS_155({
        cols: "12",
        md: "6",
    }, ...__VLS_functionalComponentArgsRest(__VLS_155));
    const { default: __VLS_159 } = __VLS_157.slots;
    let __VLS_160;
    /** @ts-ignore @type {typeof __VLS_components.vTextField | typeof __VLS_components.VTextField} */
    vTextField;
    // @ts-ignore
    const __VLS_161 = __VLS_asFunctionalComponent1(__VLS_160, new __VLS_160({
        modelValue: (__VLS_ctx.fifoCartonCountOut),
        modelModifiers: { number: true, },
        label: "Cartons sortis (total)",
        type: "number",
        min: "1",
        hideDetails: "auto",
        density: "comfortable",
    }));
    const __VLS_162 = __VLS_161({
        modelValue: (__VLS_ctx.fifoCartonCountOut),
        modelModifiers: { number: true, },
        label: "Cartons sortis (total)",
        type: "number",
        min: "1",
        hideDetails: "auto",
        density: "comfortable",
    }, ...__VLS_functionalComponentArgsRest(__VLS_161));
    // @ts-ignore
    [step, billingMode, fifoCartonCountOut,];
    var __VLS_157;
    let __VLS_165;
    /** @ts-ignore @type {typeof __VLS_components.vCol | typeof __VLS_components.VCol | typeof __VLS_components.vCol | typeof __VLS_components.VCol} */
    vCol;
    // @ts-ignore
    const __VLS_166 = __VLS_asFunctionalComponent1(__VLS_165, new __VLS_165({
        cols: "12",
        md: "6",
    }));
    const __VLS_167 = __VLS_166({
        cols: "12",
        md: "6",
    }, ...__VLS_functionalComponentArgsRest(__VLS_166));
    const { default: __VLS_170 } = __VLS_168.slots;
    let __VLS_171;
    /** @ts-ignore @type {typeof __VLS_components.vTextField | typeof __VLS_components.VTextField} */
    vTextField;
    // @ts-ignore
    const __VLS_172 = __VLS_asFunctionalComponent1(__VLS_171, new __VLS_171({
        modelValue: (__VLS_ctx.fifoTotalKg),
        label: "Poids total facturé à la sortie (kg)",
        type: "text",
        hideDetails: "auto",
        density: "comfortable",
    }));
    const __VLS_173 = __VLS_172({
        modelValue: (__VLS_ctx.fifoTotalKg),
        label: "Poids total facturé à la sortie (kg)",
        type: "text",
        hideDetails: "auto",
        density: "comfortable",
    }, ...__VLS_functionalComponentArgsRest(__VLS_172));
    // @ts-ignore
    [fifoTotalKg,];
    var __VLS_168;
    // @ts-ignore
    [];
    var __VLS_151;
    if (__VLS_ctx.fifoPreviewLoading) {
        let __VLS_176;
        /** @ts-ignore @type {typeof __VLS_components.vAlert | typeof __VLS_components.VAlert} */
        vAlert;
        // @ts-ignore
        const __VLS_177 = __VLS_asFunctionalComponent1(__VLS_176, new __VLS_176({
            type: "info",
            density: "compact",
            ...{ class: "mt-2" },
            text: "Calcul de l’aperçu…",
        }));
        const __VLS_178 = __VLS_177({
            type: "info",
            density: "compact",
            ...{ class: "mt-2" },
            text: "Calcul de l’aperçu…",
        }, ...__VLS_functionalComponentArgsRest(__VLS_177));
        /** @type {__VLS_StyleScopedClasses['mt-2']} */ ;
    }
    if (__VLS_ctx.fifoPreviewError) {
        let __VLS_181;
        /** @ts-ignore @type {typeof __VLS_components.vAlert | typeof __VLS_components.VAlert} */
        vAlert;
        // @ts-ignore
        const __VLS_182 = __VLS_asFunctionalComponent1(__VLS_181, new __VLS_181({
            type: "warning",
            density: "compact",
            ...{ class: "mt-2" },
            text: (__VLS_ctx.fifoPreviewError),
        }));
        const __VLS_183 = __VLS_182({
            type: "warning",
            density: "compact",
            ...{ class: "mt-2" },
            text: (__VLS_ctx.fifoPreviewError),
        }, ...__VLS_functionalComponentArgsRest(__VLS_182));
        /** @type {__VLS_StyleScopedClasses['mt-2']} */ ;
    }
    if (__VLS_ctx.fifoPreview && __VLS_ctx.fifoPreview.lines.length > 0) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "mt-4" },
        });
        /** @type {__VLS_StyleScopedClasses['mt-4']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "text-subtitle-2 mb-2" },
        });
        /** @type {__VLS_StyleScopedClasses['text-subtitle-2']} */ ;
        /** @type {__VLS_StyleScopedClasses['mb-2']} */ ;
        let __VLS_186;
        /** @ts-ignore @type {typeof __VLS_components.vTable | typeof __VLS_components.VTable | typeof __VLS_components.vTable | typeof __VLS_components.VTable} */
        vTable;
        // @ts-ignore
        const __VLS_187 = __VLS_asFunctionalComponent1(__VLS_186, new __VLS_186({
            density: "compact",
            ...{ class: "elevation-1 rounded" },
        }));
        const __VLS_188 = __VLS_187({
            density: "compact",
            ...{ class: "elevation-1 rounded" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_187));
        /** @type {__VLS_StyleScopedClasses['elevation-1']} */ ;
        /** @type {__VLS_StyleScopedClasses['rounded']} */ ;
        const { default: __VLS_191 } = __VLS_189.slots;
        __VLS_asFunctionalElement1(__VLS_intrinsics.thead, __VLS_intrinsics.thead)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
            ...{ class: "text-end" },
        });
        /** @type {__VLS_StyleScopedClasses['text-end']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
            ...{ class: "text-end" },
        });
        /** @type {__VLS_StyleScopedClasses['text-end']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
            ...{ class: "text-end" },
        });
        /** @type {__VLS_StyleScopedClasses['text-end']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.tbody, __VLS_intrinsics.tbody)({});
        for (const [row, idx] of __VLS_vFor((__VLS_ctx.fifoPreview.lines))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({
                key: (idx + '-' + row.storageEntryId),
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({});
            (row.storageEntryId);
            __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({});
            (row.productName);
            __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({});
            (row.entryDate);
            __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({
                ...{ class: "text-end" },
            });
            /** @type {__VLS_StyleScopedClasses['text-end']} */ ;
            (row.cartonCountOut);
            __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({
                ...{ class: "text-end" },
            });
            /** @type {__VLS_StyleScopedClasses['text-end']} */ ;
            (row.billedWeightKg);
            __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({
                ...{ class: "text-end" },
            });
            /** @type {__VLS_StyleScopedClasses['text-end']} */ ;
            (row.breakdown.totalMru);
            // @ts-ignore
            [fifoPreviewLoading, fifoPreviewError, fifoPreviewError, fifoPreview, fifoPreview, fifoPreview,];
        }
        // @ts-ignore
        [];
        var __VLS_189;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "text-h6 mt-3" },
        });
        /** @type {__VLS_StyleScopedClasses['text-h6']} */ ;
        /** @type {__VLS_StyleScopedClasses['mt-3']} */ ;
        (__VLS_ctx.fifoPreview.totalMru);
    }
    if (__VLS_ctx.submitError) {
        let __VLS_192;
        /** @ts-ignore @type {typeof __VLS_components.vAlert | typeof __VLS_components.VAlert} */
        vAlert;
        // @ts-ignore
        const __VLS_193 = __VLS_asFunctionalComponent1(__VLS_192, new __VLS_192({
            type: "error",
            density: "compact",
            ...{ class: "mt-4" },
            text: (__VLS_ctx.submitError),
        }));
        const __VLS_194 = __VLS_193({
            type: "error",
            density: "compact",
            ...{ class: "mt-4" },
            text: (__VLS_ctx.submitError),
        }, ...__VLS_functionalComponentArgsRest(__VLS_193));
        /** @type {__VLS_StyleScopedClasses['mt-4']} */ ;
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "d-flex flex-wrap gap-3 mt-4" },
    });
    /** @type {__VLS_StyleScopedClasses['d-flex']} */ ;
    /** @type {__VLS_StyleScopedClasses['flex-wrap']} */ ;
    /** @type {__VLS_StyleScopedClasses['gap-3']} */ ;
    /** @type {__VLS_StyleScopedClasses['mt-4']} */ ;
    let __VLS_197;
    /** @ts-ignore @type {typeof __VLS_components.vBtn | typeof __VLS_components.VBtn | typeof __VLS_components.vBtn | typeof __VLS_components.VBtn} */
    vBtn;
    // @ts-ignore
    const __VLS_198 = __VLS_asFunctionalComponent1(__VLS_197, new __VLS_197({
        ...{ 'onClick': {} },
        color: "primary",
        size: "large",
        prependIcon: "mdi-file-eye-outline",
        disabled: (__VLS_ctx.fifoSubmitDisabled),
    }));
    const __VLS_199 = __VLS_198({
        ...{ 'onClick': {} },
        color: "primary",
        size: "large",
        prependIcon: "mdi-file-eye-outline",
        disabled: (__VLS_ctx.fifoSubmitDisabled),
    }, ...__VLS_functionalComponentArgsRest(__VLS_198));
    let __VLS_202;
    const __VLS_203 = ({ click: {} },
        { onClick: (__VLS_ctx.openFifoInvoicePreview) });
    const { default: __VLS_204 } = __VLS_200.slots;
    // @ts-ignore
    [fifoPreview, submitError, submitError, fifoSubmitDisabled, openFifoInvoicePreview,];
    var __VLS_200;
    var __VLS_201;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "text-body-2 text-medium-emphasis align-self-center" },
    });
    /** @type {__VLS_StyleScopedClasses['text-body-2']} */ ;
    /** @type {__VLS_StyleScopedClasses['text-medium-emphasis']} */ ;
    /** @type {__VLS_StyleScopedClasses['align-self-center']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
    __VLS_asFunctionalDirective(__VLS_directives.vShow, {})(null, { ...__VLS_directiveBindingRestFields, value: (__VLS_ctx.step === 4 && __VLS_ctx.isManualBilling) }, null, null);
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "text-body-2 text-medium-emphasis mb-4" },
    });
    /** @type {__VLS_StyleScopedClasses['text-body-2']} */ ;
    /** @type {__VLS_StyleScopedClasses['text-medium-emphasis']} */ ;
    /** @type {__VLS_StyleScopedClasses['mb-4']} */ ;
    for (const [ln, i] of __VLS_vFor((__VLS_ctx.lines))) {
        let __VLS_205;
        /** @ts-ignore @type {typeof __VLS_components.vSheet | typeof __VLS_components.VSheet | typeof __VLS_components.vSheet | typeof __VLS_components.VSheet} */
        vSheet;
        // @ts-ignore
        const __VLS_206 = __VLS_asFunctionalComponent1(__VLS_205, new __VLS_205({
            key: ('q-' + i + '-' + (ln.storageEntryId ?? 'x')),
            border: true,
            rounded: "lg",
            ...{ class: "mb-6 pa-4" },
        }));
        const __VLS_207 = __VLS_206({
            key: ('q-' + i + '-' + (ln.storageEntryId ?? 'x')),
            border: true,
            rounded: "lg",
            ...{ class: "mb-6 pa-4" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_206));
        /** @type {__VLS_StyleScopedClasses['mb-6']} */ ;
        /** @type {__VLS_StyleScopedClasses['pa-4']} */ ;
        const { default: __VLS_210 } = __VLS_208.slots;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "text-subtitle-2 mb-2" },
        });
        /** @type {__VLS_StyleScopedClasses['text-subtitle-2']} */ ;
        /** @type {__VLS_StyleScopedClasses['mb-2']} */ ;
        (i + 1);
        if (__VLS_ctx.selectedEntry(i)) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "text-body-2 mb-3" },
            });
            /** @type {__VLS_StyleScopedClasses['text-body-2']} */ ;
            /** @type {__VLS_StyleScopedClasses['mb-3']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
            (__VLS_ctx.selectedEntry(i).productName);
            (__VLS_ctx.selectedEntry(i).frozenSpecies ?? '—');
            (__VLS_ctx.selectedEntry(i).serviceType);
            (__VLS_ctx.selectedEntry(i).remainingCartonCount ?? __VLS_ctx.selectedEntry(i).cartonCount);
            (__VLS_ctx.selectedEntry(i).cartonCount);
        }
        else {
            let __VLS_211;
            /** @ts-ignore @type {typeof __VLS_components.vAlert | typeof __VLS_components.VAlert} */
            vAlert;
            // @ts-ignore
            const __VLS_212 = __VLS_asFunctionalComponent1(__VLS_211, new __VLS_211({
                type: "warning",
                density: "compact",
                ...{ class: "mb-3" },
                text: "Lot manquant — revenez à l’étape précédente.",
            }));
            const __VLS_213 = __VLS_212({
                type: "warning",
                density: "compact",
                ...{ class: "mb-3" },
                text: "Lot manquant — revenez à l’étape précédente.",
            }, ...__VLS_functionalComponentArgsRest(__VLS_212));
            /** @type {__VLS_StyleScopedClasses['mb-3']} */ ;
        }
        let __VLS_216;
        /** @ts-ignore @type {typeof __VLS_components.vRow | typeof __VLS_components.VRow | typeof __VLS_components.vRow | typeof __VLS_components.VRow} */
        vRow;
        // @ts-ignore
        const __VLS_217 = __VLS_asFunctionalComponent1(__VLS_216, new __VLS_216({}));
        const __VLS_218 = __VLS_217({}, ...__VLS_functionalComponentArgsRest(__VLS_217));
        const { default: __VLS_221 } = __VLS_219.slots;
        let __VLS_222;
        /** @ts-ignore @type {typeof __VLS_components.vCol | typeof __VLS_components.VCol | typeof __VLS_components.vCol | typeof __VLS_components.VCol} */
        vCol;
        // @ts-ignore
        const __VLS_223 = __VLS_asFunctionalComponent1(__VLS_222, new __VLS_222({
            cols: "12",
            sm: "6",
        }));
        const __VLS_224 = __VLS_223({
            cols: "12",
            sm: "6",
        }, ...__VLS_functionalComponentArgsRest(__VLS_223));
        const { default: __VLS_227 } = __VLS_225.slots;
        let __VLS_228;
        /** @ts-ignore @type {typeof __VLS_components.vTextField | typeof __VLS_components.VTextField} */
        vTextField;
        // @ts-ignore
        const __VLS_229 = __VLS_asFunctionalComponent1(__VLS_228, new __VLS_228({
            modelValue: (ln.cartonCountOut),
            modelModifiers: { number: true, },
            label: "Cartons sortis",
            type: "number",
            min: "1",
            hideDetails: "auto",
            density: "comfortable",
            disabled: (!__VLS_ctx.selectedEntry(i)),
        }));
        const __VLS_230 = __VLS_229({
            modelValue: (ln.cartonCountOut),
            modelModifiers: { number: true, },
            label: "Cartons sortis",
            type: "number",
            min: "1",
            hideDetails: "auto",
            density: "comfortable",
            disabled: (!__VLS_ctx.selectedEntry(i)),
        }, ...__VLS_functionalComponentArgsRest(__VLS_229));
        // @ts-ignore
        [step, isManualBilling, lines, selectedEntry, selectedEntry, selectedEntry, selectedEntry, selectedEntry, selectedEntry, selectedEntry, selectedEntry,];
        var __VLS_225;
        let __VLS_233;
        /** @ts-ignore @type {typeof __VLS_components.vCol | typeof __VLS_components.VCol | typeof __VLS_components.vCol | typeof __VLS_components.VCol} */
        vCol;
        // @ts-ignore
        const __VLS_234 = __VLS_asFunctionalComponent1(__VLS_233, new __VLS_233({
            cols: "12",
            sm: "6",
        }));
        const __VLS_235 = __VLS_234({
            cols: "12",
            sm: "6",
        }, ...__VLS_functionalComponentArgsRest(__VLS_234));
        const { default: __VLS_238 } = __VLS_236.slots;
        let __VLS_239;
        /** @ts-ignore @type {typeof __VLS_components.vTextField | typeof __VLS_components.VTextField} */
        vTextField;
        // @ts-ignore
        const __VLS_240 = __VLS_asFunctionalComponent1(__VLS_239, new __VLS_239({
            modelValue: (ln.billedWeightKg),
            label: "Poids facturé à la sortie (kg)",
            type: "text",
            hideDetails: "auto",
            density: "comfortable",
            disabled: (!__VLS_ctx.selectedEntry(i)),
        }));
        const __VLS_241 = __VLS_240({
            modelValue: (ln.billedWeightKg),
            label: "Poids facturé à la sortie (kg)",
            type: "text",
            hideDetails: "auto",
            density: "comfortable",
            disabled: (!__VLS_ctx.selectedEntry(i)),
        }, ...__VLS_functionalComponentArgsRest(__VLS_240));
        // @ts-ignore
        [selectedEntry,];
        var __VLS_236;
        if (__VLS_ctx.breakdowns[i]) {
            let __VLS_244;
            /** @ts-ignore @type {typeof __VLS_components.vCol | typeof __VLS_components.VCol | typeof __VLS_components.vCol | typeof __VLS_components.VCol} */
            vCol;
            // @ts-ignore
            const __VLS_245 = __VLS_asFunctionalComponent1(__VLS_244, new __VLS_244({
                cols: "12",
            }));
            const __VLS_246 = __VLS_245({
                cols: "12",
            }, ...__VLS_functionalComponentArgsRest(__VLS_245));
            const { default: __VLS_249 } = __VLS_247.slots;
            let __VLS_250;
            /** @ts-ignore @type {typeof __VLS_components.vSheet | typeof __VLS_components.VSheet | typeof __VLS_components.vSheet | typeof __VLS_components.VSheet} */
            vSheet;
            // @ts-ignore
            const __VLS_251 = __VLS_asFunctionalComponent1(__VLS_250, new __VLS_250({
                border: true,
                rounded: true,
                ...{ class: "pa-3 text-body-2" },
            }));
            const __VLS_252 = __VLS_251({
                border: true,
                rounded: true,
                ...{ class: "pa-3 text-body-2" },
            }, ...__VLS_functionalComponentArgsRest(__VLS_251));
            /** @type {__VLS_StyleScopedClasses['pa-3']} */ ;
            /** @type {__VLS_StyleScopedClasses['text-body-2']} */ ;
            const { default: __VLS_255 } = __VLS_253.slots;
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
            (__VLS_ctx.breakdowns[i].storageDaysInclusive);
            (__VLS_ctx.breakdowns[i].billableWeeks);
            (__VLS_ctx.breakdowns[i].rateMruPerKgWeek);
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "mt-1 font-weight-medium" },
            });
            /** @type {__VLS_StyleScopedClasses['mt-1']} */ ;
            /** @type {__VLS_StyleScopedClasses['font-weight-medium']} */ ;
            (__VLS_ctx.breakdowns[i].totalMru);
            // @ts-ignore
            [breakdowns, breakdowns, breakdowns, breakdowns, breakdowns,];
            var __VLS_253;
            // @ts-ignore
            [];
            var __VLS_247;
        }
        // @ts-ignore
        [];
        var __VLS_219;
        // @ts-ignore
        [];
        var __VLS_208;
        // @ts-ignore
        [];
    }
    if (__VLS_ctx.breakdownLoading) {
        let __VLS_256;
        /** @ts-ignore @type {typeof __VLS_components.vAlert | typeof __VLS_components.VAlert} */
        vAlert;
        // @ts-ignore
        const __VLS_257 = __VLS_asFunctionalComponent1(__VLS_256, new __VLS_256({
            type: "info",
            density: "compact",
            ...{ class: "mb-2" },
            text: "Calcul du tarif…",
        }));
        const __VLS_258 = __VLS_257({
            type: "info",
            density: "compact",
            ...{ class: "mb-2" },
            text: "Calcul du tarif…",
        }, ...__VLS_functionalComponentArgsRest(__VLS_257));
        /** @type {__VLS_StyleScopedClasses['mb-2']} */ ;
    }
    if (__VLS_ctx.breakdownError) {
        let __VLS_261;
        /** @ts-ignore @type {typeof __VLS_components.vAlert | typeof __VLS_components.VAlert} */
        vAlert;
        // @ts-ignore
        const __VLS_262 = __VLS_asFunctionalComponent1(__VLS_261, new __VLS_261({
            type: "warning",
            density: "compact",
            ...{ class: "mb-2" },
            text: (__VLS_ctx.breakdownError),
        }));
        const __VLS_263 = __VLS_262({
            type: "warning",
            density: "compact",
            ...{ class: "mb-2" },
            text: (__VLS_ctx.breakdownError),
        }, ...__VLS_functionalComponentArgsRest(__VLS_262));
        /** @type {__VLS_StyleScopedClasses['mb-2']} */ ;
    }
    if (__VLS_ctx.totalMruPreview > 0) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "text-h6 mb-4" },
        });
        /** @type {__VLS_StyleScopedClasses['text-h6']} */ ;
        /** @type {__VLS_StyleScopedClasses['mb-4']} */ ;
        (__VLS_ctx.totalMruPreview);
    }
    if (__VLS_ctx.submitError) {
        let __VLS_266;
        /** @ts-ignore @type {typeof __VLS_components.vAlert | typeof __VLS_components.VAlert} */
        vAlert;
        // @ts-ignore
        const __VLS_267 = __VLS_asFunctionalComponent1(__VLS_266, new __VLS_266({
            type: "error",
            density: "compact",
            ...{ class: "mb-4" },
            text: (__VLS_ctx.submitError),
        }));
        const __VLS_268 = __VLS_267({
            type: "error",
            density: "compact",
            ...{ class: "mb-4" },
            text: (__VLS_ctx.submitError),
        }, ...__VLS_functionalComponentArgsRest(__VLS_267));
        /** @type {__VLS_StyleScopedClasses['mb-4']} */ ;
    }
    let __VLS_271;
    /** @ts-ignore @type {typeof __VLS_components.vBtn | typeof __VLS_components.VBtn | typeof __VLS_components.vBtn | typeof __VLS_components.VBtn} */
    vBtn;
    // @ts-ignore
    const __VLS_272 = __VLS_asFunctionalComponent1(__VLS_271, new __VLS_271({
        ...{ 'onClick': {} },
        color: "primary",
        size: "large",
        prependIcon: "mdi-file-eye-outline",
        disabled: (__VLS_ctx.manualPreviewDisabled),
    }));
    const __VLS_273 = __VLS_272({
        ...{ 'onClick': {} },
        color: "primary",
        size: "large",
        prependIcon: "mdi-file-eye-outline",
        disabled: (__VLS_ctx.manualPreviewDisabled),
    }, ...__VLS_functionalComponentArgsRest(__VLS_272));
    let __VLS_276;
    const __VLS_277 = ({ click: {} },
        { onClick: (__VLS_ctx.openManualInvoicePreview) });
    const { default: __VLS_278 } = __VLS_274.slots;
    // @ts-ignore
    [submitError, submitError, breakdownLoading, breakdownError, breakdownError, totalMruPreview, totalMruPreview, manualPreviewDisabled, openManualInvoicePreview,];
    var __VLS_274;
    var __VLS_275;
    let __VLS_279;
    /** @ts-ignore @type {typeof __VLS_components.vDivider | typeof __VLS_components.VDivider} */
    vDivider;
    // @ts-ignore
    const __VLS_280 = __VLS_asFunctionalComponent1(__VLS_279, new __VLS_279({
        ...{ class: "my-6" },
    }));
    const __VLS_281 = __VLS_280({
        ...{ class: "my-6" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_280));
    /** @type {__VLS_StyleScopedClasses['my-6']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "d-flex flex-wrap align-center gap-2" },
    });
    /** @type {__VLS_StyleScopedClasses['d-flex']} */ ;
    /** @type {__VLS_StyleScopedClasses['flex-wrap']} */ ;
    /** @type {__VLS_StyleScopedClasses['align-center']} */ ;
    /** @type {__VLS_StyleScopedClasses['gap-2']} */ ;
    if (__VLS_ctx.step > 1) {
        let __VLS_284;
        /** @ts-ignore @type {typeof __VLS_components.vBtn | typeof __VLS_components.VBtn | typeof __VLS_components.vBtn | typeof __VLS_components.VBtn} */
        vBtn;
        // @ts-ignore
        const __VLS_285 = __VLS_asFunctionalComponent1(__VLS_284, new __VLS_284({
            ...{ 'onClick': {} },
            variant: "text",
            prependIcon: "mdi-arrow-left",
        }));
        const __VLS_286 = __VLS_285({
            ...{ 'onClick': {} },
            variant: "text",
            prependIcon: "mdi-arrow-left",
        }, ...__VLS_functionalComponentArgsRest(__VLS_285));
        let __VLS_289;
        const __VLS_290 = ({ click: {} },
            { onClick: (__VLS_ctx.goPrevStep) });
        const { default: __VLS_291 } = __VLS_287.slots;
        // @ts-ignore
        [step, goPrevStep,];
        var __VLS_287;
        var __VLS_288;
    }
    let __VLS_292;
    /** @ts-ignore @type {typeof __VLS_components.vSpacer | typeof __VLS_components.VSpacer} */
    vSpacer;
    // @ts-ignore
    const __VLS_293 = __VLS_asFunctionalComponent1(__VLS_292, new __VLS_292({}));
    const __VLS_294 = __VLS_293({}, ...__VLS_functionalComponentArgsRest(__VLS_293));
    if (__VLS_ctx.step < 4) {
        let __VLS_297;
        /** @ts-ignore @type {typeof __VLS_components.vBtn | typeof __VLS_components.VBtn | typeof __VLS_components.vBtn | typeof __VLS_components.VBtn} */
        vBtn;
        // @ts-ignore
        const __VLS_298 = __VLS_asFunctionalComponent1(__VLS_297, new __VLS_297({
            ...{ 'onClick': {} },
            color: "primary",
            appendIcon: "mdi-arrow-right",
            disabled: (!__VLS_ctx.canGoNext),
        }));
        const __VLS_299 = __VLS_298({
            ...{ 'onClick': {} },
            color: "primary",
            appendIcon: "mdi-arrow-right",
            disabled: (!__VLS_ctx.canGoNext),
        }, ...__VLS_functionalComponentArgsRest(__VLS_298));
        let __VLS_302;
        const __VLS_303 = ({ click: {} },
            { onClick: (__VLS_ctx.goNextStep) });
        const { default: __VLS_304 } = __VLS_300.slots;
        // @ts-ignore
        [step, canGoNext, goNextStep,];
        var __VLS_300;
        var __VLS_301;
    }
    // @ts-ignore
    [];
    var __VLS_32;
    // @ts-ignore
    [];
    var __VLS_14;
}
else {
    let __VLS_305;
    /** @ts-ignore @type {typeof __VLS_components.vSkeletonLoader | typeof __VLS_components.VSkeletonLoader} */
    vSkeletonLoader;
    // @ts-ignore
    const __VLS_306 = __VLS_asFunctionalComponent1(__VLS_305, new __VLS_305({
        type: "article",
    }));
    const __VLS_307 = __VLS_306({
        type: "article",
    }, ...__VLS_functionalComponentArgsRest(__VLS_306));
}
let __VLS_310;
/** @ts-ignore @type {typeof __VLS_components.vDialog | typeof __VLS_components.VDialog | typeof __VLS_components.vDialog | typeof __VLS_components.VDialog} */
vDialog;
// @ts-ignore
const __VLS_311 = __VLS_asFunctionalComponent1(__VLS_310, new __VLS_310({
    modelValue: (__VLS_ctx.invoicePreviewDialog),
    maxWidth: "720",
    scrollable: true,
}));
const __VLS_312 = __VLS_311({
    modelValue: (__VLS_ctx.invoicePreviewDialog),
    maxWidth: "720",
    scrollable: true,
}, ...__VLS_functionalComponentArgsRest(__VLS_311));
const { default: __VLS_315 } = __VLS_313.slots;
let __VLS_316;
/** @ts-ignore @type {typeof __VLS_components.vCard | typeof __VLS_components.VCard | typeof __VLS_components.vCard | typeof __VLS_components.VCard} */
vCard;
// @ts-ignore
const __VLS_317 = __VLS_asFunctionalComponent1(__VLS_316, new __VLS_316({}));
const __VLS_318 = __VLS_317({}, ...__VLS_functionalComponentArgsRest(__VLS_317));
const { default: __VLS_321 } = __VLS_319.slots;
let __VLS_322;
/** @ts-ignore @type {typeof __VLS_components.vCardTitle | typeof __VLS_components.VCardTitle | typeof __VLS_components.vCardTitle | typeof __VLS_components.VCardTitle} */
vCardTitle;
// @ts-ignore
const __VLS_323 = __VLS_asFunctionalComponent1(__VLS_322, new __VLS_322({
    ...{ class: "text-h6" },
}));
const __VLS_324 = __VLS_323({
    ...{ class: "text-h6" },
}, ...__VLS_functionalComponentArgsRest(__VLS_323));
/** @type {__VLS_StyleScopedClasses['text-h6']} */ ;
const { default: __VLS_327 } = __VLS_325.slots;
// @ts-ignore
[invoicePreviewDialog,];
var __VLS_325;
let __VLS_328;
/** @ts-ignore @type {typeof __VLS_components.vCardSubtitle | typeof __VLS_components.VCardSubtitle | typeof __VLS_components.vCardSubtitle | typeof __VLS_components.VCardSubtitle} */
vCardSubtitle;
// @ts-ignore
const __VLS_329 = __VLS_asFunctionalComponent1(__VLS_328, new __VLS_328({
    ...{ class: "text-wrap" },
}));
const __VLS_330 = __VLS_329({
    ...{ class: "text-wrap" },
}, ...__VLS_functionalComponentArgsRest(__VLS_329));
/** @type {__VLS_StyleScopedClasses['text-wrap']} */ ;
const { default: __VLS_333 } = __VLS_331.slots;
// @ts-ignore
[];
var __VLS_331;
let __VLS_334;
/** @ts-ignore @type {typeof __VLS_components.vDivider | typeof __VLS_components.VDivider} */
vDivider;
// @ts-ignore
const __VLS_335 = __VLS_asFunctionalComponent1(__VLS_334, new __VLS_334({}));
const __VLS_336 = __VLS_335({}, ...__VLS_functionalComponentArgsRest(__VLS_335));
let __VLS_339;
/** @ts-ignore @type {typeof __VLS_components.vCardText | typeof __VLS_components.VCardText | typeof __VLS_components.vCardText | typeof __VLS_components.VCardText} */
vCardText;
// @ts-ignore
const __VLS_340 = __VLS_asFunctionalComponent1(__VLS_339, new __VLS_339({
    ...{ class: "pt-4" },
}));
const __VLS_341 = __VLS_340({
    ...{ class: "pt-4" },
}, ...__VLS_functionalComponentArgsRest(__VLS_340));
/** @type {__VLS_StyleScopedClasses['pt-4']} */ ;
const { default: __VLS_344 } = __VLS_342.slots;
__VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
    ...{ class: "text-body-1 mb-1" },
});
/** @type {__VLS_StyleScopedClasses['text-body-1']} */ ;
/** @type {__VLS_StyleScopedClasses['mb-1']} */ ;
__VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
(__VLS_ctx.selectedClientName || '—');
__VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
    ...{ class: "text-body-2 mb-1" },
});
/** @type {__VLS_StyleScopedClasses['text-body-2']} */ ;
/** @type {__VLS_StyleScopedClasses['mb-1']} */ ;
__VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
(__VLS_ctx.formatDateFr(__VLS_ctx.invoiceDate));
__VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
    ...{ class: "text-body-2 mb-4 text-medium-emphasis" },
});
/** @type {__VLS_StyleScopedClasses['text-body-2']} */ ;
/** @type {__VLS_StyleScopedClasses['mb-4']} */ ;
/** @type {__VLS_StyleScopedClasses['text-medium-emphasis']} */ ;
(__VLS_ctx.previewSubtitle);
let __VLS_345;
/** @ts-ignore @type {typeof __VLS_components.vTable | typeof __VLS_components.VTable | typeof __VLS_components.vTable | typeof __VLS_components.VTable} */
vTable;
// @ts-ignore
const __VLS_346 = __VLS_asFunctionalComponent1(__VLS_345, new __VLS_345({
    density: "comfortable",
    ...{ class: "border rounded" },
}));
const __VLS_347 = __VLS_346({
    density: "comfortable",
    ...{ class: "border rounded" },
}, ...__VLS_functionalComponentArgsRest(__VLS_346));
/** @type {__VLS_StyleScopedClasses['border']} */ ;
/** @type {__VLS_StyleScopedClasses['rounded']} */ ;
const { default: __VLS_350 } = __VLS_348.slots;
__VLS_asFunctionalElement1(__VLS_intrinsics.thead, __VLS_intrinsics.thead)({});
__VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({});
__VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({});
__VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({});
__VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({});
__VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
    ...{ class: "text-end" },
});
/** @type {__VLS_StyleScopedClasses['text-end']} */ ;
__VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
    ...{ class: "text-end" },
});
/** @type {__VLS_StyleScopedClasses['text-end']} */ ;
__VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
    ...{ class: "text-end" },
});
/** @type {__VLS_StyleScopedClasses['text-end']} */ ;
__VLS_asFunctionalElement1(__VLS_intrinsics.tbody, __VLS_intrinsics.tbody)({});
for (const [r, idx] of __VLS_vFor((__VLS_ctx.previewRows))) {
    __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({
        key: (idx + '-' + r.lotId),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({});
    (r.lotId);
    __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
    (r.productName);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "text-caption text-medium-emphasis" },
    });
    /** @type {__VLS_StyleScopedClasses['text-caption']} */ ;
    /** @type {__VLS_StyleScopedClasses['text-medium-emphasis']} */ ;
    (r.detail);
    __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({});
    (__VLS_ctx.formatDateFr(r.entryDate));
    __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({
        ...{ class: "text-end" },
    });
    /** @type {__VLS_StyleScopedClasses['text-end']} */ ;
    (r.cartons);
    __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({
        ...{ class: "text-end" },
    });
    /** @type {__VLS_StyleScopedClasses['text-end']} */ ;
    (r.kg);
    __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({
        ...{ class: "text-end" },
    });
    /** @type {__VLS_StyleScopedClasses['text-end']} */ ;
    (r.mru);
    // @ts-ignore
    [invoiceDate, selectedClientName, formatDateFr, formatDateFr, previewSubtitle, previewRows,];
}
// @ts-ignore
[];
var __VLS_348;
__VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
    ...{ class: "text-h6 mt-4 mb-0" },
});
/** @type {__VLS_StyleScopedClasses['text-h6']} */ ;
/** @type {__VLS_StyleScopedClasses['mt-4']} */ ;
/** @type {__VLS_StyleScopedClasses['mb-0']} */ ;
__VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
(__VLS_ctx.previewTotalMru);
if (__VLS_ctx.submitError) {
    let __VLS_351;
    /** @ts-ignore @type {typeof __VLS_components.vAlert | typeof __VLS_components.VAlert} */
    vAlert;
    // @ts-ignore
    const __VLS_352 = __VLS_asFunctionalComponent1(__VLS_351, new __VLS_351({
        type: "error",
        density: "compact",
        ...{ class: "mt-4" },
        text: (__VLS_ctx.submitError),
    }));
    const __VLS_353 = __VLS_352({
        type: "error",
        density: "compact",
        ...{ class: "mt-4" },
        text: (__VLS_ctx.submitError),
    }, ...__VLS_functionalComponentArgsRest(__VLS_352));
    /** @type {__VLS_StyleScopedClasses['mt-4']} */ ;
}
// @ts-ignore
[submitError, submitError, previewTotalMru,];
var __VLS_342;
let __VLS_356;
/** @ts-ignore @type {typeof __VLS_components.vDivider | typeof __VLS_components.VDivider} */
vDivider;
// @ts-ignore
const __VLS_357 = __VLS_asFunctionalComponent1(__VLS_356, new __VLS_356({}));
const __VLS_358 = __VLS_357({}, ...__VLS_functionalComponentArgsRest(__VLS_357));
let __VLS_361;
/** @ts-ignore @type {typeof __VLS_components.vCardActions | typeof __VLS_components.VCardActions | typeof __VLS_components.vCardActions | typeof __VLS_components.VCardActions} */
vCardActions;
// @ts-ignore
const __VLS_362 = __VLS_asFunctionalComponent1(__VLS_361, new __VLS_361({
    ...{ class: "pa-4" },
}));
const __VLS_363 = __VLS_362({
    ...{ class: "pa-4" },
}, ...__VLS_functionalComponentArgsRest(__VLS_362));
/** @type {__VLS_StyleScopedClasses['pa-4']} */ ;
const { default: __VLS_366 } = __VLS_364.slots;
let __VLS_367;
/** @ts-ignore @type {typeof __VLS_components.vBtn | typeof __VLS_components.VBtn | typeof __VLS_components.vBtn | typeof __VLS_components.VBtn} */
vBtn;
// @ts-ignore
const __VLS_368 = __VLS_asFunctionalComponent1(__VLS_367, new __VLS_367({
    ...{ 'onClick': {} },
    variant: "text",
    disabled: (__VLS_ctx.submitting),
}));
const __VLS_369 = __VLS_368({
    ...{ 'onClick': {} },
    variant: "text",
    disabled: (__VLS_ctx.submitting),
}, ...__VLS_functionalComponentArgsRest(__VLS_368));
let __VLS_372;
const __VLS_373 = ({ click: {} },
    { onClick: (__VLS_ctx.closeInvoicePreviewDialog) });
const { default: __VLS_374 } = __VLS_370.slots;
// @ts-ignore
[submitting, closeInvoicePreviewDialog,];
var __VLS_370;
var __VLS_371;
let __VLS_375;
/** @ts-ignore @type {typeof __VLS_components.vSpacer | typeof __VLS_components.VSpacer} */
vSpacer;
// @ts-ignore
const __VLS_376 = __VLS_asFunctionalComponent1(__VLS_375, new __VLS_375({}));
const __VLS_377 = __VLS_376({}, ...__VLS_functionalComponentArgsRest(__VLS_376));
let __VLS_380;
/** @ts-ignore @type {typeof __VLS_components.vBtn | typeof __VLS_components.VBtn | typeof __VLS_components.vBtn | typeof __VLS_components.VBtn} */
vBtn;
// @ts-ignore
const __VLS_381 = __VLS_asFunctionalComponent1(__VLS_380, new __VLS_380({
    ...{ 'onClick': {} },
    color: "primary",
    size: "large",
    loading: (__VLS_ctx.submitting),
    disabled: (__VLS_ctx.previewKind == null),
}));
const __VLS_382 = __VLS_381({
    ...{ 'onClick': {} },
    color: "primary",
    size: "large",
    loading: (__VLS_ctx.submitting),
    disabled: (__VLS_ctx.previewKind == null),
}, ...__VLS_functionalComponentArgsRest(__VLS_381));
let __VLS_385;
const __VLS_386 = ({ click: {} },
    { onClick: (__VLS_ctx.confirmInvoiceAfterPreview) });
const { default: __VLS_387 } = __VLS_383.slots;
// @ts-ignore
[submitting, previewKind, confirmInvoiceAfterPreview,];
var __VLS_383;
var __VLS_384;
// @ts-ignore
[];
var __VLS_364;
// @ts-ignore
[];
var __VLS_319;
// @ts-ignore
[];
var __VLS_313;
let __VLS_388;
/** @ts-ignore @type {typeof __VLS_components.vDialog | typeof __VLS_components.VDialog | typeof __VLS_components.vDialog | typeof __VLS_components.VDialog} */
vDialog;
// @ts-ignore
const __VLS_389 = __VLS_asFunctionalComponent1(__VLS_388, new __VLS_388({
    modelValue: (__VLS_ctx.newClientDialog),
    maxWidth: "420",
}));
const __VLS_390 = __VLS_389({
    modelValue: (__VLS_ctx.newClientDialog),
    maxWidth: "420",
}, ...__VLS_functionalComponentArgsRest(__VLS_389));
const { default: __VLS_393 } = __VLS_391.slots;
let __VLS_394;
/** @ts-ignore @type {typeof __VLS_components.vCard | typeof __VLS_components.VCard | typeof __VLS_components.vCard | typeof __VLS_components.VCard} */
vCard;
// @ts-ignore
const __VLS_395 = __VLS_asFunctionalComponent1(__VLS_394, new __VLS_394({
    title: "Nouveau client",
}));
const __VLS_396 = __VLS_395({
    title: "Nouveau client",
}, ...__VLS_functionalComponentArgsRest(__VLS_395));
const { default: __VLS_399 } = __VLS_397.slots;
let __VLS_400;
/** @ts-ignore @type {typeof __VLS_components.vCardText | typeof __VLS_components.VCardText | typeof __VLS_components.vCardText | typeof __VLS_components.VCardText} */
vCardText;
// @ts-ignore
const __VLS_401 = __VLS_asFunctionalComponent1(__VLS_400, new __VLS_400({}));
const __VLS_402 = __VLS_401({}, ...__VLS_functionalComponentArgsRest(__VLS_401));
const { default: __VLS_405 } = __VLS_403.slots;
let __VLS_406;
/** @ts-ignore @type {typeof __VLS_components.vTextField | typeof __VLS_components.VTextField} */
vTextField;
// @ts-ignore
const __VLS_407 = __VLS_asFunctionalComponent1(__VLS_406, new __VLS_406({
    ...{ 'onKeyup': {} },
    modelValue: (__VLS_ctx.newClientName),
    label: "Nom",
    autofocus: true,
}));
const __VLS_408 = __VLS_407({
    ...{ 'onKeyup': {} },
    modelValue: (__VLS_ctx.newClientName),
    label: "Nom",
    autofocus: true,
}, ...__VLS_functionalComponentArgsRest(__VLS_407));
let __VLS_411;
const __VLS_412 = ({ keyup: {} },
    { onKeyup: (__VLS_ctx.submitNewClient) });
var __VLS_409;
var __VLS_410;
if (__VLS_ctx.newClientError) {
    let __VLS_413;
    /** @ts-ignore @type {typeof __VLS_components.vAlert | typeof __VLS_components.VAlert} */
    vAlert;
    // @ts-ignore
    const __VLS_414 = __VLS_asFunctionalComponent1(__VLS_413, new __VLS_413({
        type: "error",
        density: "compact",
        ...{ class: "mt-2" },
        text: (__VLS_ctx.newClientError),
    }));
    const __VLS_415 = __VLS_414({
        type: "error",
        density: "compact",
        ...{ class: "mt-2" },
        text: (__VLS_ctx.newClientError),
    }, ...__VLS_functionalComponentArgsRest(__VLS_414));
    /** @type {__VLS_StyleScopedClasses['mt-2']} */ ;
}
// @ts-ignore
[newClientDialog, newClientName, submitNewClient, newClientError, newClientError,];
var __VLS_403;
let __VLS_418;
/** @ts-ignore @type {typeof __VLS_components.vCardActions | typeof __VLS_components.VCardActions | typeof __VLS_components.vCardActions | typeof __VLS_components.VCardActions} */
vCardActions;
// @ts-ignore
const __VLS_419 = __VLS_asFunctionalComponent1(__VLS_418, new __VLS_418({}));
const __VLS_420 = __VLS_419({}, ...__VLS_functionalComponentArgsRest(__VLS_419));
const { default: __VLS_423 } = __VLS_421.slots;
let __VLS_424;
/** @ts-ignore @type {typeof __VLS_components.vSpacer | typeof __VLS_components.VSpacer} */
vSpacer;
// @ts-ignore
const __VLS_425 = __VLS_asFunctionalComponent1(__VLS_424, new __VLS_424({}));
const __VLS_426 = __VLS_425({}, ...__VLS_functionalComponentArgsRest(__VLS_425));
let __VLS_429;
/** @ts-ignore @type {typeof __VLS_components.vBtn | typeof __VLS_components.VBtn | typeof __VLS_components.vBtn | typeof __VLS_components.VBtn} */
vBtn;
// @ts-ignore
const __VLS_430 = __VLS_asFunctionalComponent1(__VLS_429, new __VLS_429({
    ...{ 'onClick': {} },
    variant: "text",
}));
const __VLS_431 = __VLS_430({
    ...{ 'onClick': {} },
    variant: "text",
}, ...__VLS_functionalComponentArgsRest(__VLS_430));
let __VLS_434;
const __VLS_435 = ({ click: {} },
    { onClick: (...[$event]) => {
            __VLS_ctx.newClientDialog = false;
            // @ts-ignore
            [newClientDialog,];
        } });
const { default: __VLS_436 } = __VLS_432.slots;
// @ts-ignore
[];
var __VLS_432;
var __VLS_433;
let __VLS_437;
/** @ts-ignore @type {typeof __VLS_components.vBtn | typeof __VLS_components.VBtn | typeof __VLS_components.vBtn | typeof __VLS_components.VBtn} */
vBtn;
// @ts-ignore
const __VLS_438 = __VLS_asFunctionalComponent1(__VLS_437, new __VLS_437({
    ...{ 'onClick': {} },
    color: "primary",
    loading: (__VLS_ctx.creatingClient),
}));
const __VLS_439 = __VLS_438({
    ...{ 'onClick': {} },
    color: "primary",
    loading: (__VLS_ctx.creatingClient),
}, ...__VLS_functionalComponentArgsRest(__VLS_438));
let __VLS_442;
const __VLS_443 = ({ click: {} },
    { onClick: (__VLS_ctx.submitNewClient) });
const { default: __VLS_444 } = __VLS_440.slots;
// @ts-ignore
[submitNewClient, creatingClient,];
var __VLS_440;
var __VLS_441;
// @ts-ignore
[];
var __VLS_421;
// @ts-ignore
[];
var __VLS_397;
// @ts-ignore
[];
var __VLS_391;
let __VLS_445;
/** @ts-ignore @type {typeof __VLS_components.vSnackbar | typeof __VLS_components.VSnackbar | typeof __VLS_components.vSnackbar | typeof __VLS_components.VSnackbar} */
vSnackbar;
// @ts-ignore
const __VLS_446 = __VLS_asFunctionalComponent1(__VLS_445, new __VLS_445({
    modelValue: (__VLS_ctx.snackbar),
    timeout: (4000),
}));
const __VLS_447 = __VLS_446({
    modelValue: (__VLS_ctx.snackbar),
    timeout: (4000),
}, ...__VLS_functionalComponentArgsRest(__VLS_446));
const { default: __VLS_450 } = __VLS_448.slots;
(__VLS_ctx.snackbarText);
// @ts-ignore
[snackbar, snackbarText,];
var __VLS_448;
// @ts-ignore
[];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
