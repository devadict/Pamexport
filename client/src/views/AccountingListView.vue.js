import { computed, onMounted, ref } from 'vue';
import { listAccountingTransactions } from '../api/accounting.js';
const entries = ref([]);
const loading = ref(true);
const error = ref(null);
const headers = [
    { title: 'Num transaction', key: 'transactionRef', width: '140px' },
    { title: 'Date', key: 'transactionDate', width: '110px' },
    { title: 'Description', key: 'description' },
    { title: 'Montant', key: 'amount', align: 'end' },
    { title: 'Num destinataire', key: 'recipientNumber' },
    { title: 'Entrée / Sortie', key: 'directionLabel', width: '120px' },
    { title: 'Num Catégorie', key: 'categoryNum', width: '110px' },
    { title: 'Catégorie', key: 'categoryLabel' },
    { title: 'Poids', key: 'weightKg', align: 'end' },
    { title: 'PU', key: 'unitPrice', align: 'end' },
];
function directionLabel(d) {
    return d === 'ENTREE' ? 'Entrée' : 'Sortie';
}
const items = computed(() => entries.value.map((row) => ({
    ...row,
    directionLabel: directionLabel(row.direction),
})));
async function load() {
    loading.value = true;
    error.value = null;
    try {
        entries.value = await listAccountingTransactions();
    }
    catch (e) {
        error.value = e instanceof Error ? e.message : 'Chargement impossible';
        entries.value = [];
    }
    finally {
        loading.value = false;
    }
}
onMounted(load);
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
__VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
    ...{ class: "d-flex flex-wrap gap-2" },
});
/** @type {__VLS_StyleScopedClasses['d-flex']} */ ;
/** @type {__VLS_StyleScopedClasses['flex-wrap']} */ ;
/** @type {__VLS_StyleScopedClasses['gap-2']} */ ;
let __VLS_0;
/** @ts-ignore @type {typeof __VLS_components.vBtn | typeof __VLS_components.VBtn | typeof __VLS_components.vBtn | typeof __VLS_components.VBtn} */
vBtn;
// @ts-ignore
const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    color: "primary",
    to: "/comptabilite/ecritures/nouvelle",
}));
const __VLS_2 = __VLS_1({
    color: "primary",
    to: "/comptabilite/ecritures/nouvelle",
}, ...__VLS_functionalComponentArgsRest(__VLS_1));
const { default: __VLS_5 } = __VLS_3.slots;
var __VLS_3;
let __VLS_6;
/** @ts-ignore @type {typeof __VLS_components.vBtn | typeof __VLS_components.VBtn | typeof __VLS_components.vBtn | typeof __VLS_components.VBtn} */
vBtn;
// @ts-ignore
const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
    variant: "tonal",
    to: "/comptabilite/import-releve",
}));
const __VLS_8 = __VLS_7({
    variant: "tonal",
    to: "/comptabilite/import-releve",
}, ...__VLS_functionalComponentArgsRest(__VLS_7));
const { default: __VLS_11 } = __VLS_9.slots;
var __VLS_9;
let __VLS_12;
/** @ts-ignore @type {typeof __VLS_components.vBtn | typeof __VLS_components.VBtn} */
vBtn;
// @ts-ignore
const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
    ...{ 'onClick': {} },
    icon: "mdi-refresh",
    variant: "text",
    loading: (__VLS_ctx.loading),
}));
const __VLS_14 = __VLS_13({
    ...{ 'onClick': {} },
    icon: "mdi-refresh",
    variant: "text",
    loading: (__VLS_ctx.loading),
}, ...__VLS_functionalComponentArgsRest(__VLS_13));
let __VLS_17;
const __VLS_18 = ({ click: {} },
    { onClick: (__VLS_ctx.load) });
var __VLS_15;
var __VLS_16;
if (__VLS_ctx.error) {
    let __VLS_19;
    /** @ts-ignore @type {typeof __VLS_components.vAlert | typeof __VLS_components.VAlert} */
    vAlert;
    // @ts-ignore
    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
        type: "error",
        ...{ class: "mb-4" },
        text: (__VLS_ctx.error),
    }));
    const __VLS_21 = __VLS_20({
        type: "error",
        ...{ class: "mb-4" },
        text: (__VLS_ctx.error),
    }, ...__VLS_functionalComponentArgsRest(__VLS_20));
    /** @type {__VLS_StyleScopedClasses['mb-4']} */ ;
}
let __VLS_24;
/** @ts-ignore @type {typeof __VLS_components.vDataTable | typeof __VLS_components.VDataTable | typeof __VLS_components.vDataTable | typeof __VLS_components.VDataTable} */
vDataTable;
// @ts-ignore
const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
    headers: (__VLS_ctx.headers),
    items: (__VLS_ctx.items),
    loading: (__VLS_ctx.loading),
    itemsPerPage: (15),
    ...{ class: "elevation-1" },
}));
const __VLS_26 = __VLS_25({
    headers: (__VLS_ctx.headers),
    items: (__VLS_ctx.items),
    loading: (__VLS_ctx.loading),
    itemsPerPage: (15),
    ...{ class: "elevation-1" },
}, ...__VLS_functionalComponentArgsRest(__VLS_25));
/** @type {__VLS_StyleScopedClasses['elevation-1']} */ ;
const { default: __VLS_29 } = __VLS_27.slots;
{
    const { 'item.description': __VLS_30 } = __VLS_27.slots;
    const [{ item }] = __VLS_vSlot(__VLS_30);
    (item.description ?? '—');
    // @ts-ignore
    [loading, loading, load, error, error, headers, items,];
}
{
    const { 'item.recipientNumber': __VLS_31 } = __VLS_27.slots;
    const [{ item }] = __VLS_vSlot(__VLS_31);
    (item.recipientNumber ?? '—');
    // @ts-ignore
    [];
}
{
    const { 'item.weightKg': __VLS_32 } = __VLS_27.slots;
    const [{ item }] = __VLS_vSlot(__VLS_32);
    (item.weightKg ?? '—');
    // @ts-ignore
    [];
}
{
    const { 'item.unitPrice': __VLS_33 } = __VLS_27.slots;
    const [{ item }] = __VLS_vSlot(__VLS_33);
    (item.unitPrice ?? '—');
    // @ts-ignore
    [];
}
// @ts-ignore
[];
var __VLS_27;
// @ts-ignore
[];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
