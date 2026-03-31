import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { batchCreateAccountingTransactions, listAccountingCategories, postAccountingOcrPreview, } from '../api/accounting.js';
const router = useRouter();
const categories = ref([]);
const loadError = ref(null);
const draftRows = ref([]);
const rawPreview = ref('');
const ocrHint = ref(null);
const ocrLoading = ref(false);
const ocrError = ref(null);
const saveLoading = ref(false);
const saveResult = ref(null);
const categoryItems = computed(() => categories.value.map((c) => ({ title: `${c.num} — ${c.name}`, value: c.num })));
const directionItems = [
    { title: 'Entrée', value: 'ENTREE' },
    { title: 'Sortie', value: 'SORTIE' },
];
const selectedCount = computed(() => draftRows.value.filter((r) => r.selected).length);
onMounted(async () => {
    try {
        categories.value = await listAccountingCategories();
    }
    catch (e) {
        loadError.value = e instanceof Error ? e.message : 'Chargement catégories impossible';
    }
});
async function onFileChange(e) {
    const input = e.target;
    const file = input.files?.[0];
    input.value = '';
    if (!file)
        return;
    ocrError.value = null;
    ocrHint.value = null;
    saveResult.value = null;
    ocrLoading.value = true;
    draftRows.value = [];
    rawPreview.value = '';
    try {
        const res = await postAccountingOcrPreview(file);
        rawPreview.value = res.rawTextPreview ?? '';
        ocrHint.value = res.hint ?? null;
        draftRows.value = res.lines.map((ln) => ({
            ...ln,
            selected: true,
            categoryNum: typeof ln.categoryNum === 'number' && Number.isInteger(ln.categoryNum) ? ln.categoryNum : null,
            transactionRef: (ln.transactionRef != null && String(ln.transactionRef).trim()) ? String(ln.transactionRef).trim() : '',
            recipientNumber: (ln.recipientNumber != null && String(ln.recipientNumber).trim()) ? String(ln.recipientNumber).trim() : '',
        }));
    }
    catch (err) {
        ocrError.value = err instanceof Error ? err.message : 'OCR impossible';
    }
    finally {
        ocrLoading.value = false;
    }
}
function toggleAll(v) {
    for (const r of draftRows.value) {
        r.selected = v;
    }
}
async function saveSelected() {
    saveResult.value = null;
    const payload = [];
    for (let i = 0; i < draftRows.value.length; i++) {
        const r = draftRows.value[i];
        if (!r.selected)
            continue;
        if (r.categoryNum == null) {
            saveResult.value = `Ligne ${i + 1} : choisissez une catégorie.`;
            return;
        }
        const amt = Number(r.amount);
        if (!(amt > 0)) {
            saveResult.value = `Ligne ${i + 1} : montant invalide.`;
            return;
        }
        payload.push({
            transactionRef: r.transactionRef.trim() || undefined,
            transactionDate: r.transactionDate,
            description: r.description || null,
            amount: amt,
            recipientNumber: r.recipientNumber.trim() || null,
            direction: r.direction,
            categoryNum: r.categoryNum,
        });
    }
    if (payload.length === 0) {
        saveResult.value = 'Cochez au moins une ligne valide.';
        return;
    }
    saveLoading.value = true;
    try {
        const out = await batchCreateAccountingTransactions(payload);
        const msg = `${out.createdCount} écriture(s) enregistrée(s).`;
        if (out.errorCount > 0) {
            saveResult.value = `${msg} ${out.errorCount} erreur(s) : ${out.errors.map((e) => `[${e.index + 1}] ${e.error}`).join(' ; ')}`;
        }
        else {
            saveResult.value = msg;
            await router.push({ name: 'comptabilite-ecritures' });
        }
    }
    catch (e) {
        saveResult.value = e instanceof Error ? e.message : 'Enregistrement impossible';
    }
    finally {
        saveLoading.value = false;
    }
}
function confidenceLabel(c) {
    if (c === 'high')
        return 'Fiable';
    if (c === 'medium')
        return 'À vérifier';
    return 'Incertain';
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
__VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
let __VLS_0;
/** @ts-ignore @type {typeof __VLS_components.vBtn | typeof __VLS_components.VBtn | typeof __VLS_components.vBtn | typeof __VLS_components.VBtn} */
vBtn;
// @ts-ignore
const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    to: ({ name: 'comptabilite-ecritures' }),
    variant: "text",
    prependIcon: "mdi-arrow-left",
    ...{ class: "mb-1" },
}));
const __VLS_2 = __VLS_1({
    to: ({ name: 'comptabilite-ecritures' }),
    variant: "text",
    prependIcon: "mdi-arrow-left",
    ...{ class: "mb-1" },
}, ...__VLS_functionalComponentArgsRest(__VLS_1));
/** @type {__VLS_StyleScopedClasses['mb-1']} */ ;
const { default: __VLS_5 } = __VLS_3.slots;
var __VLS_3;
__VLS_asFunctionalElement1(__VLS_intrinsics.h1, __VLS_intrinsics.h1)({
    ...{ class: "text-h5" },
});
/** @type {__VLS_StyleScopedClasses['text-h5']} */ ;
__VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
    ...{ class: "text-body-2 text-medium-emphasis mb-0" },
});
/** @type {__VLS_StyleScopedClasses['text-body-2']} */ ;
/** @type {__VLS_StyleScopedClasses['text-medium-emphasis']} */ ;
/** @type {__VLS_StyleScopedClasses['mb-0']} */ ;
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
let __VLS_11;
/** @ts-ignore @type {typeof __VLS_components.vCard | typeof __VLS_components.VCard | typeof __VLS_components.vCard | typeof __VLS_components.VCard} */
vCard;
// @ts-ignore
const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
    ...{ class: "pa-4 mb-6" },
    elevation: "2",
}));
const __VLS_13 = __VLS_12({
    ...{ class: "pa-4 mb-6" },
    elevation: "2",
}, ...__VLS_functionalComponentArgsRest(__VLS_12));
/** @type {__VLS_StyleScopedClasses['pa-4']} */ ;
/** @type {__VLS_StyleScopedClasses['mb-6']} */ ;
const { default: __VLS_16 } = __VLS_14.slots;
let __VLS_17;
/** @ts-ignore @type {typeof __VLS_components.vCardTitle | typeof __VLS_components.VCardTitle | typeof __VLS_components.vCardTitle | typeof __VLS_components.VCardTitle} */
vCardTitle;
// @ts-ignore
const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
    ...{ class: "text-subtitle-1 px-0 pt-0" },
}));
const __VLS_19 = __VLS_18({
    ...{ class: "text-subtitle-1 px-0 pt-0" },
}, ...__VLS_functionalComponentArgsRest(__VLS_18));
/** @type {__VLS_StyleScopedClasses['text-subtitle-1']} */ ;
/** @type {__VLS_StyleScopedClasses['px-0']} */ ;
/** @type {__VLS_StyleScopedClasses['pt-0']} */ ;
const { default: __VLS_22 } = __VLS_20.slots;
// @ts-ignore
[loadError, loadError,];
var __VLS_20;
__VLS_asFunctionalElement1(__VLS_intrinsics.input)({
    ...{ onChange: (__VLS_ctx.onFileChange) },
    type: "file",
    accept: "image/jpeg,image/png,image/webp",
    disabled: (__VLS_ctx.ocrLoading || !!__VLS_ctx.loadError),
});
if (__VLS_ctx.ocrLoading) {
    let __VLS_23;
    /** @ts-ignore @type {typeof __VLS_components.vProgressLinear | typeof __VLS_components.VProgressLinear} */
    vProgressLinear;
    // @ts-ignore
    const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
        indeterminate: true,
        color: "primary",
        ...{ class: "mt-4" },
    }));
    const __VLS_25 = __VLS_24({
        indeterminate: true,
        color: "primary",
        ...{ class: "mt-4" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_24));
    /** @type {__VLS_StyleScopedClasses['mt-4']} */ ;
}
if (__VLS_ctx.ocrError) {
    let __VLS_28;
    /** @ts-ignore @type {typeof __VLS_components.vAlert | typeof __VLS_components.VAlert} */
    vAlert;
    // @ts-ignore
    const __VLS_29 = __VLS_asFunctionalComponent1(__VLS_28, new __VLS_28({
        type: "error",
        density: "compact",
        ...{ class: "mt-4" },
        text: (__VLS_ctx.ocrError),
    }));
    const __VLS_30 = __VLS_29({
        type: "error",
        density: "compact",
        ...{ class: "mt-4" },
        text: (__VLS_ctx.ocrError),
    }, ...__VLS_functionalComponentArgsRest(__VLS_29));
    /** @type {__VLS_StyleScopedClasses['mt-4']} */ ;
}
if (__VLS_ctx.ocrHint) {
    let __VLS_33;
    /** @ts-ignore @type {typeof __VLS_components.vAlert | typeof __VLS_components.VAlert} */
    vAlert;
    // @ts-ignore
    const __VLS_34 = __VLS_asFunctionalComponent1(__VLS_33, new __VLS_33({
        type: "info",
        density: "compact",
        ...{ class: "mt-4" },
        text: (__VLS_ctx.ocrHint),
    }));
    const __VLS_35 = __VLS_34({
        type: "info",
        density: "compact",
        ...{ class: "mt-4" },
        text: (__VLS_ctx.ocrHint),
    }, ...__VLS_functionalComponentArgsRest(__VLS_34));
    /** @type {__VLS_StyleScopedClasses['mt-4']} */ ;
}
// @ts-ignore
[loadError, onFileChange, ocrLoading, ocrLoading, ocrError, ocrError, ocrHint, ocrHint,];
var __VLS_14;
if (__VLS_ctx.draftRows.length > 0) {
    let __VLS_38;
    /** @ts-ignore @type {typeof __VLS_components.vCard | typeof __VLS_components.VCard | typeof __VLS_components.vCard | typeof __VLS_components.VCard} */
    vCard;
    // @ts-ignore
    const __VLS_39 = __VLS_asFunctionalComponent1(__VLS_38, new __VLS_38({
        ...{ class: "pa-4 mb-6" },
        elevation: "2",
    }));
    const __VLS_40 = __VLS_39({
        ...{ class: "pa-4 mb-6" },
        elevation: "2",
    }, ...__VLS_functionalComponentArgsRest(__VLS_39));
    /** @type {__VLS_StyleScopedClasses['pa-4']} */ ;
    /** @type {__VLS_StyleScopedClasses['mb-6']} */ ;
    const { default: __VLS_43 } = __VLS_41.slots;
    let __VLS_44;
    /** @ts-ignore @type {typeof __VLS_components.vCardTitle | typeof __VLS_components.VCardTitle | typeof __VLS_components.vCardTitle | typeof __VLS_components.VCardTitle} */
    vCardTitle;
    // @ts-ignore
    const __VLS_45 = __VLS_asFunctionalComponent1(__VLS_44, new __VLS_44({
        ...{ class: "text-subtitle-1 px-0 pt-0" },
    }));
    const __VLS_46 = __VLS_45({
        ...{ class: "text-subtitle-1 px-0 pt-0" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_45));
    /** @type {__VLS_StyleScopedClasses['text-subtitle-1']} */ ;
    /** @type {__VLS_StyleScopedClasses['px-0']} */ ;
    /** @type {__VLS_StyleScopedClasses['pt-0']} */ ;
    const { default: __VLS_49 } = __VLS_47.slots;
    // @ts-ignore
    [draftRows,];
    var __VLS_47;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "d-flex flex-wrap align-center gap-2 mt-2 mb-4" },
    });
    /** @type {__VLS_StyleScopedClasses['d-flex']} */ ;
    /** @type {__VLS_StyleScopedClasses['flex-wrap']} */ ;
    /** @type {__VLS_StyleScopedClasses['align-center']} */ ;
    /** @type {__VLS_StyleScopedClasses['gap-2']} */ ;
    /** @type {__VLS_StyleScopedClasses['mt-2']} */ ;
    /** @type {__VLS_StyleScopedClasses['mb-4']} */ ;
    let __VLS_50;
    /** @ts-ignore @type {typeof __VLS_components.vBtn | typeof __VLS_components.VBtn | typeof __VLS_components.vBtn | typeof __VLS_components.VBtn} */
    vBtn;
    // @ts-ignore
    const __VLS_51 = __VLS_asFunctionalComponent1(__VLS_50, new __VLS_50({
        ...{ 'onClick': {} },
        variant: "text",
    }));
    const __VLS_52 = __VLS_51({
        ...{ 'onClick': {} },
        variant: "text",
    }, ...__VLS_functionalComponentArgsRest(__VLS_51));
    let __VLS_55;
    const __VLS_56 = ({ click: {} },
        { onClick: (...[$event]) => {
                if (!(__VLS_ctx.draftRows.length > 0))
                    return;
                __VLS_ctx.toggleAll(true);
                // @ts-ignore
                [toggleAll,];
            } });
    const { default: __VLS_57 } = __VLS_53.slots;
    // @ts-ignore
    [];
    var __VLS_53;
    var __VLS_54;
    let __VLS_58;
    /** @ts-ignore @type {typeof __VLS_components.vBtn | typeof __VLS_components.VBtn | typeof __VLS_components.vBtn | typeof __VLS_components.VBtn} */
    vBtn;
    // @ts-ignore
    const __VLS_59 = __VLS_asFunctionalComponent1(__VLS_58, new __VLS_58({
        ...{ 'onClick': {} },
        variant: "text",
    }));
    const __VLS_60 = __VLS_59({
        ...{ 'onClick': {} },
        variant: "text",
    }, ...__VLS_functionalComponentArgsRest(__VLS_59));
    let __VLS_63;
    const __VLS_64 = ({ click: {} },
        { onClick: (...[$event]) => {
                if (!(__VLS_ctx.draftRows.length > 0))
                    return;
                __VLS_ctx.toggleAll(false);
                // @ts-ignore
                [toggleAll,];
            } });
    const { default: __VLS_65 } = __VLS_61.slots;
    // @ts-ignore
    [];
    var __VLS_61;
    var __VLS_62;
    for (const [row, i] of __VLS_vFor((__VLS_ctx.draftRows))) {
        let __VLS_66;
        /** @ts-ignore @type {typeof __VLS_components.vSheet | typeof __VLS_components.VSheet | typeof __VLS_components.vSheet | typeof __VLS_components.VSheet} */
        vSheet;
        // @ts-ignore
        const __VLS_67 = __VLS_asFunctionalComponent1(__VLS_66, new __VLS_66({
            key: (i),
            border: true,
            rounded: "lg",
            ...{ class: "pa-3 mb-3" },
        }));
        const __VLS_68 = __VLS_67({
            key: (i),
            border: true,
            rounded: "lg",
            ...{ class: "pa-3 mb-3" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_67));
        /** @type {__VLS_StyleScopedClasses['pa-3']} */ ;
        /** @type {__VLS_StyleScopedClasses['mb-3']} */ ;
        const { default: __VLS_71 } = __VLS_69.slots;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "d-flex flex-wrap align-center gap-2 mb-2" },
        });
        /** @type {__VLS_StyleScopedClasses['d-flex']} */ ;
        /** @type {__VLS_StyleScopedClasses['flex-wrap']} */ ;
        /** @type {__VLS_StyleScopedClasses['align-center']} */ ;
        /** @type {__VLS_StyleScopedClasses['gap-2']} */ ;
        /** @type {__VLS_StyleScopedClasses['mb-2']} */ ;
        let __VLS_72;
        /** @ts-ignore @type {typeof __VLS_components.vCheckbox | typeof __VLS_components.VCheckbox} */
        vCheckbox;
        // @ts-ignore
        const __VLS_73 = __VLS_asFunctionalComponent1(__VLS_72, new __VLS_72({
            modelValue: (row.selected),
            hideDetails: true,
            density: "compact",
            label: "Importer",
        }));
        const __VLS_74 = __VLS_73({
            modelValue: (row.selected),
            hideDetails: true,
            density: "compact",
            label: "Importer",
        }, ...__VLS_functionalComponentArgsRest(__VLS_73));
        let __VLS_77;
        /** @ts-ignore @type {typeof __VLS_components.vChip | typeof __VLS_components.VChip | typeof __VLS_components.vChip | typeof __VLS_components.VChip} */
        vChip;
        // @ts-ignore
        const __VLS_78 = __VLS_asFunctionalComponent1(__VLS_77, new __VLS_77({
            size: "small",
            variant: "tonal",
        }));
        const __VLS_79 = __VLS_78({
            size: "small",
            variant: "tonal",
        }, ...__VLS_functionalComponentArgsRest(__VLS_78));
        const { default: __VLS_82 } = __VLS_80.slots;
        (__VLS_ctx.confidenceLabel(row.confidence));
        // @ts-ignore
        [draftRows, confidenceLabel,];
        var __VLS_80;
        let __VLS_83;
        /** @ts-ignore @type {typeof __VLS_components.vRow | typeof __VLS_components.VRow | typeof __VLS_components.vRow | typeof __VLS_components.VRow} */
        vRow;
        // @ts-ignore
        const __VLS_84 = __VLS_asFunctionalComponent1(__VLS_83, new __VLS_83({
            dense: true,
        }));
        const __VLS_85 = __VLS_84({
            dense: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_84));
        const { default: __VLS_88 } = __VLS_86.slots;
        let __VLS_89;
        /** @ts-ignore @type {typeof __VLS_components.vCol | typeof __VLS_components.VCol | typeof __VLS_components.vCol | typeof __VLS_components.VCol} */
        vCol;
        // @ts-ignore
        const __VLS_90 = __VLS_asFunctionalComponent1(__VLS_89, new __VLS_89({
            cols: "12",
            sm: "6",
            md: "2",
        }));
        const __VLS_91 = __VLS_90({
            cols: "12",
            sm: "6",
            md: "2",
        }, ...__VLS_functionalComponentArgsRest(__VLS_90));
        const { default: __VLS_94 } = __VLS_92.slots;
        let __VLS_95;
        /** @ts-ignore @type {typeof __VLS_components.vTextField | typeof __VLS_components.VTextField} */
        vTextField;
        // @ts-ignore
        const __VLS_96 = __VLS_asFunctionalComponent1(__VLS_95, new __VLS_95({
            modelValue: (row.transactionDate),
            label: "Date",
            type: "date",
            density: "compact",
            variant: "outlined",
            hideDetails: "auto",
        }));
        const __VLS_97 = __VLS_96({
            modelValue: (row.transactionDate),
            label: "Date",
            type: "date",
            density: "compact",
            variant: "outlined",
            hideDetails: "auto",
        }, ...__VLS_functionalComponentArgsRest(__VLS_96));
        // @ts-ignore
        [];
        var __VLS_92;
        let __VLS_100;
        /** @ts-ignore @type {typeof __VLS_components.vCol | typeof __VLS_components.VCol | typeof __VLS_components.vCol | typeof __VLS_components.VCol} */
        vCol;
        // @ts-ignore
        const __VLS_101 = __VLS_asFunctionalComponent1(__VLS_100, new __VLS_100({
            cols: "12",
            sm: "6",
            md: "2",
        }));
        const __VLS_102 = __VLS_101({
            cols: "12",
            sm: "6",
            md: "2",
        }, ...__VLS_functionalComponentArgsRest(__VLS_101));
        const { default: __VLS_105 } = __VLS_103.slots;
        let __VLS_106;
        /** @ts-ignore @type {typeof __VLS_components.vTextField | typeof __VLS_components.VTextField} */
        vTextField;
        // @ts-ignore
        const __VLS_107 = __VLS_asFunctionalComponent1(__VLS_106, new __VLS_106({
            modelValue: (row.amount),
            modelModifiers: { number: true, },
            label: "Montant",
            type: "number",
            step: "0.01",
            min: "0",
            density: "compact",
            variant: "outlined",
            hideDetails: "auto",
        }));
        const __VLS_108 = __VLS_107({
            modelValue: (row.amount),
            modelModifiers: { number: true, },
            label: "Montant",
            type: "number",
            step: "0.01",
            min: "0",
            density: "compact",
            variant: "outlined",
            hideDetails: "auto",
        }, ...__VLS_functionalComponentArgsRest(__VLS_107));
        // @ts-ignore
        [];
        var __VLS_103;
        let __VLS_111;
        /** @ts-ignore @type {typeof __VLS_components.vCol | typeof __VLS_components.VCol | typeof __VLS_components.vCol | typeof __VLS_components.VCol} */
        vCol;
        // @ts-ignore
        const __VLS_112 = __VLS_asFunctionalComponent1(__VLS_111, new __VLS_111({
            cols: "12",
            sm: "6",
            md: "2",
        }));
        const __VLS_113 = __VLS_112({
            cols: "12",
            sm: "6",
            md: "2",
        }, ...__VLS_functionalComponentArgsRest(__VLS_112));
        const { default: __VLS_116 } = __VLS_114.slots;
        let __VLS_117;
        /** @ts-ignore @type {typeof __VLS_components.vSelect | typeof __VLS_components.VSelect} */
        vSelect;
        // @ts-ignore
        const __VLS_118 = __VLS_asFunctionalComponent1(__VLS_117, new __VLS_117({
            modelValue: (row.direction),
            items: (__VLS_ctx.directionItems),
            itemTitle: "title",
            itemValue: "value",
            label: "Entrée / Sortie",
            density: "compact",
            variant: "outlined",
            hideDetails: "auto",
        }));
        const __VLS_119 = __VLS_118({
            modelValue: (row.direction),
            items: (__VLS_ctx.directionItems),
            itemTitle: "title",
            itemValue: "value",
            label: "Entrée / Sortie",
            density: "compact",
            variant: "outlined",
            hideDetails: "auto",
        }, ...__VLS_functionalComponentArgsRest(__VLS_118));
        // @ts-ignore
        [directionItems,];
        var __VLS_114;
        let __VLS_122;
        /** @ts-ignore @type {typeof __VLS_components.vCol | typeof __VLS_components.VCol | typeof __VLS_components.vCol | typeof __VLS_components.VCol} */
        vCol;
        // @ts-ignore
        const __VLS_123 = __VLS_asFunctionalComponent1(__VLS_122, new __VLS_122({
            cols: "12",
            sm: "6",
            md: "2",
        }));
        const __VLS_124 = __VLS_123({
            cols: "12",
            sm: "6",
            md: "2",
        }, ...__VLS_functionalComponentArgsRest(__VLS_123));
        const { default: __VLS_127 } = __VLS_125.slots;
        let __VLS_128;
        /** @ts-ignore @type {typeof __VLS_components.vSelect | typeof __VLS_components.VSelect} */
        vSelect;
        // @ts-ignore
        const __VLS_129 = __VLS_asFunctionalComponent1(__VLS_128, new __VLS_128({
            modelValue: (row.categoryNum),
            items: (__VLS_ctx.categoryItems),
            itemTitle: "title",
            itemValue: "value",
            label: "Catégorie *",
            density: "compact",
            variant: "outlined",
            hideDetails: "auto",
        }));
        const __VLS_130 = __VLS_129({
            modelValue: (row.categoryNum),
            items: (__VLS_ctx.categoryItems),
            itemTitle: "title",
            itemValue: "value",
            label: "Catégorie *",
            density: "compact",
            variant: "outlined",
            hideDetails: "auto",
        }, ...__VLS_functionalComponentArgsRest(__VLS_129));
        // @ts-ignore
        [categoryItems,];
        var __VLS_125;
        let __VLS_133;
        /** @ts-ignore @type {typeof __VLS_components.vCol | typeof __VLS_components.VCol | typeof __VLS_components.vCol | typeof __VLS_components.VCol} */
        vCol;
        // @ts-ignore
        const __VLS_134 = __VLS_asFunctionalComponent1(__VLS_133, new __VLS_133({
            cols: "12",
            sm: "6",
            md: "2",
        }));
        const __VLS_135 = __VLS_134({
            cols: "12",
            sm: "6",
            md: "2",
        }, ...__VLS_functionalComponentArgsRest(__VLS_134));
        const { default: __VLS_138 } = __VLS_136.slots;
        let __VLS_139;
        /** @ts-ignore @type {typeof __VLS_components.vTextField | typeof __VLS_components.VTextField} */
        vTextField;
        // @ts-ignore
        const __VLS_140 = __VLS_asFunctionalComponent1(__VLS_139, new __VLS_139({
            modelValue: (row.transactionRef),
            label: "Num transaction (Trs id)",
            density: "compact",
            variant: "outlined",
            hideDetails: "auto",
        }));
        const __VLS_141 = __VLS_140({
            modelValue: (row.transactionRef),
            label: "Num transaction (Trs id)",
            density: "compact",
            variant: "outlined",
            hideDetails: "auto",
        }, ...__VLS_functionalComponentArgsRest(__VLS_140));
        // @ts-ignore
        [];
        var __VLS_136;
        let __VLS_144;
        /** @ts-ignore @type {typeof __VLS_components.vCol | typeof __VLS_components.VCol | typeof __VLS_components.vCol | typeof __VLS_components.VCol} */
        vCol;
        // @ts-ignore
        const __VLS_145 = __VLS_asFunctionalComponent1(__VLS_144, new __VLS_144({
            cols: "12",
            sm: "6",
            md: "2",
        }));
        const __VLS_146 = __VLS_145({
            cols: "12",
            sm: "6",
            md: "2",
        }, ...__VLS_functionalComponentArgsRest(__VLS_145));
        const { default: __VLS_149 } = __VLS_147.slots;
        let __VLS_150;
        /** @ts-ignore @type {typeof __VLS_components.vTextField | typeof __VLS_components.VTextField} */
        vTextField;
        // @ts-ignore
        const __VLS_151 = __VLS_asFunctionalComponent1(__VLS_150, new __VLS_150({
            modelValue: (row.recipientNumber),
            label: "N° destinataire",
            density: "compact",
            variant: "outlined",
            hideDetails: "auto",
        }));
        const __VLS_152 = __VLS_151({
            modelValue: (row.recipientNumber),
            label: "N° destinataire",
            density: "compact",
            variant: "outlined",
            hideDetails: "auto",
        }, ...__VLS_functionalComponentArgsRest(__VLS_151));
        // @ts-ignore
        [];
        var __VLS_147;
        let __VLS_155;
        /** @ts-ignore @type {typeof __VLS_components.vCol | typeof __VLS_components.VCol | typeof __VLS_components.vCol | typeof __VLS_components.VCol} */
        vCol;
        // @ts-ignore
        const __VLS_156 = __VLS_asFunctionalComponent1(__VLS_155, new __VLS_155({
            cols: "12",
        }));
        const __VLS_157 = __VLS_156({
            cols: "12",
        }, ...__VLS_functionalComponentArgsRest(__VLS_156));
        const { default: __VLS_160 } = __VLS_158.slots;
        let __VLS_161;
        /** @ts-ignore @type {typeof __VLS_components.vTextarea | typeof __VLS_components.VTextarea} */
        vTextarea;
        // @ts-ignore
        const __VLS_162 = __VLS_asFunctionalComponent1(__VLS_161, new __VLS_161({
            modelValue: (row.description),
            label: "Description",
            rows: "2",
            density: "compact",
            variant: "outlined",
            hideDetails: "auto",
        }));
        const __VLS_163 = __VLS_162({
            modelValue: (row.description),
            label: "Description",
            rows: "2",
            density: "compact",
            variant: "outlined",
            hideDetails: "auto",
        }, ...__VLS_functionalComponentArgsRest(__VLS_162));
        // @ts-ignore
        [];
        var __VLS_158;
        // @ts-ignore
        [];
        var __VLS_86;
        // @ts-ignore
        [];
        var __VLS_69;
        // @ts-ignore
        [];
    }
    if (__VLS_ctx.saveResult) {
        let __VLS_166;
        /** @ts-ignore @type {typeof __VLS_components.vAlert | typeof __VLS_components.VAlert} */
        vAlert;
        // @ts-ignore
        const __VLS_167 = __VLS_asFunctionalComponent1(__VLS_166, new __VLS_166({
            type: "warning",
            density: "compact",
            ...{ class: "mb-4" },
            text: (__VLS_ctx.saveResult),
        }));
        const __VLS_168 = __VLS_167({
            type: "warning",
            density: "compact",
            ...{ class: "mb-4" },
            text: (__VLS_ctx.saveResult),
        }, ...__VLS_functionalComponentArgsRest(__VLS_167));
        /** @type {__VLS_StyleScopedClasses['mb-4']} */ ;
    }
    let __VLS_171;
    /** @ts-ignore @type {typeof __VLS_components.vBtn | typeof __VLS_components.VBtn | typeof __VLS_components.vBtn | typeof __VLS_components.VBtn} */
    vBtn;
    // @ts-ignore
    const __VLS_172 = __VLS_asFunctionalComponent1(__VLS_171, new __VLS_171({
        ...{ 'onClick': {} },
        color: "primary",
        size: "large",
        loading: (__VLS_ctx.saveLoading),
        disabled: (__VLS_ctx.selectedCount === 0),
    }));
    const __VLS_173 = __VLS_172({
        ...{ 'onClick': {} },
        color: "primary",
        size: "large",
        loading: (__VLS_ctx.saveLoading),
        disabled: (__VLS_ctx.selectedCount === 0),
    }, ...__VLS_functionalComponentArgsRest(__VLS_172));
    let __VLS_176;
    const __VLS_177 = ({ click: {} },
        { onClick: (__VLS_ctx.saveSelected) });
    const { default: __VLS_178 } = __VLS_174.slots;
    (__VLS_ctx.selectedCount);
    // @ts-ignore
    [saveResult, saveResult, saveLoading, selectedCount, selectedCount, saveSelected,];
    var __VLS_174;
    var __VLS_175;
    // @ts-ignore
    [];
    var __VLS_41;
}
if (__VLS_ctx.rawPreview) {
    let __VLS_179;
    /** @ts-ignore @type {typeof __VLS_components.vExpansionPanels | typeof __VLS_components.VExpansionPanels | typeof __VLS_components.vExpansionPanels | typeof __VLS_components.VExpansionPanels} */
    vExpansionPanels;
    // @ts-ignore
    const __VLS_180 = __VLS_asFunctionalComponent1(__VLS_179, new __VLS_179({
        ...{ class: "mb-6" },
    }));
    const __VLS_181 = __VLS_180({
        ...{ class: "mb-6" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_180));
    /** @type {__VLS_StyleScopedClasses['mb-6']} */ ;
    const { default: __VLS_184 } = __VLS_182.slots;
    let __VLS_185;
    /** @ts-ignore @type {typeof __VLS_components.vExpansionPanel | typeof __VLS_components.VExpansionPanel | typeof __VLS_components.vExpansionPanel | typeof __VLS_components.VExpansionPanel} */
    vExpansionPanel;
    // @ts-ignore
    const __VLS_186 = __VLS_asFunctionalComponent1(__VLS_185, new __VLS_185({
        title: "Texte brut OCR (aperçu)",
    }));
    const __VLS_187 = __VLS_186({
        title: "Texte brut OCR (aperçu)",
    }, ...__VLS_functionalComponentArgsRest(__VLS_186));
    const { default: __VLS_190 } = __VLS_188.slots;
    let __VLS_191;
    /** @ts-ignore @type {typeof __VLS_components.vExpansionPanelText | typeof __VLS_components.VExpansionPanelText | typeof __VLS_components.vExpansionPanelText | typeof __VLS_components.VExpansionPanelText} */
    vExpansionPanelText;
    // @ts-ignore
    const __VLS_192 = __VLS_asFunctionalComponent1(__VLS_191, new __VLS_191({}));
    const __VLS_193 = __VLS_192({}, ...__VLS_functionalComponentArgsRest(__VLS_192));
    const { default: __VLS_196 } = __VLS_194.slots;
    __VLS_asFunctionalElement1(__VLS_intrinsics.pre, __VLS_intrinsics.pre)({
        ...{ class: "text-caption text-wrap" },
        ...{ style: {} },
    });
    /** @type {__VLS_StyleScopedClasses['text-caption']} */ ;
    /** @type {__VLS_StyleScopedClasses['text-wrap']} */ ;
    (__VLS_ctx.rawPreview);
    // @ts-ignore
    [rawPreview, rawPreview,];
    var __VLS_194;
    // @ts-ignore
    [];
    var __VLS_188;
    // @ts-ignore
    [];
    var __VLS_182;
}
// @ts-ignore
[];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
