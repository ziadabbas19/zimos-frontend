/**
 * The storefront's Arabic spoken to a woman — "اكتبي بياناتك", "اختاري
 * المحافظة" — for a store that asks for it (Purchase form → "Speak to a woman
 * in Arabic", `checkout.address_feminine`). The dictionary stays one: the
 * words that change are listed here and swapped in it, whole words only. It
 * reaches every text through the store's number format (lib/digits withDigits),
 * on the server and in the browser. A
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
  اتركه: "اتركيه",
  اجعله: "اجعليه",
  احذف: "احذفي",
  احذفه: "احذفيه",
  احصل: "احصلي",
  احفظ: "احفظي",
  اختر: "اختاري",
  اختصره: "اختصريه",
  اختصرها: "اختصريها",
  ادفع: "ادفعي",
  ارفعها: "ارفعيها",
  اسأل: "اسألي",
  استبدله: "استبدليه",
  استخدم: "استخدمي",
  اسحب: "اسحبي",
  اشتر: "اشتري",
  اشترك: "اشتركي",
  اشتره: "اشتريه",
  اضغط: "اضغطي",
  اطرح: "اطرحي",
  اطلب: "اطلبي",
  اطلبه: "اطلبيه",
  اعرض: "اعرضي",
  افتح: "افتحي",
  اقرأ: "اقرئي",
  اكتب: "اكتبي",
  اكتبه: "اكتبيه",
  انتظر: "انتظري",
  انسخه: "انسخيه",
  تابعنا: "تابعينا",
  تبحث: "تبحثين",
  تحتاج: "تحتاجين",
  تحصل: "تحصلين",
  تحقق: "تحققي",
  تدفع: "تدفعين",
  تدفعه: "تدفعينه",
  تريد: "تريدين",
  تريده: "تريدينه",
  تسوق: "تسوقي",
  تشتري: "تشترين",
  تصفح: "تصفحي",
  تعرف: "تعرفين",
  تفضل: "تفضلين",
  تكسب: "تكسبين",
  تملك: "تملكين",
  تواصل: "تواصلي",
  توافق: "توافقين",
  جرب: "جربي",
  حاول: "حاولي",
  حدد: "حددي",
  حددها: "حدديها",
  راجع: "راجعي",
  راجعه: "راجعيه",
  ستحصل: "ستحصلين",
  ستدفع: "ستدفعين",
  ستكسب: "ستكسبين",
  ستنتقل: "ستنتقلين",
  ستوفر: "ستوفرين",
  سجل: "سجلي",
  شارك: "شاركي",
  شاهده: "شاهديه",
  صف: "صفي",
  عد: "عودي",
  قارن: "قارني",
  قرب: "قربي",
  قلل: "قللي",
  كن: "كوني",
  لتحصل: "لتحصلي",
  لتدفع: "لتدفعي",
  وفر: "وفري",
};

/** Words that only their marks tell from another ("حوّل" send, "حول" about), kept as written. */
const MARKED: Record<string, string> = {
  ثبّت: "ثبّتي",
  حوّل: "حوّلي",
  صحّحه: "صحّحيه",
  غلّفها: "غلّفيها",
  قيّم: "قيّمي",
  تحوّل: "تحوّلي",
};

/** "Send again" beside "no longer": the same letters, told apart by what follows. */
const RESEND = /(^|[^\u0621-\u0652])أعد(?= إرسال)/g;

const MARKS = /[\u064B-\u0652]/g;
const ARABIC_WORD = /[\u0621-\u0652]+/g;

export function feminineText(text: string): string {
  return text.replace(RESEND, "$1أعيدي").replace(ARABIC_WORD, (word) => {
    if (Object.hasOwn(MARKED, word)) return MARKED[word];
    // "تُستخدم النقاط": the verb is the thing's, not hers.
    if (/^[وف]?تُ/.test(word)) return word;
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
