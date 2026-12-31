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
 * A text kept anywhere else (a list's titles, a helper's sentence) is read with
 * `textIn(text, locale)` or `say(...)`, never `text[locale]`, which would stay
 * in English in the other languages. A new text has its translations added by
 * scripts/dashboard-texts.mjs; until then it is shown in English.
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
  useRef,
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
  // Nothing chosen on this device yet: an Arabic browser opens in Arabic, any other in English.
  return navigator.language?.toLowerCase().startsWith("ar") ? "ar" : "en";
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
let activeDictionary: Dictionary | null = null;

export function getLocale(): Locale {
  return localeOf(activeLanguage);
}

export function getIntlLocale(): string {
  return intlLocaleOf(activeLanguage);
}

/**
 * `texts[locale]` for texts that are not a `useT` table: a title kept in a
 * list, the sentence of a helper. In a language other than the two it is
 * written in, the English through the dictionary.
 */
export function textIn<E, A>(texts: { en: E; ar: A }, locale: Locale): E | A;
export function textIn<E, A>(texts: { en?: E; ar?: A } | null | undefined, locale: Locale): E | A | undefined;
export function textIn(texts: { en?: unknown; ar?: unknown } | null | undefined, locale: Locale): unknown {
  if (!texts) return undefined;
  return locale === "en" ? inLanguage(texts.en) : texts[locale];
}

/** `textIn` with its {names} filled in: `say(locale, { en: "Remove: {name}", ar: "احذف: {name}" }, { name })`. */
export function say(locale: Locale, texts: { en: string; ar: string }, values: Record<string, string | number> = {}): string {
  return fmt(textIn(texts, locale), values);
}

/** The English a text of ours was translated from; the text itself when it is not one of ours, word for word. */
export function englishOf(text: string): string {
  if (!activeDictionary) return text;
  if (originals.of !== activeDictionary) originals = { of: activeDictionary, texts: new Map(Object.entries(activeDictionary).map(([english, said]) => [said, english])) };
  return originals.texts.get(text) ?? text;
}
let originals: { of: Dictionary | null; texts: ReadonlyMap<string, string> } = { of: null, texts: new Map() };

/** True when the dashboard is read in a language that comes from a dictionary. */
export function readsDictionary(): boolean {
  return activeDictionary !== null;
}

/** An English text in the language the dashboard is read in; itself when there is no translation of it. */
export function inLanguage<T>(english: T): T {
  return activeDictionary ? translate(english, activeDictionary) : english;
}

interface LocaleState {
  /** The language the merchant reads the dashboard in. */
  language: Language;
  /** Which of the two written texts it is built on: Arabic for Arabic, English for every other. */
  locale: Locale;
  dir: Dir;
  setLanguage: (next: Language) => void;
  /** The chosen language's dictionary; null for English and Arabic, and when it could not be read. */
  dictionary: Dictionary | null;
  /** Intl locale tag for number/date formatting. */
  intlLocale: string;
}

interface Read {
  language: Language;
  dictionary: Dictionary | null;
  /** False only while the language the dashboard opened in is being read. */
  ready: boolean;
}

const LocaleContext = createContext<LocaleState | null>(null);

export function LocaleProvider({ children }: { children: ReactNode }) {
  // The language and its dictionary change together, so no screen is half in one and half in the other.
  const [{ language, dictionary, ready }, setRead] = useState<Read>(() => {
    const initial = readStored();
    return { language: initial, dictionary: null, ready: dictionaryLoader(initial) === null };
  });
  // Sync during render so formatters called by children in this same render
  // pass already see the new locale.
  activeLanguage = language;
  activeDictionary = dictionary;
  // The last one asked for: a slower dictionary does not undo a later choice.
  const wanted = useRef(language);

  const read = useCallback((next: Language) => {
    wanted.current = next;
    const settle = (dictionary: Dictionary | null) => {
      if (wanted.current === next) setRead({ language: next, dictionary, ready: true });
    };
    const load = dictionaryLoader(next);
    if (!load) return settle(null);
    // Not read (offline, or an old tab after a release): the English stands in, and it is tried again at the next opening.
    load().then(settle, () => settle(null));
  }, []);

  useEffect(() => {
    if (!ready) read(language);
  }, [ready, language, read]);

  useEffect(() => {
    activeLanguage = language;
    activeDictionary = dictionary;
    applyToDocument(language);
  }, [language, dictionary]);

  const setLanguage = useCallback((next: Language) => {
    read(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
  }, [read]);

  const value = useMemo<LocaleState>(
    () => ({
      language,
      locale: localeOf(language),
      dir: dirOf(language),
      setLanguage,
      dictionary,
      intlLocale: intlLocaleOf(language),
    }),
    [language, setLanguage, dictionary]
  );

  // Opened in one of the dictionaries' languages: its first screen waits for it, rather than show English for a moment.
  return <LocaleContext.Provider value={value}>{ready ? children : null}</LocaleContext.Provider>;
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
