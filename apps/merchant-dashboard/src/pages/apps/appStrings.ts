import type { Messages } from "@/i18n/LocaleContext";

/** Said on the library and on each app's page. */
export const APP_STRINGS = {
  en: {
    title: "Apps",
    description: "Everything your store can connect to or add: shipping companies, payments, pixels, sheets, assistants and the features of Zimos. Install what you use and remove what you don't.",
    connected: "Connected",
    installed: "Installed",
    ready: "Ready to use",
    paused: "Paused",
    attention: "Needs a look",
    connect: "Connect",
    install: "Install",
    installing: "Installing…",
    installedToast: "{name} is in your menu.",
    removedToast: "{name} is removed.",
    removedOffToast: "{name} is switched off and removed.",
    installedOffToast: "{name} is back in your menu. It is switched off: turn it on from its page.",
  },
  ar: {
    title: "التطبيقات",
    description: "كل ما يمكن لمتجرك ربطه أو إضافته: شركات الشحن والدفع والبيكسلات والجداول والمساعدات ومميزات Zimos. ثبّت ما تستخدمه وأزِل ما لا تحتاجه.",
    connected: "مرتبط",
    installed: "مثبّت",
    ready: "جاهز للاستخدام",
    paused: "متوقف مؤقتًا",
    attention: "يحتاج مراجعة",
    connect: "ربط",
    install: "تثبيت",
    installing: "جارٍ التثبيت…",
    installedToast: "أُضيف «{name}» إلى قائمتك.",
    removedToast: "أُزيل «{name}».",
    removedOffToast: "أُوقف «{name}» وأُزيل.",
    installedOffToast: "عاد «{name}» إلى قائمتك وهو متوقف: شغّله من صفحته.",
  },
} satisfies Messages;
