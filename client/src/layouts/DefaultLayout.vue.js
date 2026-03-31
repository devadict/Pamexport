import { ref } from 'vue';
import { RouterView } from 'vue-router';
const drawer = ref(true);
const logistiqueOpen = ref(true);
const comptabiliteOpen = ref(true);
const __VLS_ctx = {
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
let __VLS_0;
/** @ts-ignore @type {typeof __VLS_components.vApp | typeof __VLS_components.VApp | typeof __VLS_components.vApp | typeof __VLS_components.VApp} */
vApp;
// @ts-ignore
const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({}));
const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
var __VLS_5 = {};
const { default: __VLS_6 } = __VLS_3.slots;
let __VLS_7;
/** @ts-ignore @type {typeof __VLS_components.vNavigationDrawer | typeof __VLS_components.VNavigationDrawer | typeof __VLS_components.vNavigationDrawer | typeof __VLS_components.VNavigationDrawer} */
vNavigationDrawer;
// @ts-ignore
const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
    modelValue: (__VLS_ctx.drawer),
    border: "0",
    width: "280",
}));
const __VLS_9 = __VLS_8({
    modelValue: (__VLS_ctx.drawer),
    border: "0",
    width: "280",
}, ...__VLS_functionalComponentArgsRest(__VLS_8));
const { default: __VLS_12 } = __VLS_10.slots;
let __VLS_13;
/** @ts-ignore @type {typeof __VLS_components.vListItem | typeof __VLS_components.VListItem} */
vListItem;
// @ts-ignore
const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
    ...{ class: "py-4" },
    title: "PamExport",
    subtitle: "Application",
}));
const __VLS_15 = __VLS_14({
    ...{ class: "py-4" },
    title: "PamExport",
    subtitle: "Application",
}, ...__VLS_functionalComponentArgsRest(__VLS_14));
/** @type {__VLS_StyleScopedClasses['py-4']} */ ;
let __VLS_18;
/** @ts-ignore @type {typeof __VLS_components.vDivider | typeof __VLS_components.VDivider} */
vDivider;
// @ts-ignore
const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({}));
const __VLS_20 = __VLS_19({}, ...__VLS_functionalComponentArgsRest(__VLS_19));
let __VLS_23;
/** @ts-ignore @type {typeof __VLS_components.vList | typeof __VLS_components.VList | typeof __VLS_components.vList | typeof __VLS_components.VList} */
vList;
// @ts-ignore
const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
    density: "compact",
    nav: true,
}));
const __VLS_25 = __VLS_24({
    density: "compact",
    nav: true,
}, ...__VLS_functionalComponentArgsRest(__VLS_24));
const { default: __VLS_28 } = __VLS_26.slots;
let __VLS_29;
/** @ts-ignore @type {typeof __VLS_components.vListItem | typeof __VLS_components.VListItem} */
vListItem;
// @ts-ignore
const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
    to: "/",
    title: "Accueil",
    prependIcon: "mdi-home",
    link: true,
}));
const __VLS_31 = __VLS_30({
    to: "/",
    title: "Accueil",
    prependIcon: "mdi-home",
    link: true,
}, ...__VLS_functionalComponentArgsRest(__VLS_30));
let __VLS_34;
/** @ts-ignore @type {typeof __VLS_components.vListGroup | typeof __VLS_components.VListGroup | typeof __VLS_components.vListGroup | typeof __VLS_components.VListGroup} */
vListGroup;
// @ts-ignore
const __VLS_35 = __VLS_asFunctionalComponent1(__VLS_34, new __VLS_34({
    modelValue: (__VLS_ctx.logistiqueOpen),
    fluid: true,
}));
const __VLS_36 = __VLS_35({
    modelValue: (__VLS_ctx.logistiqueOpen),
    fluid: true,
}, ...__VLS_functionalComponentArgsRest(__VLS_35));
const { default: __VLS_39 } = __VLS_37.slots;
{
    const { activator: __VLS_40 } = __VLS_37.slots;
    const [{ props }] = __VLS_vSlot(__VLS_40);
    let __VLS_41;
    /** @ts-ignore @type {typeof __VLS_components.vListItem | typeof __VLS_components.VListItem} */
    vListItem;
    // @ts-ignore
    const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
        ...(props),
        title: "Logistique",
        subtitle: "Chambres froides · stock · factures",
        prependIcon: "mdi-warehouse",
    }));
    const __VLS_43 = __VLS_42({
        ...(props),
        title: "Logistique",
        subtitle: "Chambres froides · stock · factures",
        prependIcon: "mdi-warehouse",
    }, ...__VLS_functionalComponentArgsRest(__VLS_42));
    // @ts-ignore
    [drawer, logistiqueOpen,];
}
let __VLS_46;
/** @ts-ignore @type {typeof __VLS_components.vListItem | typeof __VLS_components.VListItem} */
vListItem;
// @ts-ignore
const __VLS_47 = __VLS_asFunctionalComponent1(__VLS_46, new __VLS_46({
    to: "/logistique/stock",
    title: "Stock actuel",
    prependIcon: "mdi-view-list-outline",
    link: true,
    ...{ class: "ps-4" },
}));
const __VLS_48 = __VLS_47({
    to: "/logistique/stock",
    title: "Stock actuel",
    prependIcon: "mdi-view-list-outline",
    link: true,
    ...{ class: "ps-4" },
}, ...__VLS_functionalComponentArgsRest(__VLS_47));
/** @type {__VLS_StyleScopedClasses['ps-4']} */ ;
let __VLS_51;
/** @ts-ignore @type {typeof __VLS_components.vListItem | typeof __VLS_components.VListItem} */
vListItem;
// @ts-ignore
const __VLS_52 = __VLS_asFunctionalComponent1(__VLS_51, new __VLS_51({
    to: "/logistique/stock/nouveau",
    title: "Nouvelle entrée",
    prependIcon: "mdi-package-variant-closed-plus",
    link: true,
    ...{ class: "ps-4" },
}));
const __VLS_53 = __VLS_52({
    to: "/logistique/stock/nouveau",
    title: "Nouvelle entrée",
    prependIcon: "mdi-package-variant-closed-plus",
    link: true,
    ...{ class: "ps-4" },
}, ...__VLS_functionalComponentArgsRest(__VLS_52));
/** @type {__VLS_StyleScopedClasses['ps-4']} */ ;
let __VLS_56;
/** @ts-ignore @type {typeof __VLS_components.vListItem | typeof __VLS_components.VListItem} */
vListItem;
// @ts-ignore
const __VLS_57 = __VLS_asFunctionalComponent1(__VLS_56, new __VLS_56({
    to: "/logistique/factures/nouvelle",
    title: "Nouvelle facture",
    prependIcon: "mdi-file-document-outline",
    link: true,
    ...{ class: "ps-4" },
}));
const __VLS_58 = __VLS_57({
    to: "/logistique/factures/nouvelle",
    title: "Nouvelle facture",
    prependIcon: "mdi-file-document-outline",
    link: true,
    ...{ class: "ps-4" },
}, ...__VLS_functionalComponentArgsRest(__VLS_57));
/** @type {__VLS_StyleScopedClasses['ps-4']} */ ;
// @ts-ignore
[];
var __VLS_37;
let __VLS_61;
/** @ts-ignore @type {typeof __VLS_components.vListGroup | typeof __VLS_components.VListGroup | typeof __VLS_components.vListGroup | typeof __VLS_components.VListGroup} */
vListGroup;
// @ts-ignore
const __VLS_62 = __VLS_asFunctionalComponent1(__VLS_61, new __VLS_61({
    modelValue: (__VLS_ctx.comptabiliteOpen),
    fluid: true,
}));
const __VLS_63 = __VLS_62({
    modelValue: (__VLS_ctx.comptabiliteOpen),
    fluid: true,
}, ...__VLS_functionalComponentArgsRest(__VLS_62));
const { default: __VLS_66 } = __VLS_64.slots;
{
    const { activator: __VLS_67 } = __VLS_64.slots;
    const [{ props }] = __VLS_vSlot(__VLS_67);
    let __VLS_68;
    /** @ts-ignore @type {typeof __VLS_components.vListItem | typeof __VLS_components.VListItem} */
    vListItem;
    // @ts-ignore
    const __VLS_69 = __VLS_asFunctionalComponent1(__VLS_68, new __VLS_68({
        ...(props),
        title: "Comptabilité",
        subtitle: "Écritures · catégories",
        prependIcon: "mdi-calculator-variant",
    }));
    const __VLS_70 = __VLS_69({
        ...(props),
        title: "Comptabilité",
        subtitle: "Écritures · catégories",
        prependIcon: "mdi-calculator-variant",
    }, ...__VLS_functionalComponentArgsRest(__VLS_69));
    // @ts-ignore
    [comptabiliteOpen,];
}
let __VLS_73;
/** @ts-ignore @type {typeof __VLS_components.vListItem | typeof __VLS_components.VListItem} */
vListItem;
// @ts-ignore
const __VLS_74 = __VLS_asFunctionalComponent1(__VLS_73, new __VLS_73({
    to: "/comptabilite/ecritures",
    title: "Écritures",
    prependIcon: "mdi-format-list-bulleted",
    link: true,
    ...{ class: "ps-4" },
}));
const __VLS_75 = __VLS_74({
    to: "/comptabilite/ecritures",
    title: "Écritures",
    prependIcon: "mdi-format-list-bulleted",
    link: true,
    ...{ class: "ps-4" },
}, ...__VLS_functionalComponentArgsRest(__VLS_74));
/** @type {__VLS_StyleScopedClasses['ps-4']} */ ;
let __VLS_78;
/** @ts-ignore @type {typeof __VLS_components.vListItem | typeof __VLS_components.VListItem} */
vListItem;
// @ts-ignore
const __VLS_79 = __VLS_asFunctionalComponent1(__VLS_78, new __VLS_78({
    to: "/comptabilite/ecritures/nouvelle",
    title: "Nouvelle écriture",
    prependIcon: "mdi-playlist-plus",
    link: true,
    ...{ class: "ps-4" },
}));
const __VLS_80 = __VLS_79({
    to: "/comptabilite/ecritures/nouvelle",
    title: "Nouvelle écriture",
    prependIcon: "mdi-playlist-plus",
    link: true,
    ...{ class: "ps-4" },
}, ...__VLS_functionalComponentArgsRest(__VLS_79));
/** @type {__VLS_StyleScopedClasses['ps-4']} */ ;
let __VLS_83;
/** @ts-ignore @type {typeof __VLS_components.vListItem | typeof __VLS_components.VListItem} */
vListItem;
// @ts-ignore
const __VLS_84 = __VLS_asFunctionalComponent1(__VLS_83, new __VLS_83({
    to: "/comptabilite/import-releve",
    title: "Import relevé (OCR)",
    prependIcon: "mdi-camera-document",
    link: true,
    ...{ class: "ps-4" },
}));
const __VLS_85 = __VLS_84({
    to: "/comptabilite/import-releve",
    title: "Import relevé (OCR)",
    prependIcon: "mdi-camera-document",
    link: true,
    ...{ class: "ps-4" },
}, ...__VLS_functionalComponentArgsRest(__VLS_84));
/** @type {__VLS_StyleScopedClasses['ps-4']} */ ;
// @ts-ignore
[];
var __VLS_64;
// @ts-ignore
[];
var __VLS_26;
// @ts-ignore
[];
var __VLS_10;
let __VLS_88;
/** @ts-ignore @type {typeof __VLS_components.vAppBar | typeof __VLS_components.VAppBar | typeof __VLS_components.vAppBar | typeof __VLS_components.VAppBar} */
vAppBar;
// @ts-ignore
const __VLS_89 = __VLS_asFunctionalComponent1(__VLS_88, new __VLS_88({
    color: "primary",
    density: "comfortable",
}));
const __VLS_90 = __VLS_89({
    color: "primary",
    density: "comfortable",
}, ...__VLS_functionalComponentArgsRest(__VLS_89));
const { default: __VLS_93 } = __VLS_91.slots;
let __VLS_94;
/** @ts-ignore @type {typeof __VLS_components.vAppBarNavIcon | typeof __VLS_components.VAppBarNavIcon} */
vAppBarNavIcon;
// @ts-ignore
const __VLS_95 = __VLS_asFunctionalComponent1(__VLS_94, new __VLS_94({
    ...{ 'onClick': {} },
}));
const __VLS_96 = __VLS_95({
    ...{ 'onClick': {} },
}, ...__VLS_functionalComponentArgsRest(__VLS_95));
let __VLS_99;
const __VLS_100 = ({ click: {} },
    { onClick: (...[$event]) => {
            __VLS_ctx.drawer = !__VLS_ctx.drawer;
            // @ts-ignore
            [drawer, drawer,];
        } });
