/**
 * Dashboard localisation — Arabic (RTL), English (LTR), and the languages of
 * languages.ts, whose dictionaries are keyed by the English text.
 *
 * Design: no global dictionary to merge-conflict over. Each page/component
 * declares its own strings next to its code and reads them with `useT`:
 *
 *   const STRINGS = {
 *     en: { title: "Orders", empty: "No orders yet." },
 *     ar: { title: "الطلبات", empty: "لا توجد طلبات بعد." },
 *   } satisfies Messages;
 *   const t = useT(STRINGS);
 *   <h1>{t.title}</h1>
 *
 * The `ar` object must have exactly the same keys as `en` (the type enforces
 * it). Interpolate with `fmt(t.greeting, { name })` for "{name}" placeholders.
 *
 * Switching locale sets <html lang dir>, persists the choice, and every
 * component re-renders with the new strings. Use logical Tailwind classes
 * (ms-/me-/ps-/pe-/start-/end-/text-start/text-end, border-s/border-e) so
 * layouts mirror automatically.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { dictionaryLoader, intlOf, isRtl, languageOf, translate, type Dictionary, type Language } from "./languages";

/** The two languages the texts are written in. Every other language builds on the English ones. */
export type Locale = "en" | "ar";
export type Dir = "ltr" | "rtl";

const STORAGE_KEY = "zimos.locale";

export function dirOf(language: Language): Dir {
  return isRtl(language) ? "rtl" : "ltr";
}

function localeOf(language: Language): Locale {
  return language === "ar" ? "ar" : "en";
}

function readStored(): Language {
  try {
    const stored = languageOf(localStorage.getItem(STORAGE_KEY));
    if (stored) return stored;
  } catch {
    /* private mode */
  }
  return "en";
}

function applyToDocument(language: Language) {
  const el = document.documentElement;
  el.lang = language;
  el.dir = dirOf(language);
}

/** Arabic words with the digits a merchant reads on prices, receipts and ads: 1,250, not ١٬٢٥٠. */
export const ARABIC_INTL = "ar-EG-u-nu-latn";

export function intlLocaleOf(language: Language): string {
  return intlOf(language);
}

/**
 * Module-level mirror of the active language so plain (non-hook) helpers such as
 * `formatDate` / `formatMoney` in lib/format.ts can format for the right
 * language. Kept in sync by <LocaleProvider> synchronously during render (so
 * the very render that switches language already formats correctly) and again
 * in an effect.
 */
let activeLanguage: Language = readStored();

export function getLocale(): Locale {
  return localeOf(activeLanguage);
}

export function getIntlLocale(): string {
  return intlLocaleOf(activeLanguage);
}

interface LocaleState {
  /** The language the merchant reads the dashboard in. */
  language: Language;
  /** Which of the two written texts it is built on: Arabic for Arabic, English for every other. */
  locale: Locale;
  dir: Dir;
  setLanguage: (next: Language) => void;
  /** The chosen language's dictionary; null for English and Arabic, and until it is read. */
  dictionary: Dictionary | null;
  /** Intl locale tag for number/date formatting. */
  intlLocale: string;
}

const LocaleContext = createContext<LocaleState | null>(null);

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    const initial = readStored();
    activeLanguage = initial;
    return initial;
  });
  const [read, setRead] = useState<{ language: Language; dictionary: Dictionary } | null>(null);
  // Sync during render so formatters called by children in this same render
  // pass already see the new locale.
  activeLanguage = language;

  useEffect(() => {
    activeLanguage = language;
    applyToDocument(language);
    let current = true;
    // Not read (offline, or an old tab after a release): the English stays, and it is tried again at the next opening.
    dictionaryLoader(language)?.()
      .then((dictionary) => {
        if (current) setRead({ language, dictionary });
      })
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [language]);

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
  }, []);

  const value = useMemo<LocaleState>(
    () => ({
      language,
      locale: localeOf(language),
      dir: dirOf(language),
      setLanguage,
      dictionary: read?.language === language ? read.dictionary : null,
      intlLocale: intlLocaleOf(language),
    }),
    [language, setLanguage, read]
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleState {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error("useLocale must be used inside <LocaleProvider>");
  return ctx;
}

/** A per-page message table. `ar` must mirror `en`'s keys. */
export type Messages<K extends string = string> = {
  en: Record<K, string>;
  ar: Record<K, string>;
};

export function useT<K extends string>(messages: { en: Record<K, string>; ar: Record<NoInfer<K>, string> }): Record<K, string> {
  const { locale, dictionary } = useLocale();
  return dictionary ? translate(messages.en, dictionary) : messages[locale];
}

/** "Hello {name}" + { name: "Sara" } -> "Hello Sara" */
export function fmt(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => (k in values ? String(values[k]) : `{${k}}`));
}

/** Shared strings used across many screens. */
export const COMMON = {
  en: {
    save: "Save",
    saving: "Saving…",
    cancel: "Cancel",
    delete: "Delete",
    edit: "Edit",
    create: "Create",
    add: "Add",
    close: "Close",
    back: "Back",
    search: "Search",
    filter: "Filter",
    all: "All",
    status: "Status",
    actions: "Actions",
    loading: "Loading…",
    retry: "Try again",
    exportCsv: "Export CSV",
    demoData: "Demo data",
    active: "Active",
    paused: "Paused",
    enabled: "Enabled",
    disabled: "Disabled",
    yes: "Yes",
    no: "No",
    today: "Today",
    last7: "Last 7 days",
    last30: "Last 30 days",
    last90: "Last 90 days",
    viewAll: "View all",
    learnMore: "Learn more",
    copy: "Copy",
    copied: "Copied",
    signOut: "Sign out",
  },
  ar: {
    save: "حفظ",
    saving: "جارٍ الحفظ…",
    cancel: "إلغاء",
    delete: "حذف",
    edit: "تعديل",
    create: "إنشاء",
    add: "إضافة",
    close: "إغلاق",
    back: "رجوع",
    search: "بحث",
    filter: "تصفية",
    all: "الكل",
    status: "الحالة",
    actions: "إجراءات",
    loading: "جارٍ التحميل…",
    retry: "حاول مرة أخرى",
    exportCsv: "تصدير CSV",
    demoData: "بيانات تجريبية",
    active: "نشط",
    paused: "متوقف",
    enabled: "مفعّل",
    disabled: "معطّل",
    yes: "نعم",
    no: "لا",
    today: "اليوم",
    last7: "آخر 7 أيام",
    last30: "آخر 30 يوم",
    last90: "آخر 90 يوم",
    viewAll: "عرض الكل",
    learnMore: "اعرف أكثر",
    copy: "نسخ",
    copied: "تم النسخ",
    signOut: "تسجيل الخروج",
  },
} satisfies Messages;

export function useCommon() {
  return useT(COMMON);
}
