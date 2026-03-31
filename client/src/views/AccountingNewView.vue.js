import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { createAccountingTransaction, listAccountingCategories, } from '../api/accounting.js';
const router = useRouter();
const categories = ref([]);
const loadError = ref(null);
const loadingMeta = ref(true);
const transactionRef = ref('');
const transactionDate = ref(todayIso());
const description = ref('');
const amount = ref('');
const recipientNumber = ref('');
const direction = ref('');
const categoryNum = ref(null);
const weightKg = ref('');
const unitPrice = ref('');
const submitting = ref(false);
const submitError = ref(null);
const snackbar = ref(false);
const snackbarText = ref('');
const directionItems = [
    { title: 'Entrée', value: 'ENTREE' },
    { title: 'Sortie', value: 'SORTIE' },
];
const categoryItems = computed(() => categories.value.map((c) => ({ title: `${c.num} — ${c.name}`, value: c.num })));
function todayIso() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}
async function loadMeta() {
    loadingMeta.value = true;
    loadError.value = null;
    try {
        categories.value = await listAccountingCategories();
    }
    catch (e) {
        loadError.value = e instanceof Error ? e.message : 'Impossible de charger les catégories';
    }
    finally {
        loadingMeta.value = false;
    }
}
onMounted(loadMeta);
async function onSubmit() {
    submitError.value = null;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(transactionDate.value)) {
        submitError.value = 'Date invalide';
        return;
    }
    const a = Number(amount.value.replace(',', '.'));
    if (!(a > 0) || !Number.isFinite(a)) {
        submitError.value = 'Montant requis (nombre > 0)';
        return;
    }
    if (direction.value !== 'ENTREE' && direction.value !== 'SORTIE') {
        submitError.value = 'Choisissez Entrée ou Sortie';
        return;
    }
    if (categoryNum.value == null) {
        submitError.value = 'Choisissez une catégorie';
        return;
    }
    submitting.value = true;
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
        });
        snackbarText.value = 'Écriture enregistrée';
        snackbar.value = true;
        await router.push({ name: 'comptabilite-ecritures' });
    }
    catch (e) {
        submitError.value = e instanceof Error ? e.message : 'Enregistrement impossible';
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
const { default: __VLS_5 } = __VLS_3.slots;
let __VLS_6;
/** @ts-ignore @type {typeof __VLS_components.vCol | typeof __VLS_components.VCol | typeof __VLS_components.vCol | typeof __VLS_components.VCol} */
vCol;
// @ts-ignore
const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
    cols: "12",
    lg: "10",
    xl: "8",
}));
const __VLS_8 = __VLS_7({
    cols: "12",
    lg: "10",
    xl: "8",
}, ...__VLS_functionalComponentArgsRest(__VLS_7));
const { default: __VLS_11 } = __VLS_9.slots;
__VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
    ...{ class: "d-flex flex-wrap align-center gap-2 mb-4" },
});
/** @type {__VLS_StyleScopedClasses['d-flex']} */ ;
/** @type {__VLS_StyleScopedClasses['flex-wrap']} */ ;
/** @type {__VLS_StyleScopedClasses['align-center']} */ ;
/** @type {__VLS_StyleScopedClasses['gap-2']} */ ;
/** @type {__VLS_StyleScopedClasses['mb-4']} */ ;
let __VLS_12;
/** @ts-ignore @type {typeof __VLS_components.vBtn | typeof __VLS_components.VBtn | typeof __VLS_components.vBtn | typeof __VLS_components.VBtn} */
vBtn;
// @ts-ignore
const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
    to: ({ name: 'comptabilite-ecritures' }),
    variant: "text",
    prependIcon: "mdi-arrow-left",
}));
const __VLS_14 = __VLS_13({
    to: ({ name: 'comptabilite-ecritures' }),
    variant: "text",
    prependIcon: "mdi-arrow-left",
}, ...__VLS_functionalComponentArgsRest(__VLS_13));
const { default: __VLS_17 } = __VLS_15.slots;
var __VLS_15;
__VLS_asFunctionalElement1(__VLS_intrinsics.h1, __VLS_intrinsics.h1)({
    ...{ class: "text-h5" },
});
/** @type {__VLS_StyleScopedClasses['text-h5']} */ ;
if (__VLS_ctx.loadError) {
    let __VLS_18;
    /** @ts-ignore @type {typeof __VLS_components.vAlert | typeof __VLS_components.VAlert} */
    vAlert;
    // @ts-ignore
    const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
        type: "error",
        ...{ class: "mb-4" },
        text: (__VLS_ctx.loadError),
    }));
    const __VLS_20 = __VLS_19({
        type: "error",
        ...{ class: "mb-4" },
        text: (__VLS_ctx.loadError),
    }, ...__VLS_functionalComponentArgsRest(__VLS_19));
    /** @type {__VLS_StyleScopedClasses['mb-4']} */ ;
}
else if (__VLS_ctx.loadingMeta) {
    let __VLS_23;
    /** @ts-ignore @type {typeof __VLS_components.vSkeletonLoader | typeof __VLS_components.VSkeletonLoader} */
    vSkeletonLoader;
    // @ts-ignore
    const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
        type: "article",
        ...{ class: "mb-4" },
    }));
    const __VLS_25 = __VLS_24({
        type: "article",
        ...{ class: "mb-4" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_24));
    /** @type {__VLS_StyleScopedClasses['mb-4']} */ ;
}
else {
    let __VLS_28;
    /** @ts-ignore @type {typeof __VLS_components.vCard | typeof __VLS_components.VCard | typeof __VLS_components.vCard | typeof __VLS_components.VCard} */
    vCard;
    // @ts-ignore
    const __VLS_29 = __VLS_asFunctionalComponent1(__VLS_28, new __VLS_28({
        elevation: "2",
        ...{ class: "pa-4" },
    }));
    const __VLS_30 = __VLS_29({
        elevation: "2",
        ...{ class: "pa-4" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_29));
    /** @type {__VLS_StyleScopedClasses['pa-4']} */ ;
    const { default: __VLS_33 } = __VLS_31.slots;
    let __VLS_34;
    /** @ts-ignore @type {typeof __VLS_components.vCardSubtitle | typeof __VLS_components.VCardSubtitle | typeof __VLS_components.vCardSubtitle | typeof __VLS_components.VCardSubtitle} */
    vCardSubtitle;
    // @ts-ignore
    const __VLS_35 = __VLS_asFunctionalComponent1(__VLS_34, new __VLS_34({
        ...{ class: "text-wrap px-0 pt-0 pb-4" },
    }));
    const __VLS_36 = __VLS_35({
        ...{ class: "text-wrap px-0 pt-0 pb-4" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_35));
    /** @type {__VLS_StyleScopedClasses['text-wrap']} */ ;
    /** @type {__VLS_StyleScopedClasses['px-0']} */ ;
    /** @type {__VLS_StyleScopedClasses['pt-0']} */ ;
    /** @type {__VLS_StyleScopedClasses['pb-4']} */ ;
    const { default: __VLS_39 } = __VLS_37.slots;
    // @ts-ignore
    [loadError, loadError, loadingMeta,];
    var __VLS_37;
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (__VLS_ctx.onSubmit) },
    });
    let __VLS_40;
    /** @ts-ignore @type {typeof __VLS_components.vRow | typeof __VLS_components.VRow | typeof __VLS_components.vRow | typeof __VLS_components.VRow} */
    vRow;
    // @ts-ignore
    const __VLS_41 = __VLS_asFunctionalComponent1(__VLS_40, new __VLS_40({}));
    const __VLS_42 = __VLS_41({}, ...__VLS_functionalComponentArgsRest(__VLS_41));
    const { default: __VLS_45 } = __VLS_43.slots;
    let __VLS_46;
    /** @ts-ignore @type {typeof __VLS_components.vCol | typeof __VLS_components.VCol | typeof __VLS_components.vCol | typeof __VLS_components.VCol} */
    vCol;
    // @ts-ignore
    const __VLS_47 = __VLS_asFunctionalComponent1(__VLS_46, new __VLS_46({
        cols: "12",
        md: "6",
    }));
    const __VLS_48 = __VLS_47({
        cols: "12",
        md: "6",
    }, ...__VLS_functionalComponentArgsRest(__VLS_47));
    const { default: __VLS_51 } = __VLS_49.slots;
    let __VLS_52;
    /** @ts-ignore @type {typeof __VLS_components.vTextField | typeof __VLS_components.VTextField} */
    vTextField;
    // @ts-ignore
    const __VLS_53 = __VLS_asFunctionalComponent1(__VLS_52, new __VLS_52({
        modelValue: (__VLS_ctx.transactionRef),
        label: "Num transaction",
        placeholder: "Auto si vide",
        variant: "outlined",
        density: "comfortable",
        hideDetails: "auto",
    }));
    const __VLS_54 = __VLS_53({
        modelValue: (__VLS_ctx.transactionRef),
        label: "Num transaction",
        placeholder: "Auto si vide",
        variant: "outlined",
        density: "comfortable",
        hideDetails: "auto",
    }, ...__VLS_functionalComponentArgsRest(__VLS_53));
    // @ts-ignore
    [onSubmit, transactionRef,];
    var __VLS_49;
    let __VLS_57;
    /** @ts-ignore @type {typeof __VLS_components.vCol | typeof __VLS_components.VCol | typeof __VLS_components.vCol | typeof __VLS_components.VCol} */
    vCol;
    // @ts-ignore
    const __VLS_58 = __VLS_asFunctionalComponent1(__VLS_57, new __VLS_57({
        cols: "12",
        md: "6",
    }));
    const __VLS_59 = __VLS_58({
        cols: "12",
        md: "6",
    }, ...__VLS_functionalComponentArgsRest(__VLS_58));
    const { default: __VLS_62 } = __VLS_60.slots;
    let __VLS_63;
    /** @ts-ignore @type {typeof __VLS_components.vTextField | typeof __VLS_components.VTextField} */
    vTextField;
    // @ts-ignore
    const __VLS_64 = __VLS_asFunctionalComponent1(__VLS_63, new __VLS_63({
        modelValue: (__VLS_ctx.transactionDate),
        label: "Date *",
        type: "date",
        variant: "outlined",
        density: "comfortable",
        hideDetails: "auto",
        required: true,
    }));
    const __VLS_65 = __VLS_64({
        modelValue: (__VLS_ctx.transactionDate),
        label: "Date *",
        type: "date",
        variant: "outlined",
        density: "comfortable",
        hideDetails: "auto",
        required: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_64));
    // @ts-ignore
    [transactionDate,];
    var __VLS_60;
    let __VLS_68;
    /** @ts-ignore @type {typeof __VLS_components.vCol | typeof __VLS_components.VCol | typeof __VLS_components.vCol | typeof __VLS_components.VCol} */
    vCol;
    // @ts-ignore
    const __VLS_69 = __VLS_asFunctionalComponent1(__VLS_68, new __VLS_68({
        cols: "12",
    }));
    const __VLS_70 = __VLS_69({
        cols: "12",
    }, ...__VLS_functionalComponentArgsRest(__VLS_69));
    const { default: __VLS_73 } = __VLS_71.slots;
    let __VLS_74;
    /** @ts-ignore @type {typeof __VLS_components.vTextarea | typeof __VLS_components.VTextarea} */
    vTextarea;
    // @ts-ignore
    const __VLS_75 = __VLS_asFunctionalComponent1(__VLS_74, new __VLS_74({
        modelValue: (__VLS_ctx.description),
        label: "Description",
        variant: "outlined",
        density: "comfortable",
        rows: "2",
        hideDetails: "auto",
    }));
    const __VLS_76 = __VLS_75({
        modelValue: (__VLS_ctx.description),
        label: "Description",
        variant: "outlined",
        density: "comfortable",
        rows: "2",
        hideDetails: "auto",
    }, ...__VLS_functionalComponentArgsRest(__VLS_75));
    // @ts-ignore
    [description,];
    var __VLS_71;
    let __VLS_79;
    /** @ts-ignore @type {typeof __VLS_components.vCol | typeof __VLS_components.VCol | typeof __VLS_components.vCol | typeof __VLS_components.VCol} */
    vCol;
    // @ts-ignore
    const __VLS_80 = __VLS_asFunctionalComponent1(__VLS_79, new __VLS_79({
        cols: "12",
        md: "4",
    }));
    const __VLS_81 = __VLS_80({
        cols: "12",
        md: "4",
    }, ...__VLS_functionalComponentArgsRest(__VLS_80));
    const { default: __VLS_84 } = __VLS_82.slots;
    let __VLS_85;
    /** @ts-ignore @type {typeof __VLS_components.vTextField | typeof __VLS_components.VTextField} */
    vTextField;
    // @ts-ignore
    const __VLS_86 = __VLS_asFunctionalComponent1(__VLS_85, new __VLS_85({
        modelValue: (__VLS_ctx.amount),
        label: "Montant *",
        type: "text",
        inputmode: "decimal",
        variant: "outlined",
        density: "comfortable",
        hideDetails: "auto",
        required: true,
    }));
    const __VLS_87 = __VLS_86({
        modelValue: (__VLS_ctx.amount),
        label: "Montant *",
        type: "text",
        inputmode: "decimal",
        variant: "outlined",
        density: "comfortable",
        hideDetails: "auto",
        required: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_86));
    // @ts-ignore
    [amount,];
    var __VLS_82;
    let __VLS_90;
    /** @ts-ignore @type {typeof __VLS_components.vCol | typeof __VLS_components.VCol | typeof __VLS_components.vCol | typeof __VLS_components.VCol} */
    vCol;
    // @ts-ignore
    const __VLS_91 = __VLS_asFunctionalComponent1(__VLS_90, new __VLS_90({
        cols: "12",
        md: "4",
    }));
    const __VLS_92 = __VLS_91({
        cols: "12",
        md: "4",
    }, ...__VLS_functionalComponentArgsRest(__VLS_91));
    const { default: __VLS_95 } = __VLS_93.slots;
    let __VLS_96;
    /** @ts-ignore @type {typeof __VLS_components.vTextField | typeof __VLS_components.VTextField} */
    vTextField;
    // @ts-ignore
    const __VLS_97 = __VLS_asFunctionalComponent1(__VLS_96, new __VLS_96({
        modelValue: (__VLS_ctx.recipientNumber),
        label: "Num destinataire",
        variant: "outlined",
        density: "comfortable",
        hideDetails: "auto",
    }));
    const __VLS_98 = __VLS_97({
        modelValue: (__VLS_ctx.recipientNumber),
        label: "Num destinataire",
        variant: "outlined",
        density: "comfortable",
        hideDetails: "auto",
    }, ...__VLS_functionalComponentArgsRest(__VLS_97));
    // @ts-ignore
    [recipientNumber,];
    var __VLS_93;
    let __VLS_101;
    /** @ts-ignore @type {typeof __VLS_components.vCol | typeof __VLS_components.VCol | typeof __VLS_components.vCol | typeof __VLS_components.VCol} */
    vCol;
    // @ts-ignore
    const __VLS_102 = __VLS_asFunctionalComponent1(__VLS_101, new __VLS_101({
        cols: "12",
        md: "4",
    }));
    const __VLS_103 = __VLS_102({
        cols: "12",
        md: "4",
    }, ...__VLS_functionalComponentArgsRest(__VLS_102));
    const { default: __VLS_106 } = __VLS_104.slots;
    let __VLS_107;
    /** @ts-ignore @type {typeof __VLS_components.vSelect | typeof __VLS_components.VSelect} */
    vSelect;
    // @ts-ignore
    const __VLS_108 = __VLS_asFunctionalComponent1(__VLS_107, new __VLS_107({
        modelValue: (__VLS_ctx.direction),
        items: (__VLS_ctx.directionItems),
        itemTitle: "title",
        itemValue: "value",
        label: "Entrée / Sortie *",
        variant: "outlined",
        density: "comfortable",
        hideDetails: "auto",
        clearable: true,
    }));
    const __VLS_109 = __VLS_108({
        modelValue: (__VLS_ctx.direction),
        items: (__VLS_ctx.directionItems),
        itemTitle: "title",
        itemValue: "value",
        label: "Entrée / Sortie *",
        variant: "outlined",
        density: "comfortable",
        hideDetails: "auto",
        clearable: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_108));
    // @ts-ignore
    [direction, directionItems,];
    var __VLS_104;
    let __VLS_112;
    /** @ts-ignore @type {typeof __VLS_components.vCol | typeof __VLS_components.VCol | typeof __VLS_components.vCol | typeof __VLS_components.VCol} */
    vCol;
    // @ts-ignore
    const __VLS_113 = __VLS_asFunctionalComponent1(__VLS_112, new __VLS_112({
        cols: "12",
        md: "6",
    }));
    const __VLS_114 = __VLS_113({
        cols: "12",
        md: "6",
    }, ...__VLS_functionalComponentArgsRest(__VLS_113));
    const { default: __VLS_117 } = __VLS_115.slots;
    let __VLS_118;
    /** @ts-ignore @type {typeof __VLS_components.vSelect | typeof __VLS_components.VSelect} */
    vSelect;
    // @ts-ignore
    const __VLS_119 = __VLS_asFunctionalComponent1(__VLS_118, new __VLS_118({
        modelValue: (__VLS_ctx.categoryNum),
        items: (__VLS_ctx.categoryItems),
        itemTitle: "title",
        itemValue: "value",
        label: "Catégorie (Num + nom) *",
        variant: "outlined",
        density: "comfortable",
        hideDetails: "auto",
    }));
    const __VLS_120 = __VLS_119({
        modelValue: (__VLS_ctx.categoryNum),
        items: (__VLS_ctx.categoryItems),
        itemTitle: "title",
        itemValue: "value",
        label: "Catégorie (Num + nom) *",
        variant: "outlined",
        density: "comfortable",
        hideDetails: "auto",
    }, ...__VLS_functionalComponentArgsRest(__VLS_119));
    // @ts-ignore
    [categoryNum, categoryItems,];
    var __VLS_115;
    let __VLS_123;
    /** @ts-ignore @type {typeof __VLS_components.vCol | typeof __VLS_components.VCol | typeof __VLS_components.vCol | typeof __VLS_components.VCol} */
    vCol;
    // @ts-ignore
    const __VLS_124 = __VLS_asFunctionalComponent1(__VLS_123, new __VLS_123({
        cols: "12",
        md: "3",
    }));
    const __VLS_125 = __VLS_124({
        cols: "12",
        md: "3",
    }, ...__VLS_functionalComponentArgsRest(__VLS_124));
    const { default: __VLS_128 } = __VLS_126.slots;
    let __VLS_129;
    /** @ts-ignore @type {typeof __VLS_components.vTextField | typeof __VLS_components.VTextField} */
    vTextField;
    // @ts-ignore
    const __VLS_130 = __VLS_asFunctionalComponent1(__VLS_129, new __VLS_129({
        modelValue: (__VLS_ctx.weightKg),
        label: "Poids",
        type: "text",
        inputmode: "decimal",
        variant: "outlined",
        density: "comfortable",
        hideDetails: "auto",
    }));
    const __VLS_131 = __VLS_130({
        modelValue: (__VLS_ctx.weightKg),
        label: "Poids",
        type: "text",
        inputmode: "decimal",
        variant: "outlined",
        density: "comfortable",
        hideDetails: "auto",
    }, ...__VLS_functionalComponentArgsRest(__VLS_130));
    // @ts-ignore
    [weightKg,];
    var __VLS_126;
    let __VLS_134;
    /** @ts-ignore @type {typeof __VLS_components.vCol | typeof __VLS_components.VCol | typeof __VLS_components.vCol | typeof __VLS_components.VCol} */
    vCol;
    // @ts-ignore
    const __VLS_135 = __VLS_asFunctionalComponent1(__VLS_134, new __VLS_134({
        cols: "12",
        md: "3",
    }));
    const __VLS_136 = __VLS_135({
        cols: "12",
        md: "3",
    }, ...__VLS_functionalComponentArgsRest(__VLS_135));
    const { default: __VLS_139 } = __VLS_137.slots;
    let __VLS_140;
    /** @ts-ignore @type {typeof __VLS_components.vTextField | typeof __VLS_components.VTextField} */
    vTextField;
    // @ts-ignore
    const __VLS_141 = __VLS_asFunctionalComponent1(__VLS_140, new __VLS_140({
        modelValue: (__VLS_ctx.unitPrice),
        label: "PU",
        type: "text",
        inputmode: "decimal",
        variant: "outlined",
        density: "comfortable",
        hideDetails: "auto",
    }));
    const __VLS_142 = __VLS_141({
        modelValue: (__VLS_ctx.unitPrice),
        label: "PU",
        type: "text",
        inputmode: "decimal",
        variant: "outlined",
        density: "comfortable",
        hideDetails: "auto",
    }, ...__VLS_functionalComponentArgsRest(__VLS_141));
    // @ts-ignore
    [unitPrice,];
    var __VLS_137;
    // @ts-ignore
    [];
    var __VLS_43;
    if (__VLS_ctx.submitError) {
        let __VLS_145;
        /** @ts-ignore @type {typeof __VLS_components.vAlert | typeof __VLS_components.VAlert} */
        vAlert;
        // @ts-ignore
        const __VLS_146 = __VLS_asFunctionalComponent1(__VLS_145, new __VLS_145({
            type: "error",
            density: "compact",
            ...{ class: "mt-2" },
            text: (__VLS_ctx.submitError),
        }));
        const __VLS_147 = __VLS_146({
            type: "error",
            density: "compact",
            ...{ class: "mt-2" },
            text: (__VLS_ctx.submitError),
        }, ...__VLS_functionalComponentArgsRest(__VLS_146));
        /** @type {__VLS_StyleScopedClasses['mt-2']} */ ;
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "d-flex flex-wrap gap-3 mt-6" },
    });
    /** @type {__VLS_StyleScopedClasses['d-flex']} */ ;
    /** @type {__VLS_StyleScopedClasses['flex-wrap']} */ ;
    /** @type {__VLS_StyleScopedClasses['gap-3']} */ ;
    /** @type {__VLS_StyleScopedClasses['mt-6']} */ ;
    let __VLS_150;
    /** @ts-ignore @type {typeof __VLS_components.vBtn | typeof __VLS_components.VBtn | typeof __VLS_components.vBtn | typeof __VLS_components.VBtn} */
    vBtn;
    // @ts-ignore
    const __VLS_151 = __VLS_asFunctionalComponent1(__VLS_150, new __VLS_150({
        type: "submit",
        color: "primary",
        size: "large",
        loading: (__VLS_ctx.submitting),
    }));
    const __VLS_152 = __VLS_151({
        type: "submit",
        color: "primary",
        size: "large",
        loading: (__VLS_ctx.submitting),
    }, ...__VLS_functionalComponentArgsRest(__VLS_151));
    const { default: __VLS_155 } = __VLS_153.slots;
    // @ts-ignore
    [submitError, submitError, submitting,];
    var __VLS_153;
    let __VLS_156;
    /** @ts-ignore @type {typeof __VLS_components.vBtn | typeof __VLS_components.VBtn | typeof __VLS_components.vBtn | typeof __VLS_components.VBtn} */
    vBtn;
    // @ts-ignore
    const __VLS_157 = __VLS_asFunctionalComponent1(__VLS_156, new __VLS_156({
        type: "button",
        variant: "text",
        to: ({ name: 'comptabilite-ecritures' }),
    }));
    const __VLS_158 = __VLS_157({
        type: "button",
        variant: "text",
        to: ({ name: 'comptabilite-ecritures' }),
    }, ...__VLS_functionalComponentArgsRest(__VLS_157));
    const { default: __VLS_161 } = __VLS_159.slots;
    // @ts-ignore
    [];
    var __VLS_159;
    // @ts-ignore
    [];
    var __VLS_31;
}
// @ts-ignore
[];
var __VLS_9;
// @ts-ignore
[];
var __VLS_3;
let __VLS_162;
/** @ts-ignore @type {typeof __VLS_components.vSnackbar | typeof __VLS_components.VSnackbar | typeof __VLS_components.vSnackbar | typeof __VLS_components.VSnackbar} */
vSnackbar;
// @ts-ignore
const __VLS_163 = __VLS_asFunctionalComponent1(__VLS_162, new __VLS_162({
    modelValue: (__VLS_ctx.snackbar),
    timeout: (3000),
}));
const __VLS_164 = __VLS_163({
    modelValue: (__VLS_ctx.snackbar),
    timeout: (3000),
}, ...__VLS_functionalComponentArgsRest(__VLS_163));
const { default: __VLS_167 } = __VLS_165.slots;
(__VLS_ctx.snackbarText);
// @ts-ignore
[snackbar, snackbarText,];
var __VLS_165;
// @ts-ignore
[];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
