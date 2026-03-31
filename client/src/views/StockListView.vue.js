import { computed, ref } from 'vue';
import { deleteStorageEntry } from '../api/storageEntries.js';
import { useStorageEntries } from '../composables/useStorageEntries.js';
const { entries, loading, error, onlyActive, load } = useStorageEntries({ active: true });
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
    { title: '', key: 'actions', sortable: false, align: 'end', width: '56px' },
];
function formatKgOneDecimal(raw) {
    if (raw == null || raw === '')
        return '—';
    const n = Number(String(raw).replace(',', '.'));
    if (!Number.isFinite(n))
        return '—';
    return new Intl.NumberFormat('fr-FR', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
    }).format(n);
}
const items = computed(() => entries.value.map((row) => ({
    ...row,
    location: tunnelLabel(row),
    remainingWeightKgFormatted: formatKgOneDecimal(row.remainingWeightKg),
    remainingCartonsOnly: row.exitDate == null ? (row.remainingCartonCount ?? row.cartonCount) : 0,
})));
function tunnelLabel(row) {
    const ch = row.tunnel?.chamber?.code ?? '?';
    const t = row.tunnel?.code ?? '?';
    return `${ch} / ${t}`;
}
const confirmOpen = ref(false);
const pendingDelete = ref(null);
const deleting = ref(false);
const deleteError = ref(null);
function askDelete(row) {
    pendingDelete.value = row;
    deleteError.value = null;
    confirmOpen.value = true;
}
function cancelDelete() {
    confirmOpen.value = false;
    pendingDelete.value = null;
}
async function confirmDelete() {
    if (!pendingDelete.value)
        return;
    deleting.value = true;
    deleteError.value = null;
    try {
        await deleteStorageEntry(pendingDelete.value.id);
        confirmOpen.value = false;
        pendingDelete.value = null;
        await load();
    }
    catch (e) {
        deleteError.value = e instanceof Error ? e.message : 'Suppression impossible';
    }
    finally {
        deleting.value = false;
    }
}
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
    ...{ class: "d-flex flex-wrap align-center gap-3" },
});
/** @type {__VLS_StyleScopedClasses['d-flex']} */ ;
/** @type {__VLS_StyleScopedClasses['flex-wrap']} */ ;
/** @type {__VLS_StyleScopedClasses['align-center']} */ ;
/** @type {__VLS_StyleScopedClasses['gap-3']} */ ;
let __VLS_0;
/** @ts-ignore @type {typeof __VLS_components.vSwitch | typeof __VLS_components.VSwitch} */
vSwitch;
// @ts-ignore
const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    ...{ 'onUpdate:modelValue': {} },
    modelValue: (__VLS_ctx.onlyActive),
    hideDetails: true,
    color: "primary",
    label: "Encore en chambre seulement",
    density: "compact",
}));
const __VLS_2 = __VLS_1({
    ...{ 'onUpdate:modelValue': {} },
    modelValue: (__VLS_ctx.onlyActive),
    hideDetails: true,
    color: "primary",
    label: "Encore en chambre seulement",
    density: "compact",
}, ...__VLS_functionalComponentArgsRest(__VLS_1));
let __VLS_5;
const __VLS_6 = ({ 'update:modelValue': {} },
    { 'onUpdate:modelValue': (__VLS_ctx.load) });
var __VLS_3;
var __VLS_4;
let __VLS_7;
/** @ts-ignore @type {typeof __VLS_components.vBtn | typeof __VLS_components.VBtn} */
vBtn;
// @ts-ignore
const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
    ...{ 'onClick': {} },
    icon: "mdi-refresh",
    variant: "text",
    loading: (__VLS_ctx.loading),
}));
const __VLS_9 = __VLS_8({
    ...{ 'onClick': {} },
    icon: "mdi-refresh",
    variant: "text",
    loading: (__VLS_ctx.loading),
}, ...__VLS_functionalComponentArgsRest(__VLS_8));
let __VLS_12;
const __VLS_13 = ({ click: {} },
    { onClick: (__VLS_ctx.load) });
