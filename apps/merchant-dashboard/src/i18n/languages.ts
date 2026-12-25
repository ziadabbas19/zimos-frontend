/**
 * The languages the dashboard can be read in. English and Arabic are written
 * beside each screen (`useT`); the others are dictionaries from the English
 * text (dictionaries/<code>.json), read only when the language is chosen. What
 * a dictionary does not have yet is shown in English.
 */
export const LANGUAGES = [
  { code: "ar", name: "العربية", intl: "ar-EG-u-nu-latn", rtl: true },
  { code: "en", name: "English", intl: "en-US" },
  { code: "zh", name: "中文", intl: "zh-CN" },
  { code: "nl", name: "Nederlands", intl: "nl-NL" },
  { code: "fr", name: "Français", intl: "fr-FR" },
  { code: "de", name: "Deutsch", intl: "de-DE" },
  { code: "he", name: "עברית", intl: "he-IL", rtl: true },
  { code: "hi", name: "हिन्दी", intl: "hi-IN-u-nu-latn" },
  { code: "id", name: "Bahasa Indonesia", intl: "id-ID" },
  { code: "it", name: "Italiano", intl: "it-IT" },
  { code: "ja", name: "日本語", intl: "ja-JP" },
  { code: "ko", name: "한국어", intl: "ko-KR" },
  { code: "pl", name: "Polski", intl: "pl-PL" },
  { code: "pt", name: "Português", intl: "pt-BR" },
  { code: "ru", name: "Русский", intl: "ru-RU" },
  { code: "es", name: "Español", intl: "es-ES" },
  { code: "sw", name: "Kiswahili", intl: "sw-KE" },
  { code: "th", name: "ไทย", intl: "th-TH-u-ca-gregory-nu-latn" },
  { code: "tr", name: "Türkçe", intl: "tr-TR" },
  { code: "ur", name: "اردو", intl: "ur-PK-u-nu-latn", rtl: true },
  { code: "vi", name: "Tiếng Việt", intl: "vi-VN" },
] as const satisfies readonly { code: string; name: string; intl: string; rtl?: boolean }[];

export type Language = (typeof LANGUAGES)[number]["code"];
/** English text -> the same text in one language. */
export type Dictionary = Readonly<Record<string, string>>;

export function languageOf(code: string | null): Language | null {
  return LANGUAGES.find((language) => language.code === code)?.code ?? null;
}

export function intlOf(code: Language): string {
  return LANGUAGES.find((language) => language.code === code)!.intl;
}

export function isRtl(code: Language): boolean {
  return LANGUAGES.some((language) => language.code === code && "rtl" in language);
}

const files = import.meta.glob<Dictionary>("./dictionaries/*.json", { import: "default" });

/** Null for English and Arabic, which need none. */
export function dictionaryLoader(code: Language): (() => Promise<Dictionary>) | null {
  return files[`./dictionaries/${code}.json`] ?? null;
}

const translated = new WeakMap<Dictionary, WeakMap<object, object>>();

/** A screen's English texts through a dictionary. The same object every time, so a component that depends on its texts does not run again. */
export function translate<K extends string>(messages: Record<K, string>, dictionary: Dictionary): Record<K, string> {
  let tables = translated.get(dictionary);
  if (!tables) translated.set(dictionary, (tables = new WeakMap()));
  const known = tables.get(messages);
  if (known) return known as Record<K, string>;
  const table = Object.fromEntries(
    Object.entries<string>(messages).map(([key, text]) => [key, Object.hasOwn(dictionary, text) ? dictionary[text] : text])
  ) as Record<K, string>;
  tables.set(messages, table);
  return table;
}
