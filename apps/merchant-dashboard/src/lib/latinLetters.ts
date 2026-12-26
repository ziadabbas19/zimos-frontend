/**
 * Arabic written in Latin letters, the way it is typed in Egypt ("ساعة" →
 * "sa3a"), and accents dropped. The same table as the server's
 * (Backend core/utils/latinLetters.js): keep the two in step, so the address
 * suggested here is the one the server would give.
 */
const LETTERS: Record<string, string> = {
  ا: "a", أ: "a", إ: "e", آ: "a", ٱ: "a", ب: "b", ت: "t", ث: "th", ج: "g", ح: "h", خ: "kh", د: "d", ذ: "z", ر: "r", ز: "z",
  س: "s", ش: "sh", ص: "s", ض: "d", ط: "t", ظ: "z", ع: "3", غ: "gh", ف: "f", ق: "q", ك: "k", ل: "l", م: "m", ن: "n", ه: "h",
  ة: "a", و: "w", ؤ: "o", ي: "y", ى: "a", ئ: "e", ء: "", پ: "p", چ: "ch", ڤ: "v", گ: "g", ک: "k", ی: "y",
};

export function latinLetters(text: string): string {
  return text
    .normalize("NFC")
    .replace(/[\u064B-\u0652\u0670\u0640]/g, "") // vowel marks and the stretching dash
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x6f0))
    .replace(/[\u0621-\u06CC]/g, (c) => LETTERS[c] ?? c)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}