var __VLS_10;
var __VLS_11;
if (__VLS_ctx.error) {
    let __VLS_14;
    /** @ts-ignore @type {typeof __VLS_components.vAlert | typeof __VLS_components.VAlert} */
    vAlert;
    // @ts-ignore
    const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
        type: "error",
        ...{ class: "mb-4" },
        text: (__VLS_ctx.error),
    }));
    const __VLS_16 = __VLS_15({
        type: "error",
        ...{ class: "mb-4" },
        text: (__VLS_ctx.error),
    }, ...__VLS_functionalComponentArgsRest(__VLS_15));
    /** @type {__VLS_StyleScopedClasses['mb-4']} */ ;
}
let __VLS_19;
/** @ts-ignore @type {typeof __VLS_components.vDataTable | typeof __VLS_components.VDataTable | typeof __VLS_components.vDataTable | typeof __VLS_components.VDataTable} */
vDataTable;
// @ts-ignore
const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
    headers: (__VLS_ctx.headers),
    items: (__VLS_ctx.items),
    loading: (__VLS_ctx.loading),
    itemsPerPage: (10),
    ...{ class: "elevation-1" },
}));
const __VLS_21 = __VLS_20({
    headers: (__VLS_ctx.headers),
    items: (__VLS_ctx.items),
    loading: (__VLS_ctx.loading),
    itemsPerPage: (10),
    ...{ class: "elevation-1" },
}, ...__VLS_functionalComponentArgsRest(__VLS_20));
/** @type {__VLS_StyleScopedClasses['elevation-1']} */ ;
const { default: __VLS_24 } = __VLS_22.slots;
{
    const { 'item.client.name': __VLS_25 } = __VLS_22.slots;
    const [{ item }] = __VLS_vSlot(__VLS_25);
    (item.client?.name ?? '—');
    // @ts-ignore
    [onlyActive, load, load, loading, loading, error, error, headers, items,];
}
{
    const { 'item.frozenSpecies': __VLS_26 } = __VLS_22.slots;
    const [{ item }] = __VLS_vSlot(__VLS_26);
    (item.frozenSpecies ?? '—');
    // @ts-ignore
    [];
}
{
    const { 'item.actions': __VLS_27 } = __VLS_22.slots;
    const [{ item }] = __VLS_vSlot(__VLS_27);
    let __VLS_28;
    /** @ts-ignore @type {typeof __VLS_components.vTooltip | typeof __VLS_components.VTooltip | typeof __VLS_components.vTooltip | typeof __VLS_components.VTooltip} */
    vTooltip;
    // @ts-ignore
    const __VLS_29 = __VLS_asFunctionalComponent1(__VLS_28, new __VLS_28({
        text: "Supprimer la ligne",
    }));
    const __VLS_30 = __VLS_29({
        text: "Supprimer la ligne",
    }, ...__VLS_functionalComponentArgsRest(__VLS_29));
    const { default: __VLS_33 } = __VLS_31.slots;
    {
        const { activator: __VLS_34 } = __VLS_31.slots;
        const [{ props }] = __VLS_vSlot(__VLS_34);
        let __VLS_35;
        /** @ts-ignore @type {typeof __VLS_components.vBtn | typeof __VLS_components.VBtn} */
        vBtn;
        // @ts-ignore
        const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
            ...{ 'onClick': {} },
            ...(props),
            icon: "mdi-delete-outline",
            variant: "text",
            color: "error",
            size: "small",
        }));
        const __VLS_37 = __VLS_36({
            ...{ 'onClick': {} },
            ...(props),
            icon: "mdi-delete-outline",
            variant: "text",
            color: "error",
            size: "small",
        }, ...__VLS_functionalComponentArgsRest(__VLS_36));
        let __VLS_40;
        const __VLS_41 = ({ click: {} },
            { onClick: (...[$event]) => {
                    __VLS_ctx.askDelete(item);
                    // @ts-ignore
                    [askDelete,];
                } });
        var __VLS_38;
        var __VLS_39;
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    var __VLS_31;
    // @ts-ignore
    [];
}
// @ts-ignore
[];
var __VLS_22;
let __VLS_42;
/** @ts-ignore @type {typeof __VLS_components.vDialog | typeof __VLS_components.VDialog | typeof __VLS_components.vDialog | typeof __VLS_components.VDialog} */
vDialog;
// @ts-ignore
const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
    modelValue: (__VLS_ctx.confirmOpen),
    maxWidth: "420",
    persistent: true,
}));
const __VLS_44 = __VLS_43({
    modelValue: (__VLS_ctx.confirmOpen),
    maxWidth: "420",
    persistent: true,
}, ...__VLS_functionalComponentArgsRest(__VLS_43));
const { default: __VLS_47 } = __VLS_45.slots;
let __VLS_48;
/** @ts-ignore @type {typeof __VLS_components.vCard | typeof __VLS_components.VCard | typeof __VLS_components.vCard | typeof __VLS_components.VCard} */
vCard;
// @ts-ignore
const __VLS_49 = __VLS_asFunctionalComponent1(__VLS_48, new __VLS_48({
    title: "Supprimer l’entrée ?",
}));
const __VLS_50 = __VLS_49({
    title: "Supprimer l’entrée ?",
}, ...__VLS_functionalComponentArgsRest(__VLS_49));
const { default: __VLS_53 } = __VLS_51.slots;
let __VLS_54;
/** @ts-ignore @type {typeof __VLS_components.vCardText | typeof __VLS_components.VCardText | typeof __VLS_components.vCardText | typeof __VLS_components.VCardText} */
vCardText;
// @ts-ignore
const __VLS_55 = __VLS_asFunctionalComponent1(__VLS_54, new __VLS_54({}));
const __VLS_56 = __VLS_55({}, ...__VLS_functionalComponentArgsRest(__VLS_55));
const { default: __VLS_59 } = __VLS_57.slots;
if (__VLS_ctx.pendingDelete) {
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "text-body-2" },
    });
    /** @type {__VLS_StyleScopedClasses['text-body-2']} */ ;
    (__VLS_ctx.pendingDelete.id);
    (__VLS_ctx.pendingDelete.productName);
    (__VLS_ctx.pendingDelete.client?.name ?? 'Client');
}
if (__VLS_ctx.deleteError) {
    let __VLS_60;
    /** @ts-ignore @type {typeof __VLS_components.vAlert | typeof __VLS_components.VAlert} */
    vAlert;
    // @ts-ignore
    const __VLS_61 = __VLS_asFunctionalComponent1(__VLS_60, new __VLS_60({
        type: "error",
        density: "compact",
        ...{ class: "mt-2" },
        text: (__VLS_ctx.deleteError),
    }));
    const __VLS_62 = __VLS_61({
        type: "error",
        density: "compact",
        ...{ class: "mt-2" },
        text: (__VLS_ctx.deleteError),
    }, ...__VLS_functionalComponentArgsRest(__VLS_61));
    /** @type {__VLS_StyleScopedClasses['mt-2']} */ ;
}
// @ts-ignore
[confirmOpen, pendingDelete, pendingDelete, pendingDelete, pendingDelete, deleteError, deleteError,];
var __VLS_57;
let __VLS_65;
/** @ts-ignore @type {typeof __VLS_components.vCardActions | typeof __VLS_components.VCardActions | typeof __VLS_components.vCardActions | typeof __VLS_components.VCardActions} */
vCardActions;
// @ts-ignore
const __VLS_66 = __VLS_asFunctionalComponent1(__VLS_65, new __VLS_65({}));
const __VLS_67 = __VLS_66({}, ...__VLS_functionalComponentArgsRest(__VLS_66));
const { default: __VLS_70 } = __VLS_68.slots;
let __VLS_71;
/** @ts-ignore @type {typeof __VLS_components.vSpacer | typeof __VLS_components.VSpacer} */
vSpacer;
// @ts-ignore
const __VLS_72 = __VLS_asFunctionalComponent1(__VLS_71, new __VLS_71({}));
const __VLS_73 = __VLS_72({}, ...__VLS_functionalComponentArgsRest(__VLS_72));
let __VLS_76;
/** @ts-ignore @type {typeof __VLS_components.vBtn | typeof __VLS_components.VBtn | typeof __VLS_components.vBtn | typeof __VLS_components.VBtn} */
vBtn;
// @ts-ignore
const __VLS_77 = __VLS_asFunctionalComponent1(__VLS_76, new __VLS_76({
    ...{ 'onClick': {} },
    variant: "text",
    disabled: (__VLS_ctx.deleting),
}));
const __VLS_78 = __VLS_77({
    ...{ 'onClick': {} },
    variant: "text",
    disabled: (__VLS_ctx.deleting),
}, ...__VLS_functionalComponentArgsRest(__VLS_77));
let __VLS_81;
const __VLS_82 = ({ click: {} },
    { onClick: (__VLS_ctx.cancelDelete) });
