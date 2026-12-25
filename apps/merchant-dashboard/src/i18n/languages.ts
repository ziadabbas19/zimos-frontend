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

type Sentence = (...values: (string | number)[]) => unknown;

/**
 * A text written as a function: the dictionary's key is what it says with its
 * values left as {0}, {1}…, "Remove step {0}". One that says something else
 * for one value ("1 element") is asked with the value and has it taken out.
 */
function translatedSentence(sentence: Sentence, dictionary: Dictionary): Sentence {
  return (...values) => {
    const english = sentence(...values);
    if (typeof english !== "string") return english;
    if (Object.hasOwn(dictionary, english)) return dictionary[english];
    const fill = (text: string) => text.replace(/\{(\d+)\}/g, (_, i: string) => String(values[Number(i)] ?? ""));
    const asked = sentenceKey(sentence, values);
    if (asked !== null && Object.hasOwn(dictionary, asked) && fill(asked).toLowerCase() === english.toLowerCase()) return fill(dictionary[asked]);
    const taken = values.reduce<string>((text, value, i) => (String(value) === "" ? text : text.split(String(value)).join(`{${i}}`)), english);
    return Object.hasOwn(dictionary, taken) ? fill(dictionary[taken]) : english;
  };
}

function sentenceKey(sentence: Sentence, values: readonly unknown[]): string | null {
  try {
    const key = sentence(...values.map((_, i) => `{${i}}`));
    return typeof key === "string" ? key : null;
  } catch {
    // It counts with its value (n.toFixed): asked with the value instead.
    return null;
  }
}

/** A table of texts, not an icon or another component kept beside them. */
function isTable(value: object): boolean {
  return Array.isArray(value) || (Object.getPrototypeOf(value) === Object.prototype && !("$$typeof" in value));
}

const translated = new WeakMap<Dictionary, WeakMap<object, unknown>>();

/** English texts through a dictionary: one text, or a table of them however deep. A table comes back as the same object every time, so a component that depends on its texts does not run again. */
export function translate<T>(texts: T, dictionary: Dictionary): T {
  if (typeof texts === "string") return (Object.hasOwn(dictionary, texts) ? dictionary[texts] : texts) as T;
  if (typeof texts === "function") return translatedSentence(texts as unknown as Sentence, dictionary) as T;
  if (texts === null || typeof texts !== "object" || !isTable(texts)) return texts;
  let tables = translated.get(dictionary);
  if (!tables) translated.set(dictionary, (tables = new WeakMap()));
  const known = tables.get(texts);
  if (known) return known as T;
  const table = Array.isArray(texts)
    ? texts.map((text) => translate(text, dictionary))
    : Object.fromEntries(Object.entries(texts).map(([key, text]) => [key, translate(text, dictionary)]));
  tables.set(texts, table);
  return table as T;
}
