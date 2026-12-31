import type { Messages } from "@/i18n/LocaleContext";

/**
 * The words of a funnel step's page editor that are its own: the slim step
 * bar, the phone's bottom bar and the empty page. Everything the editor shares with the store editor (the inspector,
 * the library, the section list, undo / redo, the device switch) keeps the
 * store editor's words.
 */
export const STEP_PAGE_STRINGS = {
  en: {
    bar: "This step's page",
    backToMap: "Map",
    backToMapHint: "Back to the funnel map",
    previousStep: "Previous step: {name}",
    nextStep: "Next step: {name}",
    firstStep: "This is the first step",
    lastStep: "This is the last step",
    stepPicker: "Switch step: {name}",
    menuPageSettings: "Page settings (name, SEO, scripts)",
    dockSettings: "Settings",
    idleTitle: "Tap anything on the page to edit it",
    idleHint: "Changes are saved with the funnel.",
    emptyTitle: "This page is empty",
    emptyBody: "A step needs something on its page before the funnel can be published.",
    startReady: "Start with a ready page",
    readyApplied: "Ready page added.",
    readyPages: "Ready pages",
    readyReplaces: "Choosing a page replaces everything on this one. You can undo it.",
    readyOne: "One product",
  },
  ar: {
    bar: "صفحة هذه الخطوة",
    backToMap: "الخريطة",
    backToMapHint: "العودة إلى خريطة مسار البيع",
    previousStep: "الخطوة السابقة: {name}",
    nextStep: "الخطوة التالية: {name}",
    firstStep: "هذه أول خطوة",
    lastStep: "هذه آخر خطوة",
    stepPicker: "تغيير الخطوة: {name}",
    menuPageSettings: "إعدادات الصفحة (الاسم، SEO، الأكواد)",
    dockSettings: "الإعدادات",
    idleTitle: "اضغط على أي عنصر في الصفحة لتعديله",
    idleHint: "تُحفظ التعديلات مع مسار البيع.",
    emptyTitle: "هذه الصفحة فارغة",
    emptyBody: "يجب أن تحتوي صفحة الخطوة على محتوى قبل نشر مسار البيع.",
    startReady: "ابدأ بصفحة جاهزة",
    readyApplied: "أُضيفت صفحة جاهزة.",
    readyPages: "صفحات جاهزة",
    readyReplaces: "اختيار صفحة يستبدل كل المحتوى الحالي، ويمكنك التراجع.",
    readyOne: "منتج واحد",
  },
} satisfies Messages;
