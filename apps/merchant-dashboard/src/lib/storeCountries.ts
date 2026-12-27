/** The countries a store can say it sells in (Store settings → General, and the form that makes a store). */
export const STORE_COUNTRIES = ["EG", "SA", "AE", "KW", "QA", "BH", "OM", "JO", "IQ", "LY", "MA", "DZ", "TN"] as const;

const BY_ZONE: Record<string, (typeof STORE_COUNTRIES)[number]> = {
  "Africa/Cairo": "EG",
  "Asia/Riyadh": "SA",
  "Asia/Dubai": "AE",
  "Asia/Kuwait": "KW",
  "Asia/Qatar": "QA",
  "Asia/Bahrain": "BH",
  "Asia/Muscat": "OM",
  "Asia/Amman": "JO",
  "Asia/Baghdad": "IQ",
  "Africa/Tripoli": "LY",
  "Africa/Casablanca": "MA",
  "Africa/Algiers": "DZ",
  "Africa/Tunis": "TN",
};

/** The country this device's clock is set to; "" when it is none of ours, for the merchant to choose. */
export function countryHere(): string {
  try {
    return BY_ZONE[Intl.DateTimeFormat().resolvedOptions().timeZone] ?? "";
  } catch {
    return "";
  }
}

export function countryName(code: string, locale: string): string {
  try {
    return new Intl.DisplayNames([locale], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}
