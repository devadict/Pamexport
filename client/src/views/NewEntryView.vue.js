import { computed, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { createClient, listClients } from '../api/clients.js';
import { createStorageEntry } from '../api/storageEntries.js';
import { listTunnels, tunnelLabel } from '../api/tunnels.js';
const router = useRouter();
const clients = ref([]);
const tunnels = ref([]);
const loadError = ref(null);
const loadingMeta = ref(true);
const clientId = ref(null);
const tunnelId = ref(null);
const serviceType = ref('CONGELATION');
const frozenSpecies = ref(null);
const entryDate = ref(todayIso());
const entryTime = ref(nowTimeHm());
const productName = ref('');
const weightKg = ref('');
const cartonCount = ref(1);
const pointerName = ref('');
const submitting = ref(false);
const submitError = ref(null);
const snackbar = ref(false);
const snackbarText = ref('');
const newClientDialog = ref(false);
const newClientName = ref('');
const creatingClient = ref(false);
const newClientError = ref(null);
const serviceItems = [
    { title: 'Congélation', value: 'CONGELATION' },
    { title: 'Stockage', value: 'STOCKAGE' },
];
const speciesItems = [
    { title: 'Poulpe', value: 'POULPE' },
    { title: 'Calamar', value: 'CALAMAR' },
    { title: 'Autres', value: 'AUTRES' },
];
const tunnelSelectItems = computed(() => tunnels.value.map((t) => ({
    title: tunnelLabel(t),
    value: t.id,
})));
const showSpecies = computed(() => serviceType.value === 'CONGELATION');
watch(serviceType, (v) => {
    if (v === 'STOCKAGE') {
        frozenSpecies.value = null;
    }
});
watch(frozenSpecies, (v) => {
    if (serviceType.value !== 'CONGELATION')
        return;
    if (v === 'POULPE') {
        productName.value = 'Poulpe';
    }
    else if (v === 'CALAMAR') {
        productName.value = 'Calamar';
    }
    else {
        productName.value = '';
    }
});
function todayIso() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}
function nowTimeHm() {
    const d = new Date();
    const h = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${h}:${min}`;
}
async function loadMeta() {
    loadingMeta.value = true;
    loadError.value = null;
    try {
        const [c, t] = await Promise.all([listClients(), listTunnels()]);
        clients.value = c;
        tunnels.value = t;
    }
    catch (e) {
        loadError.value = e instanceof Error ? e.message : 'Impossible de charger les listes';
    }
    finally {
        loadingMeta.value = false;
    }
}
onMounted(loadMeta);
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
async function onSubmit() {
    submitError.value = null;
    if (clientId.value == null) {
        submitError.value = 'Choisis un client';
        return;
    }
    if (tunnelId.value == null) {
        submitError.value = 'Choisis un emplacement (tunnel)';
        return;
    }
    if (!productName.value.trim()) {
        submitError.value = 'Nom du produit requis';
        return;
    }
    if (!weightKg.value.trim()) {
        submitError.value = 'Poids au dépôt (kg) requis';
        return;
    }
    if (!pointerName.value.trim()) {
        submitError.value = 'Nom du pointeur requis';
        return;
    }
    if (serviceType.value === 'CONGELATION' && frozenSpecies.value == null) {
        submitError.value = 'Espèce tarifaire requise pour la congélation';
        return;
    }
    const cc = Number(cartonCount.value);
    if (!Number.isInteger(cc) || cc < 1) {
        submitError.value = 'Nombre de cartons : entier ≥ 1';
        return;
    }
    submitting.value = true;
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
        });
        snackbarText.value = 'Entrée enregistrée';
        snackbar.value = true;
        router.push({ name: 'logistique-stock' });
    }
    catch (e) {
        submitError.value = e instanceof Error ? e.message : 'Erreur à l’enregistrement';
    }
    finally {
        submitting.value = false;
    }
}
const __VLS_ctx = {
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
let __VLS_0;
/** @ts-ignore @type {typeof __VLS_components.vRow | typeof __VLS_components.VRow | typeof __VLS_components.vRow | typeof __VLS_components.VRow} */
vRow;
// @ts-ignore
const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    justify: "center",
}));
const __VLS_2 = __VLS_1({
    justify: "center",
}, ...__VLS_functionalComponentArgsRest(__VLS_1));
var __VLS_5 = {};
const { default: __VLS_6 } = __VLS_3.slots;
let __VLS_7;
/** @ts-ignore @type {typeof __VLS_components.vCol | typeof __VLS_components.VCol | typeof __VLS_components.vCol | typeof __VLS_components.VCol} */
vCol;
// @ts-ignore
const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
    cols: "12",
    lg: "10",
    xl: "8",
}));
const __VLS_9 = __VLS_8({
    cols: "12",
    lg: "10",
    xl: "8",
}, ...__VLS_functionalComponentArgsRest(__VLS_8));
const { default: __VLS_12 } = __VLS_10.slots;
__VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
    ...{ class: "d-flex flex-wrap align-center gap-2 mb-4" },
});
/** @type {__VLS_StyleScopedClasses['d-flex']} */ ;
/** @type {__VLS_StyleScopedClasses['flex-wrap']} */ ;
/** @type {__VLS_StyleScopedClasses['align-center']} */ ;
/** @type {__VLS_StyleScopedClasses['gap-2']} */ ;
/** @type {__VLS_StyleScopedClasses['mb-4']} */ ;
let __VLS_13;
/** @ts-ignore @type {typeof __VLS_components.vBtn | typeof __VLS_components.VBtn | typeof __VLS_components.vBtn | typeof __VLS_components.VBtn} */
vBtn;
// @ts-ignore
const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
    to: ({ name: 'logistique-stock' }),
    variant: "text",
    prependIcon: "mdi-arrow-left",
}));
const __VLS_15 = __VLS_14({
    to: ({ name: 'logistique-stock' }),
    variant: "text",
    prependIcon: "mdi-arrow-left",
}, ...__VLS_functionalComponentArgsRest(__VLS_14));
const { default: __VLS_18 } = __VLS_16.slots;
var __VLS_16;
__VLS_asFunctionalElement1(__VLS_intrinsics.h1, __VLS_intrinsics.h1)({
    ...{ class: "text-h5" },
});
/** @type {__VLS_StyleScopedClasses['text-h5']} */ ;
if (__VLS_ctx.loadError) {
    let __VLS_19;
    /** @ts-ignore @type {typeof __VLS_components.vAlert | typeof __VLS_components.VAlert} */
    vAlert;
    // @ts-ignore
    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
        type: "error",
        ...{ class: "mb-4" },
        text: (__VLS_ctx.loadError),
    }));
    const __VLS_21 = __VLS_20({
        type: "error",
        ...{ class: "mb-4" },
        text: (__VLS_ctx.loadError),
    }, ...__VLS_functionalComponentArgsRest(__VLS_20));
    /** @type {__VLS_StyleScopedClasses['mb-4']} */ ;
}
else if (__VLS_ctx.loadingMeta) {
    let __VLS_24;
    /** @ts-ignore @type {typeof __VLS_components.vSkeletonLoader | typeof __VLS_components.VSkeletonLoader} */
    vSkeletonLoader;
    // @ts-ignore
    const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
        type: "article",
        ...{ class: "mb-4" },
    }));
    const __VLS_26 = __VLS_25({
        type: "article",
        ...{ class: "mb-4" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_25));
    /** @type {__VLS_StyleScopedClasses['mb-4']} */ ;
}
else {
    let __VLS_29;
    /** @ts-ignore @type {typeof __VLS_components.vCard | typeof __VLS_components.VCard | typeof __VLS_components.vCard | typeof __VLS_components.VCard} */
    vCard;
    // @ts-ignore
    const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
        elevation: "2",
        ...{ class: "pa-4" },
    }));
    const __VLS_31 = __VLS_30({
        elevation: "2",
        ...{ class: "pa-4" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_30));
    /** @type {__VLS_StyleScopedClasses['pa-4']} */ ;
    const { default: __VLS_34 } = __VLS_32.slots;
    let __VLS_35;
    /** @ts-ignore @type {typeof __VLS_components.vCardSubtitle | typeof __VLS_components.VCardSubtitle | typeof __VLS_components.vCardSubtitle | typeof __VLS_components.VCardSubtitle} */
    vCardSubtitle;
    // @ts-ignore
    const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
        ...{ class: "px-0 pb-4" },
    }));
    const __VLS_37 = __VLS_36({
        ...{ class: "px-0 pb-4" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_36));
    /** @type {__VLS_StyleScopedClasses['px-0']} */ ;
    /** @type {__VLS_StyleScopedClasses['pb-4']} */ ;
    const { default: __VLS_40 } = __VLS_38.slots;
    // @ts-ignore
    [loadError, loadError, loadingMeta,];
    var __VLS_38;
    if (__VLS_ctx.clients.length === 0) {
        let __VLS_41;
        /** @ts-ignore @type {typeof __VLS_components.vAlert | typeof __VLS_components.VAlert} */
        vAlert;
        // @ts-ignore
        const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
            type: "warning",
            variant: "tonal",
            ...{ class: "mb-4" },
            text: "Aucun client : ajoute-en un avec le bouton ci-dessous.",
        }));
        const __VLS_43 = __VLS_42({
            type: "warning",
            variant: "tonal",
            ...{ class: "mb-4" },
            text: "Aucun client : ajoute-en un avec le bouton ci-dessous.",
        }, ...__VLS_functionalComponentArgsRest(__VLS_42));
        /** @type {__VLS_StyleScopedClasses['mb-4']} */ ;
    }
    if (__VLS_ctx.tunnels.length === 0) {
        let __VLS_46;
        /** @ts-ignore @type {typeof __VLS_components.vAlert | typeof __VLS_components.VAlert | typeof __VLS_components.vAlert | typeof __VLS_components.VAlert} */
        vAlert;
        // @ts-ignore
        const __VLS_47 = __VLS_asFunctionalComponent1(__VLS_46, new __VLS_46({
            type: "warning",
            variant: "tonal",
            ...{ class: "mb-4" },
        }));
        const __VLS_48 = __VLS_47({
            type: "warning",
            variant: "tonal",
            ...{ class: "mb-4" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_47));
        /** @type {__VLS_StyleScopedClasses['mb-4']} */ ;
        const { default: __VLS_51 } = __VLS_49.slots;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "text-body-2" },
        });
        /** @type {__VLS_StyleScopedClasses['text-body-2']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.code, __VLS_intrinsics.code)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
            ...{ class: "text-body-2 mt-2 mb-0 pl-4" },
        });
        /** @type {__VLS_StyleScopedClasses['text-body-2']} */ ;
        /** @type {__VLS_StyleScopedClasses['mt-2']} */ ;
        /** @type {__VLS_StyleScopedClasses['mb-0']} */ ;
        /** @type {__VLS_StyleScopedClasses['pl-4']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.code, __VLS_intrinsics.code)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.code, __VLS_intrinsics.code)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.code, __VLS_intrinsics.code)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.a, __VLS_intrinsics.a)({
            href: "/api/tunnels",
            target: "_blank",
            rel: "noopener",
        });
        // @ts-ignore
        [clients, tunnels,];
        var __VLS_49;
    }
    let __VLS_52;
    /** @ts-ignore @type {typeof __VLS_components.vForm | typeof __VLS_components.VForm | typeof __VLS_components.vForm | typeof __VLS_components.VForm} */
    vForm;
    // @ts-ignore
    const __VLS_53 = __VLS_asFunctionalComponent1(__VLS_52, new __VLS_52({
        ...{ 'onSubmit': {} },
    }));
    const __VLS_54 = __VLS_53({
        ...{ 'onSubmit': {} },
    }, ...__VLS_functionalComponentArgsRest(__VLS_53));
    let __VLS_57;
    const __VLS_58 = ({ submit: {} },
        { onSubmit: (__VLS_ctx.onSubmit) });
    const { default: __VLS_59 } = __VLS_55.slots;
    let __VLS_60;
    /** @ts-ignore @type {typeof __VLS_components.vRow | typeof __VLS_components.VRow | typeof __VLS_components.vRow | typeof __VLS_components.VRow} */
    vRow;
    // @ts-ignore
    const __VLS_61 = __VLS_asFunctionalComponent1(__VLS_60, new __VLS_60({
        dense: true,
    }));
    const __VLS_62 = __VLS_61({
        dense: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_61));
    const { default: __VLS_65 } = __VLS_63.slots;
    let __VLS_66;
    /** @ts-ignore @type {typeof __VLS_components.vCol | typeof __VLS_components.VCol | typeof __VLS_components.vCol | typeof __VLS_components.VCol} */
    vCol;
    // @ts-ignore
    const __VLS_67 = __VLS_asFunctionalComponent1(__VLS_66, new __VLS_66({
        cols: "12",
        md: "6",
    }));
    const __VLS_68 = __VLS_67({
        cols: "12",
        md: "6",
    }, ...__VLS_functionalComponentArgsRest(__VLS_67));
    const { default: __VLS_71 } = __VLS_69.slots;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "d-flex flex-wrap gap-2 align-start" },
    });
    /** @type {__VLS_StyleScopedClasses['d-flex']} */ ;
    /** @type {__VLS_StyleScopedClasses['flex-wrap']} */ ;
    /** @type {__VLS_StyleScopedClasses['gap-2']} */ ;
    /** @type {__VLS_StyleScopedClasses['align-start']} */ ;
    let __VLS_72;
    /** @ts-ignore @type {typeof __VLS_components.vSelect | typeof __VLS_components.VSelect} */
    vSelect;
    // @ts-ignore
    const __VLS_73 = __VLS_asFunctionalComponent1(__VLS_72, new __VLS_72({
        modelValue: (__VLS_ctx.clientId),
        items: (__VLS_ctx.clients),
        itemTitle: "name",
        itemValue: "id",
        label: "Client *",
        variant: "outlined",
        density: "comfortable",
        clearable: true,
        hideDetails: "auto",
        ...{ class: "flex-grow-1" },
    }));
    const __VLS_74 = __VLS_73({
        modelValue: (__VLS_ctx.clientId),
        items: (__VLS_ctx.clients),
        itemTitle: "name",
        itemValue: "id",
        label: "Client *",
        variant: "outlined",
        density: "comfortable",
        clearable: true,
        hideDetails: "auto",
        ...{ class: "flex-grow-1" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_73));
    /** @type {__VLS_StyleScopedClasses['flex-grow-1']} */ ;
    let __VLS_77;
    /** @ts-ignore @type {typeof __VLS_components.vBtn | typeof __VLS_components.VBtn | typeof __VLS_components.vBtn | typeof __VLS_components.VBtn} */
    vBtn;
    // @ts-ignore
    const __VLS_78 = __VLS_asFunctionalComponent1(__VLS_77, new __VLS_77({
        ...{ 'onClick': {} },
        color: "primary",
        variant: "tonal",
        ...{ class: "mt-1" },
    }));
    const __VLS_79 = __VLS_78({
        ...{ 'onClick': {} },
        color: "primary",
        variant: "tonal",
        ...{ class: "mt-1" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_78));
    let __VLS_82;
    const __VLS_83 = ({ click: {} },
        { onClick: (...[$event]) => {
                if (!!(__VLS_ctx.loadError))
                    return;
                if (!!(__VLS_ctx.loadingMeta))
                    return;
                __VLS_ctx.newClientDialog = true;
                // @ts-ignore
                [clients, onSubmit, clientId, newClientDialog,];
            } });
    /** @type {__VLS_StyleScopedClasses['mt-1']} */ ;
    const { default: __VLS_84 } = __VLS_80.slots;
    // @ts-ignore
    [];
    var __VLS_80;
    var __VLS_81;
    // @ts-ignore
    [];
    var __VLS_69;
    let __VLS_85;
    /** @ts-ignore @type {typeof __VLS_components.vCol | typeof __VLS_components.VCol | typeof __VLS_components.vCol | typeof __VLS_components.VCol} */
    vCol;
    // @ts-ignore
    const __VLS_86 = __VLS_asFunctionalComponent1(__VLS_85, new __VLS_85({
        cols: "12",
        md: "6",
    }));
    const __VLS_87 = __VLS_86({
        cols: "12",
        md: "6",
    }, ...__VLS_functionalComponentArgsRest(__VLS_86));
    const { default: __VLS_90 } = __VLS_88.slots;
    let __VLS_91;
    /** @ts-ignore @type {typeof __VLS_components.vSelect | typeof __VLS_components.VSelect} */
    vSelect;
    // @ts-ignore
    const __VLS_92 = __VLS_asFunctionalComponent1(__VLS_91, new __VLS_91({
        modelValue: (__VLS_ctx.tunnelId),
        items: (__VLS_ctx.tunnelSelectItems),
        itemTitle: "title",
        itemValue: "value",
        label: "Emplacement (chambre / tunnel) *",
        variant: "outlined",
        density: "comfortable",
        clearable: true,
        hideDetails: "auto",
        noDataText: "Aucun tunnel — voir l’alerte jaune ci-dessus",
    }));
    const __VLS_93 = __VLS_92({
        modelValue: (__VLS_ctx.tunnelId),
        items: (__VLS_ctx.tunnelSelectItems),
        itemTitle: "title",
        itemValue: "value",
        label: "Emplacement (chambre / tunnel) *",
        variant: "outlined",
        density: "comfortable",
        clearable: true,
        hideDetails: "auto",
        noDataText: "Aucun tunnel — voir l’alerte jaune ci-dessus",
    }, ...__VLS_functionalComponentArgsRest(__VLS_92));
    // @ts-ignore
    [tunnelId, tunnelSelectItems,];
    var __VLS_88;
    let __VLS_96;
    /** @ts-ignore @type {typeof __VLS_components.vCol | typeof __VLS_components.VCol | typeof __VLS_components.vCol | typeof __VLS_components.VCol} */
    vCol;
    // @ts-ignore
    const __VLS_97 = __VLS_asFunctionalComponent1(__VLS_96, new __VLS_96({
        cols: "12",
        md: "6",
    }));
    const __VLS_98 = __VLS_97({
        cols: "12",
        md: "6",
    }, ...__VLS_functionalComponentArgsRest(__VLS_97));
    const { default: __VLS_101 } = __VLS_99.slots;
    let __VLS_102;
    /** @ts-ignore @type {typeof __VLS_components.vSelect | typeof __VLS_components.VSelect} */
    vSelect;
    // @ts-ignore
    const __VLS_103 = __VLS_asFunctionalComponent1(__VLS_102, new __VLS_102({
        modelValue: (__VLS_ctx.serviceType),
        items: (__VLS_ctx.serviceItems),
        itemTitle: "title",
        itemValue: "value",
        label: "Prestation *",
        variant: "outlined",
        density: "comfortable",
        hideDetails: "auto",
    }));
    const __VLS_104 = __VLS_103({
        modelValue: (__VLS_ctx.serviceType),
        items: (__VLS_ctx.serviceItems),
        itemTitle: "title",
        itemValue: "value",
        label: "Prestation *",
        variant: "outlined",
        density: "comfortable",
        hideDetails: "auto",
    }, ...__VLS_functionalComponentArgsRest(__VLS_103));
    // @ts-ignore
    [serviceType, serviceItems,];
    var __VLS_99;
    if (__VLS_ctx.showSpecies) {
        let __VLS_107;
        /** @ts-ignore @type {typeof __VLS_components.vCol | typeof __VLS_components.VCol | typeof __VLS_components.vCol | typeof __VLS_components.VCol} */
        vCol;
        // @ts-ignore
        const __VLS_108 = __VLS_asFunctionalComponent1(__VLS_107, new __VLS_107({
            cols: "12",
            md: "6",
        }));
        const __VLS_109 = __VLS_108({
            cols: "12",
            md: "6",
        }, ...__VLS_functionalComponentArgsRest(__VLS_108));
        const { default: __VLS_112 } = __VLS_110.slots;
        let __VLS_113;
        /** @ts-ignore @type {typeof __VLS_components.vSelect | typeof __VLS_components.VSelect} */
        vSelect;
        // @ts-ignore
        const __VLS_114 = __VLS_asFunctionalComponent1(__VLS_113, new __VLS_113({
            modelValue: (__VLS_ctx.frozenSpecies),
            items: (__VLS_ctx.speciesItems),
            itemTitle: "title",
            itemValue: "value",
            label: "Espèce (tarif congélation) *",
            placeholder: "Choisir une espèce",
            variant: "outlined",
            density: "comfortable",
            clearable: true,
            hideDetails: "auto",
        }));
        const __VLS_115 = __VLS_114({
            modelValue: (__VLS_ctx.frozenSpecies),
            items: (__VLS_ctx.speciesItems),
            itemTitle: "title",
            itemValue: "value",
            label: "Espèce (tarif congélation) *",
            placeholder: "Choisir une espèce",
            variant: "outlined",
            density: "comfortable",
            clearable: true,
            hideDetails: "auto",
        }, ...__VLS_functionalComponentArgsRest(__VLS_114));
        // @ts-ignore
        [showSpecies, frozenSpecies, speciesItems,];
        var __VLS_110;
    }
    let __VLS_118;
    /** @ts-ignore @type {typeof __VLS_components.vCol | typeof __VLS_components.VCol | typeof __VLS_components.vCol | typeof __VLS_components.VCol} */
    vCol;
    // @ts-ignore
    const __VLS_119 = __VLS_asFunctionalComponent1(__VLS_118, new __VLS_118({
        cols: "12",
        md: "6",
    }));
    const __VLS_120 = __VLS_119({
        cols: "12",
        md: "6",
    }, ...__VLS_functionalComponentArgsRest(__VLS_119));
    const { default: __VLS_123 } = __VLS_121.slots;
    let __VLS_124;
    /** @ts-ignore @type {typeof __VLS_components.vTextField | typeof __VLS_components.VTextField} */
    vTextField;
    // @ts-ignore
    const __VLS_125 = __VLS_asFunctionalComponent1(__VLS_124, new __VLS_124({
        modelValue: (__VLS_ctx.entryDate),
        label: "Date d’entrée *",
        type: "date",
        variant: "outlined",
        density: "comfortable",
        hideDetails: "auto",
    }));
    const __VLS_126 = __VLS_125({
        modelValue: (__VLS_ctx.entryDate),
        label: "Date d’entrée *",
        type: "date",
        variant: "outlined",
        density: "comfortable",
        hideDetails: "auto",
    }, ...__VLS_functionalComponentArgsRest(__VLS_125));
    // @ts-ignore
    [entryDate,];
    var __VLS_121;
    let __VLS_129;
    /** @ts-ignore @type {typeof __VLS_components.vCol | typeof __VLS_components.VCol | typeof __VLS_components.vCol | typeof __VLS_components.VCol} */
    vCol;
    // @ts-ignore
    const __VLS_130 = __VLS_asFunctionalComponent1(__VLS_129, new __VLS_129({
        cols: "12",
        md: "6",
    }));
    const __VLS_131 = __VLS_130({
        cols: "12",
        md: "6",
    }, ...__VLS_functionalComponentArgsRest(__VLS_130));
    const { default: __VLS_134 } = __VLS_132.slots;
    let __VLS_135;
    /** @ts-ignore @type {typeof __VLS_components.vTextField | typeof __VLS_components.VTextField} */
    vTextField;
    // @ts-ignore
    const __VLS_136 = __VLS_asFunctionalComponent1(__VLS_135, new __VLS_135({
        modelValue: (__VLS_ctx.entryTime),
        label: "Heure d’entrée *",
        type: "time",
        variant: "outlined",
        density: "comfortable",
        hideDetails: "auto",
    }));
    const __VLS_137 = __VLS_136({
        modelValue: (__VLS_ctx.entryTime),
        label: "Heure d’entrée *",
        type: "time",
        variant: "outlined",
        density: "comfortable",
        hideDetails: "auto",
    }, ...__VLS_functionalComponentArgsRest(__VLS_136));
    // @ts-ignore
    [entryTime,];
    var __VLS_132;
    let __VLS_140;
    /** @ts-ignore @type {typeof __VLS_components.vCol | typeof __VLS_components.VCol | typeof __VLS_components.vCol | typeof __VLS_components.VCol} */
    vCol;
    // @ts-ignore
    const __VLS_141 = __VLS_asFunctionalComponent1(__VLS_140, new __VLS_140({
        cols: "12",
        md: "6",
    }));
    const __VLS_142 = __VLS_141({
        cols: "12",
        md: "6",
    }, ...__VLS_functionalComponentArgsRest(__VLS_141));
    const { default: __VLS_145 } = __VLS_143.slots;
    let __VLS_146;
    /** @ts-ignore @type {typeof __VLS_components.vTextField | typeof __VLS_components.VTextField} */
    vTextField;
    // @ts-ignore
    const __VLS_147 = __VLS_asFunctionalComponent1(__VLS_146, new __VLS_146({
        modelValue: (__VLS_ctx.productName),
        label: "Nom du produit *",
        variant: "outlined",
        density: "comfortable",
        hideDetails: "auto",
    }));
    const __VLS_148 = __VLS_147({
        modelValue: (__VLS_ctx.productName),
        label: "Nom du produit *",
        variant: "outlined",
        density: "comfortable",
        hideDetails: "auto",
    }, ...__VLS_functionalComponentArgsRest(__VLS_147));
    // @ts-ignore
    [productName,];
    var __VLS_143;
    let __VLS_151;
    /** @ts-ignore @type {typeof __VLS_components.vCol | typeof __VLS_components.VCol | typeof __VLS_components.vCol | typeof __VLS_components.VCol} */
    vCol;
    // @ts-ignore
    const __VLS_152 = __VLS_asFunctionalComponent1(__VLS_151, new __VLS_151({
        cols: "12",
        md: "4",
    }));
    const __VLS_153 = __VLS_152({
        cols: "12",
        md: "4",
    }, ...__VLS_functionalComponentArgsRest(__VLS_152));
    const { default: __VLS_156 } = __VLS_154.slots;
    let __VLS_157;
    /** @ts-ignore @type {typeof __VLS_components.vTextField | typeof __VLS_components.VTextField} */
    vTextField;
    // @ts-ignore
    const __VLS_158 = __VLS_asFunctionalComponent1(__VLS_157, new __VLS_157({
        modelValue: (__VLS_ctx.weightKg),
        label: "Poids au dépôt (kg) *",
        type: "text",
        inputmode: "decimal",
        variant: "outlined",
        density: "comfortable",
        hideDetails: "auto",
    }));
    const __VLS_159 = __VLS_158({
        modelValue: (__VLS_ctx.weightKg),
        label: "Poids au dépôt (kg) *",
        type: "text",
        inputmode: "decimal",
        variant: "outlined",
        density: "comfortable",
        hideDetails: "auto",
    }, ...__VLS_functionalComponentArgsRest(__VLS_158));
    // @ts-ignore
    [weightKg,];
    var __VLS_154;
    let __VLS_162;
    /** @ts-ignore @type {typeof __VLS_components.vCol | typeof __VLS_components.VCol | typeof __VLS_components.vCol | typeof __VLS_components.VCol} */
    vCol;
    // @ts-ignore
    const __VLS_163 = __VLS_asFunctionalComponent1(__VLS_162, new __VLS_162({
        cols: "12",
        md: "4",
    }));
    const __VLS_164 = __VLS_163({
        cols: "12",
        md: "4",
    }, ...__VLS_functionalComponentArgsRest(__VLS_163));
    const { default: __VLS_167 } = __VLS_165.slots;
    let __VLS_168;
    /** @ts-ignore @type {typeof __VLS_components.vTextField | typeof __VLS_components.VTextField} */
    vTextField;
    // @ts-ignore
    const __VLS_169 = __VLS_asFunctionalComponent1(__VLS_168, new __VLS_168({
        modelValue: (__VLS_ctx.cartonCount),
        modelModifiers: { number: true, },
        label: "Nombre de cartons *",
        type: "number",
        min: "1",
        step: "1",
        variant: "outlined",
        density: "comfortable",
        hideDetails: "auto",
    }));
    const __VLS_170 = __VLS_169({
        modelValue: (__VLS_ctx.cartonCount),
        modelModifiers: { number: true, },
        label: "Nombre de cartons *",
        type: "number",
        min: "1",
        step: "1",
        variant: "outlined",
        density: "comfortable",
        hideDetails: "auto",
    }, ...__VLS_functionalComponentArgsRest(__VLS_169));
    // @ts-ignore
    [cartonCount,];
    var __VLS_165;
    let __VLS_173;
    /** @ts-ignore @type {typeof __VLS_components.vCol | typeof __VLS_components.VCol | typeof __VLS_components.vCol | typeof __VLS_components.VCol} */
    vCol;
    // @ts-ignore
    const __VLS_174 = __VLS_asFunctionalComponent1(__VLS_173, new __VLS_173({
        cols: "12",
        md: "6",
    }));
    const __VLS_175 = __VLS_174({
        cols: "12",
        md: "6",
    }, ...__VLS_functionalComponentArgsRest(__VLS_174));
    const { default: __VLS_178 } = __VLS_176.slots;
    let __VLS_179;
    /** @ts-ignore @type {typeof __VLS_components.vTextField | typeof __VLS_components.VTextField} */
    vTextField;
    // @ts-ignore
    const __VLS_180 = __VLS_asFunctionalComponent1(__VLS_179, new __VLS_179({
        modelValue: (__VLS_ctx.pointerName),
        label: "Nom du pointeur *",
        variant: "outlined",
        density: "comfortable",
        hideDetails: "auto",
    }));
    const __VLS_181 = __VLS_180({
        modelValue: (__VLS_ctx.pointerName),
        label: "Nom du pointeur *",
        variant: "outlined",
        density: "comfortable",
        hideDetails: "auto",
    }, ...__VLS_functionalComponentArgsRest(__VLS_180));
    // @ts-ignore
    [pointerName,];
    var __VLS_176;
    // @ts-ignore
    [];
    var __VLS_63;
    if (__VLS_ctx.submitError) {
        let __VLS_184;
        /** @ts-ignore @type {typeof __VLS_components.vAlert | typeof __VLS_components.VAlert} */
        vAlert;
        // @ts-ignore
        const __VLS_185 = __VLS_asFunctionalComponent1(__VLS_184, new __VLS_184({
            type: "error",
            ...{ class: "mt-4" },
            density: "compact",
            text: (__VLS_ctx.submitError),
        }));
        const __VLS_186 = __VLS_185({
            type: "error",
            ...{ class: "mt-4" },
            density: "compact",
            text: (__VLS_ctx.submitError),
        }, ...__VLS_functionalComponentArgsRest(__VLS_185));
        /** @type {__VLS_StyleScopedClasses['mt-4']} */ ;
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "d-flex flex-wrap gap-3 mt-6" },
    });
    /** @type {__VLS_StyleScopedClasses['d-flex']} */ ;
    /** @type {__VLS_StyleScopedClasses['flex-wrap']} */ ;
    /** @type {__VLS_StyleScopedClasses['gap-3']} */ ;
    /** @type {__VLS_StyleScopedClasses['mt-6']} */ ;
    let __VLS_189;
    /** @ts-ignore @type {typeof __VLS_components.vBtn | typeof __VLS_components.VBtn | typeof __VLS_components.vBtn | typeof __VLS_components.VBtn} */
    vBtn;
    // @ts-ignore
    const __VLS_190 = __VLS_asFunctionalComponent1(__VLS_189, new __VLS_189({
        type: "submit",
        color: "primary",
        loading: (__VLS_ctx.submitting),
        size: "large",
    }));
    const __VLS_191 = __VLS_190({
        type: "submit",
        color: "primary",
        loading: (__VLS_ctx.submitting),
        size: "large",
    }, ...__VLS_functionalComponentArgsRest(__VLS_190));
    const { default: __VLS_194 } = __VLS_192.slots;
    // @ts-ignore
    [submitError, submitError, submitting,];
    var __VLS_192;
    let __VLS_195;
    /** @ts-ignore @type {typeof __VLS_components.vBtn | typeof __VLS_components.VBtn | typeof __VLS_components.vBtn | typeof __VLS_components.VBtn} */
    vBtn;
    // @ts-ignore
    const __VLS_196 = __VLS_asFunctionalComponent1(__VLS_195, new __VLS_195({
        ...{ 'onClick': {} },
        type: "button",
        variant: "text",
    }));
    const __VLS_197 = __VLS_196({
        ...{ 'onClick': {} },
        type: "button",
        variant: "text",
    }, ...__VLS_functionalComponentArgsRest(__VLS_196));
    let __VLS_200;
    const __VLS_201 = ({ click: {} },
        { onClick: (...[$event]) => {
                if (!!(__VLS_ctx.loadError))
                    return;
                if (!!(__VLS_ctx.loadingMeta))
                    return;
                __VLS_ctx.router.push({ name: 'logistique-stock' });
                // @ts-ignore
                [router,];
            } });
    const { default: __VLS_202 } = __VLS_198.slots;
    // @ts-ignore
    [];
    var __VLS_198;
    var __VLS_199;
    // @ts-ignore
    [];
    var __VLS_55;
    var __VLS_56;
    // @ts-ignore
    [];
    var __VLS_32;
}
let __VLS_203;
/** @ts-ignore @type {typeof __VLS_components.vDialog | typeof __VLS_components.VDialog | typeof __VLS_components.vDialog | typeof __VLS_components.VDialog} */
vDialog;
// @ts-ignore
const __VLS_204 = __VLS_asFunctionalComponent1(__VLS_203, new __VLS_203({
    modelValue: (__VLS_ctx.newClientDialog),
    maxWidth: "420",
}));
const __VLS_205 = __VLS_204({
    modelValue: (__VLS_ctx.newClientDialog),
    maxWidth: "420",
}, ...__VLS_functionalComponentArgsRest(__VLS_204));
const { default: __VLS_208 } = __VLS_206.slots;
let __VLS_209;
/** @ts-ignore @type {typeof __VLS_components.vCard | typeof __VLS_components.VCard | typeof __VLS_components.vCard | typeof __VLS_components.VCard} */
vCard;
// @ts-ignore
const __VLS_210 = __VLS_asFunctionalComponent1(__VLS_209, new __VLS_209({
    title: "Nouveau client",
}));
const __VLS_211 = __VLS_210({
    title: "Nouveau client",
}, ...__VLS_functionalComponentArgsRest(__VLS_210));
const { default: __VLS_214 } = __VLS_212.slots;
let __VLS_215;
/** @ts-ignore @type {typeof __VLS_components.vCardText | typeof __VLS_components.VCardText | typeof __VLS_components.vCardText | typeof __VLS_components.VCardText} */
vCardText;
// @ts-ignore
const __VLS_216 = __VLS_asFunctionalComponent1(__VLS_215, new __VLS_215({}));
const __VLS_217 = __VLS_216({}, ...__VLS_functionalComponentArgsRest(__VLS_216));
const { default: __VLS_220 } = __VLS_218.slots;
let __VLS_221;
/** @ts-ignore @type {typeof __VLS_components.vTextField | typeof __VLS_components.VTextField} */
vTextField;
// @ts-ignore
const __VLS_222 = __VLS_asFunctionalComponent1(__VLS_221, new __VLS_221({
    ...{ 'onKeyup': {} },
    modelValue: (__VLS_ctx.newClientName),
    label: "Nom de l’entreprise *",
    variant: "outlined",
    density: "comfortable",
    autofocus: true,
}));
const __VLS_223 = __VLS_222({
    ...{ 'onKeyup': {} },
    modelValue: (__VLS_ctx.newClientName),
    label: "Nom de l’entreprise *",
    variant: "outlined",
    density: "comfortable",
    autofocus: true,
}, ...__VLS_functionalComponentArgsRest(__VLS_222));
let __VLS_226;
const __VLS_227 = ({ keyup: {} },
    { onKeyup: (__VLS_ctx.submitNewClient) });
var __VLS_224;
var __VLS_225;
if (__VLS_ctx.newClientError) {
    let __VLS_228;
    /** @ts-ignore @type {typeof __VLS_components.vAlert | typeof __VLS_components.VAlert} */
    vAlert;
    // @ts-ignore
    const __VLS_229 = __VLS_asFunctionalComponent1(__VLS_228, new __VLS_228({
        type: "error",
        density: "compact",
        ...{ class: "mt-2" },
        text: (__VLS_ctx.newClientError),
    }));
    const __VLS_230 = __VLS_229({
        type: "error",
        density: "compact",
        ...{ class: "mt-2" },
        text: (__VLS_ctx.newClientError),
    }, ...__VLS_functionalComponentArgsRest(__VLS_229));
    /** @type {__VLS_StyleScopedClasses['mt-2']} */ ;
}
// @ts-ignore
[newClientDialog, newClientName, submitNewClient, newClientError, newClientError,];
var __VLS_218;
let __VLS_233;
/** @ts-ignore @type {typeof __VLS_components.vCardActions | typeof __VLS_components.VCardActions | typeof __VLS_components.vCardActions | typeof __VLS_components.VCardActions} */
vCardActions;
// @ts-ignore
const __VLS_234 = __VLS_asFunctionalComponent1(__VLS_233, new __VLS_233({}));
const __VLS_235 = __VLS_234({}, ...__VLS_functionalComponentArgsRest(__VLS_234));
const { default: __VLS_238 } = __VLS_236.slots;
let __VLS_239;
/** @ts-ignore @type {typeof __VLS_components.vSpacer | typeof __VLS_components.VSpacer} */
vSpacer;
// @ts-ignore
const __VLS_240 = __VLS_asFunctionalComponent1(__VLS_239, new __VLS_239({}));
const __VLS_241 = __VLS_240({}, ...__VLS_functionalComponentArgsRest(__VLS_240));
let __VLS_244;
/** @ts-ignore @type {typeof __VLS_components.vBtn | typeof __VLS_components.VBtn | typeof __VLS_components.vBtn | typeof __VLS_components.VBtn} */
vBtn;
// @ts-ignore
const __VLS_245 = __VLS_asFunctionalComponent1(__VLS_244, new __VLS_244({
    ...{ 'onClick': {} },
    variant: "text",
}));
const __VLS_246 = __VLS_245({
    ...{ 'onClick': {} },
    variant: "text",
}, ...__VLS_functionalComponentArgsRest(__VLS_245));
let __VLS_249;
const __VLS_250 = ({ click: {} },
    { onClick: (...[$event]) => {
            __VLS_ctx.newClientDialog = false;
            // @ts-ignore
            [newClientDialog,];
        } });
const { default: __VLS_251 } = __VLS_247.slots;
// @ts-ignore
[];
var __VLS_247;
var __VLS_248;
let __VLS_252;
/** @ts-ignore @type {typeof __VLS_components.vBtn | typeof __VLS_components.VBtn | typeof __VLS_components.vBtn | typeof __VLS_components.VBtn} */
vBtn;
// @ts-ignore
const __VLS_253 = __VLS_asFunctionalComponent1(__VLS_252, new __VLS_252({
    ...{ 'onClick': {} },
    color: "primary",
    loading: (__VLS_ctx.creatingClient),
}));
const __VLS_254 = __VLS_253({
    ...{ 'onClick': {} },
    color: "primary",
    loading: (__VLS_ctx.creatingClient),
}, ...__VLS_functionalComponentArgsRest(__VLS_253));
let __VLS_257;
const __VLS_258 = ({ click: {} },
    { onClick: (__VLS_ctx.submitNewClient) });
const { default: __VLS_259 } = __VLS_255.slots;
// @ts-ignore
[submitNewClient, creatingClient,];
var __VLS_255;
var __VLS_256;
// @ts-ignore
[];
var __VLS_236;
// @ts-ignore
[];
var __VLS_212;
// @ts-ignore
[];
var __VLS_206;
let __VLS_260;
/** @ts-ignore @type {typeof __VLS_components.vSnackbar | typeof __VLS_components.VSnackbar | typeof __VLS_components.vSnackbar | typeof __VLS_components.VSnackbar} */
vSnackbar;
// @ts-ignore
const __VLS_261 = __VLS_asFunctionalComponent1(__VLS_260, new __VLS_260({
    modelValue: (__VLS_ctx.snackbar),
    timeout: (2500),
}));
const __VLS_262 = __VLS_261({
    modelValue: (__VLS_ctx.snackbar),
    timeout: (2500),
}, ...__VLS_functionalComponentArgsRest(__VLS_261));
const { default: __VLS_265 } = __VLS_263.slots;
(__VLS_ctx.snackbarText);
// @ts-ignore
[snackbar, snackbarText,];
var __VLS_263;
// @ts-ignore
[];
var __VLS_10;
// @ts-ignore
[];
var __VLS_3;
// @ts-ignore
[];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