const { default: __VLS_83 } = __VLS_79.slots;
// @ts-ignore
[deleting, cancelDelete,];
var __VLS_79;
var __VLS_80;
let __VLS_84;
/** @ts-ignore @type {typeof __VLS_components.vBtn | typeof __VLS_components.VBtn | typeof __VLS_components.vBtn | typeof __VLS_components.VBtn} */
vBtn;
// @ts-ignore
const __VLS_85 = __VLS_asFunctionalComponent1(__VLS_84, new __VLS_84({
    ...{ 'onClick': {} },
    color: "error",
    loading: (__VLS_ctx.deleting),
}));
const __VLS_86 = __VLS_85({
    ...{ 'onClick': {} },
    color: "error",
    loading: (__VLS_ctx.deleting),
}, ...__VLS_functionalComponentArgsRest(__VLS_85));
let __VLS_89;
const __VLS_90 = ({ click: {} },
    { onClick: (__VLS_ctx.confirmDelete) });
const { default: __VLS_91 } = __VLS_87.slots;
// @ts-ignore
[deleting, confirmDelete,];
var __VLS_87;
var __VLS_88;
// @ts-ignore
[];
var __VLS_68;
// @ts-ignore
[];
var __VLS_51;
// @ts-ignore
[];
var __VLS_45;
// @ts-ignore
[];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
