import { useLocale } from "@/i18n/LocaleContext";

/** The utm_medium values ads and links commonly carry, in words an Arabic page can use. */
const AR: Record<string, string> = {
  paid: "إعلان مدفوع",
  cpc: "إعلان بالنقرة",
  ppc: "إعلان بالنقرة",
  cpm: "إعلان بالظهور",
  paid_social: "إعلان على التواصل الاجتماعي",
  social: "تواصل اجتماعي",
  organic: "بحث مجاني",
  referral: "رابط من موقع آخر",
  email: "بريد إلكتروني",
  sms: "رسالة قصيرة",
  influencer: "مؤثر",
  affiliate: "تسويق بالعمولة",
  bio: "رابط الحساب",
  story: "قصة",
};

/** A visit's medium in the dashboard's language; one nobody named is the merchant's own word and stays as written. */
export function useMediumName(): (medium: string) => string {
  const { locale } = useLocale();
  return (medium) => (locale === "ar" && Object.prototype.hasOwnProperty.call(AR, medium.toLowerCase()) ? AR[medium.toLowerCase()] : medium);
}