var __VLS_97;
var __VLS_98;
let __VLS_101;
/** @ts-ignore @type {typeof __VLS_components.vAppBarTitle | typeof __VLS_components.VAppBarTitle | typeof __VLS_components.vAppBarTitle | typeof __VLS_components.VAppBarTitle} */
vAppBarTitle;
// @ts-ignore
const __VLS_102 = __VLS_asFunctionalComponent1(__VLS_101, new __VLS_101({}));
const __VLS_103 = __VLS_102({}, ...__VLS_functionalComponentArgsRest(__VLS_102));
const { default: __VLS_106 } = __VLS_104.slots;
// @ts-ignore
[];
var __VLS_104;
// @ts-ignore
[];
var __VLS_91;
let __VLS_107;
/** @ts-ignore @type {typeof __VLS_components.vMain | typeof __VLS_components.VMain | typeof __VLS_components.vMain | typeof __VLS_components.VMain} */
vMain;
// @ts-ignore
const __VLS_108 = __VLS_asFunctionalComponent1(__VLS_107, new __VLS_107({}));
const __VLS_109 = __VLS_108({}, ...__VLS_functionalComponentArgsRest(__VLS_108));
const { default: __VLS_112 } = __VLS_110.slots;
let __VLS_113;
/** @ts-ignore @type {typeof __VLS_components.vContainer | typeof __VLS_components.VContainer | typeof __VLS_components.vContainer | typeof __VLS_components.VContainer} */
vContainer;
// @ts-ignore
const __VLS_114 = __VLS_asFunctionalComponent1(__VLS_113, new __VLS_113({
    fluid: true,
    ...{ class: "pa-6" },
}));
const __VLS_115 = __VLS_114({
    fluid: true,
    ...{ class: "pa-6" },
}, ...__VLS_functionalComponentArgsRest(__VLS_114));
/** @type {__VLS_StyleScopedClasses['pa-6']} */ ;
const { default: __VLS_118 } = __VLS_116.slots;
let __VLS_119;
/** @ts-ignore @type {typeof __VLS_components.RouterView} */
RouterView;
// @ts-ignore
const __VLS_120 = __VLS_asFunctionalComponent1(__VLS_119, new __VLS_119({}));
const __VLS_121 = __VLS_120({}, ...__VLS_functionalComponentArgsRest(__VLS_120));
// @ts-ignore
[];
var __VLS_116;
// @ts-ignore
[];
var __VLS_110;
// @ts-ignore
[];
var __VLS_3;
// @ts-ignore
[];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
