/**
 * The storefront's Arabic spoken to a woman — "اكتبي بياناتك", "اختاري
 * المحافظة" — for a store that asks for it (Purchase form → "Speak to a woman
 * in Arabic", `checkout.address_feminine`). The dictionary stays one: the
 * words that change are listed here and swapped in it, whole words only. A
 * word that is also said of something else ("تساعد", "ترجع") is left alone.
 */
const WORDS: Record<string, string> = {
  ابدأ: "ابدئي",
  ابعت: "ابعتي",
  ابعتله: "ابعتيله",
  اتأكد: "اتأكدي",
  احفظ: "احفظي",
  اختار: "اختاري",
  اختارها: "اختاريها",
  اختر: "اختاري",
  اختصر: "اختصري",
  ادخل: "ادخلي",
  ادفع: "ادفعي",
  ارجع: "ارجعي",
  ارفعها: "ارفعيها",
  استخدم: "استخدمي",
  استنى: "استني",
  اسحب: "اسحبي",
  اطلب: "اطلبي",
  اطلبه: "اطلبيه",
  اعرض: "اعرضي",
  اعرف: "اعرفي",
  افتح: "افتحي",
  اقرأ: "اقرئي",
  اقفل: "اقفلي",
  اكتب: "اكتبي",
  اكتبه: "اكتبيه",
  امسح: "امسحي",
  أضف: "أضيفي",
  أكد: "أكدي",
  تابعنا: "تابعينا",
  تتابع: "تتابعي",
  تتفرج: "تتفرجي",
  تحفظ: "تحفظي",
  تختار: "تختاري",
  تدفع: "تدفعي",
  تدفعها: "تدفعيها",
  تشوف: "تشوفي",
  تشوفه: "تشوفيه",
  تضيف: "تضيفي",
  تطلب: "تطلبي",
  تطلبه: "تطلبيه",
  تعرف: "تعرفي",
  تقدر: "تقدري",
  تكمل: "تكملي",
  تكمله: "تكمليه",
  تمسح: "تمسحي",
  تواصل: "تواصلي",
  تصفح: "تصفحي",
  جرب: "جربي",
  حاول: "حاولي",
  دوس: "دوسي",
  راجع: "راجعي",
  راجعه: "راجعيه",
  زود: "زودي",
  سيب: "سيبي",
  شارك: "شاركي",
  شوف: "شوفي",
  شوفه: "شوفيه",
  شيل: "شيلي",
  شيله: "شيليه",
  صحح: "صححي",
  ضيف: "ضيفي",
  ضيفه: "ضيفيه",
  عايز: "عايزة",
  قلل: "قللي",
  كلمنا: "كلمينا",
  مستني: "مستنية",
  وفر: "وفري",
  إنت: "إنتي",
  أنت: "إنتي",
  انت: "إنتي",
  بيك: "بيكي",
  ليك: "ليكي",
  معاك: "معاكي",
  هيساعدوك: "هيساعدوكي",
};

const MARKS = /[\u064B-\u0652]/g;
const ARABIC_WORD = /[\u0621-\u0652]+/g;

export function feminineText(text: string): string {
  return text.replace(ARABIC_WORD, (word) => {
    const bare = word.replace(MARKS, "");
    if (Object.hasOwn(WORDS, bare)) return WORDS[bare];
    // "وضيف", "فاختار": the joined letter stays.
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
