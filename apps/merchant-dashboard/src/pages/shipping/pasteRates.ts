import { asciiDigits } from "@/lib/wholeNumber";

/**
 * A price list pasted from a sheet or a chat: a line for each governorate,
 * its name in Arabic or English, then the price ("القاهرة  70",
 * "Aswan, 85 EGP"). Letters people write two ways (أ/ا, ة/ه, ى/ي, "ال") are
 * read as one. What is not understood is given back, never guessed at.
 */

interface Place {
  code: string;
  en: string;
  ar: string;
}

const plain = (text: string) =>
  text
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/محافظ[هة]|governorate/g, " ")
    .replace(/[^a-z\u0621-\u064A]+/g, " ")
    .trim()
    .replace(/(^| )ال(?=\S{2})/g, "$1")
    .replace(/ /g, "");

export function parseRates(text: string, places: Place[]): { rates: Record<string, string>; unread: string[] } {
  const byName = new Map(places.flatMap((p) => [[plain(p.en), p.code] as const, [plain(p.ar), p.code] as const]));
  const rates: Record<string, string> = {};
  const unread: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = asciiDigits(raw).trim();
    if (!line) continue;
    const price = /\d+(?:[.,]\d+)?/.exec(line);
    const name = plain((price ? line.slice(0, price.index) + " " + line.slice(price.index + price[0].length) : line).replace(/جنيهات|جنيه|ج\.?\s*م\.?|\bEGP\b|\bLE\b|£/gi, " "));
    const code = byName.get(name);
    if (price && code) rates[code] = price[0].replace(",", ".");
    // A heading ("المحافظة  السعر") has no price and no governorate's name: nothing was lost with it.
    else if (price || code) unread.push(raw.trim());
  }
  return { rates, unread };
}
