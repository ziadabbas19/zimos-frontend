/**
 * A counted noun in Arabic, whose word changes with the number: «منتج واحد»,
 * «منتجان», «٣ منتجات», «١١ منتجًا», «١٠٠ منتج». One place for the rule, so a
 * count reads right wherever the store says one. The digits are Arabic; a
 * store that writes 1, 2, 3 has them turned with the rest (lib/digits).
 */
export interface ArabicNoun {
  /** One of it, no number beside it: «منتج واحد». */
  one: string;
  /** Two of it: «منتجان», or «منتجين» where the sentence asks for it. */
  two: string;
  /** 3–10: «منتجات». */
  few: string;
  /** 11–99: «منتجًا». */
  many: string;
  /** 0, 100, 101, 102, 200…: «منتج». */
  single: string;
}

const AR = new Intl.NumberFormat("ar-EG");

export function arCount(n: number, noun: ArabicNoun): string {
  if (n === 1) return noun.one;
  if (n === 2) return noun.two;
  const rest = n % 100;
  return `${AR.format(n)} ${rest >= 3 && rest <= 10 ? noun.few : rest >= 11 ? noun.many : noun.single}`;
}

/** The nouns the store counts. `two` is as after «من», «على», «بعد»; a caller that starts a sentence with the count gives its own. */
export const AR_PRODUCTS: ArabicNoun = { one: "منتج واحد", two: "منتجين", few: "منتجات", many: "منتجًا", single: "منتج" };
export const AR_PIECES: ArabicNoun = { one: "قطعة واحدة", two: "قطعتين", few: "قطع", many: "قطعة", single: "قطعة" };
export const AR_ORDERS: ArabicNoun = { one: "طلب واحد", two: "طلبين", few: "طلبات", many: "طلبًا", single: "طلب" };
export const AR_POINTS: ArabicNoun = { one: "نقطة واحدة", two: "نقطتين", few: "نقاط", many: "نقطة", single: "نقطة" };
export const AR_REVIEWS: ArabicNoun = { one: "تقييم واحد", two: "تقييمين", few: "تقييمات", many: "تقييمًا", single: "تقييم" };
export const AR_ADDRESSES: ArabicNoun = { one: "عنوان واحد", two: "عنوانين", few: "عناوين", many: "عنوانًا", single: "عنوان" };
export const AR_LETTERS: ArabicNoun = { one: "حرف واحد", two: "حرفين", few: "أحرف", many: "حرفًا", single: "حرف" };
export const AR_SECONDS: ArabicNoun = { one: "ثانية واحدة", two: "ثانيتين", few: "ثوانٍ", many: "ثانية", single: "ثانية" };
export const AR_MINUTES: ArabicNoun = { one: "دقيقة واحدة", two: "دقيقتين", few: "دقائق", many: "دقيقة", single: "دقيقة" };
export const AR_HOURS: ArabicNoun = { one: "ساعة واحدة", two: "ساعتين", few: "ساعات", many: "ساعة", single: "ساعة" };
export const AR_DAYS: ArabicNoun = { one: "يوم واحد", two: "يومين", few: "أيام", many: "يومًا", single: "يوم" };
