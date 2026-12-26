/**
 * The storefront's Arabic spoken to a woman — "اكتبي بياناتك", "اختاري
 * المحافظة" — for a store that asks for it (Purchase form → "Speak to a woman
 * in Arabic", `checkout.address_feminine`). The dictionary stays one: the
 * words that change are listed here and swapped in it, whole words only. A
 * word that is also said of something else ("تساعد", "تظهر") is left alone.
 */
const WORDS: Record<string, string> = {
  أخبر: "أخبري",
  أرسل: "أرسلي",
  أزل: "أزيلي",
  أزله: "أزيليه",
  أضف: "أضيفي",
  أضفه: "أضيفيه",
  أكد: "أكدي",
  أكده: "أكديه",
  أكمل: "أكملي",
  أنت: "أنتِ",
  ابحث: "ابحثي",
  ابدأ: "ابدئي",
  اترك: "اتركي",
  اختصرها: "اختصريها",
  اجعله: "اجعليه",
  احذف: "احذفي",
  احفظ: "احفظي",
  اختر: "اختاري",
  ادفع: "ادفعي",
  ارفعها: "ارفعيها",
  استخدم: "استخدمي",
  اسحب: "اسحبي",
  اضغط: "اضغطي",
  اطلب: "اطلبي",
  اطلبه: "اطلبيه",
  افتح: "افتحي",
  اقرأ: "اقرئي",
  اكتب: "اكتبي",
  اكتبه: "اكتبيه",
  انتظر: "انتظري",
  تابعنا: "تابعينا",
  تبحث: "تبحثين",
  تحقق: "تحققي",
  تدفع: "تدفعين",
  تدفعه: "تدفعينه",
  تريد: "تريدين",
  تصفح: "تصفحي",
  تعرف: "تعرفين",
  تواصل: "تواصلي",
  توافق: "توافقين",
  جرب: "جربي",
  حاول: "حاولي",
  حدد: "حددي",
  حددها: "حدديها",
  راجع: "راجعي",
  راجعه: "راجعيه",
  ستدفع: "ستدفعين",
  ستنتقل: "ستنتقلين",
  ستوفر: "ستوفرين",
  سجل: "سجلي",
  شارك: "شاركي",
  شاهده: "شاهديه",
  عد: "عودي",
  قرب: "قربي",
  قلل: "قللي",
  لتدفع: "لتدفعي",
  وفر: "وفري",
};

const MARKS = /[\u064B-\u0652]/g;
const ARABIC_WORD = /[\u0621-\u0652]+/g;

export function feminineText(text: string): string {
  return text.replace(ARABIC_WORD, (word) => {
    const bare = word.replace(MARKS, "");
    if (Object.hasOwn(WORDS, bare)) return WORDS[bare];
    // "وأضف", "فأنت": the joined letter stays.
    if (/^[وف]/.test(bare) && Object.hasOwn(WORDS, bare.slice(1))) return bare[0] + WORDS[bare.slice(1)];
    return word;
  });
}

const done = new WeakMap<object, object>();

/** A dictionary, its words for counts and amounts (functions) included, spoken to a woman. Made once. */
export function feminine<T extends object>(dictionary: T): T {
  const known = done.get(dictionary);
  if (known) return known as T;
  const turn = (value: unknown): unknown => {
    if (typeof value === "string") return feminineText(value);
    if (typeof value === "function") return (...args: unknown[]) => turn((value as (...a: unknown[]) => unknown)(...args));
    if (Array.isArray(value)) return value.map(turn);
    if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, turn(inner)]));
    return value;
  };
  const out = turn(dictionary) as T;
  done.set(dictionary, out);
  return out;
}
