import { asciiDigits } from "@/lib/wholeNumber";

/**
 * A price list pasted from a sheet or a chat: a line for each governorate,
 * its name in Arabic or English, then the price ("القاهرة  70",
 * "Aswan, 85 EGP"). Letters people write two ways (أ/ا, ة/ه, ى/ي, "ال") are
 * read as one, and the number a list puts before a name ("1- القاهرة 70") is
 * not its price. What is not understood is given back, never guessed at.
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

/** "1,200" is a thousand and two hundred, "85,5" is eighty-five and a half. */
const NUMBER = /\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?(?![\d.,]\d)|\d+(?:[.,]\d+)?/g;

/** The one price of a line, and the line without its numbers. A line with two prices, or one no price is written like, has none to trust. */
function readPrice(line: string): { price: string | null; rest: string; numbers: number } {
  const numbers = [...line.matchAll(NUMBER)].map((m) => m[0]);
  // The place in the list: before the name, with its dash or dot, or with the price still to come.
  const listed = /^\d{1,3}\s*[-–.):]\s*(?!\d)/.test(line) || (numbers.length > 1 && /^\d{1,3}\s+\D/.test(line));
  const prices = listed ? numbers.slice(1) : numbers;
  const plainPrice = prices.length === 1 ? prices[0].replace(/,(?=\d{3})/g, "").replace(",", ".") : null;
  const price = plainPrice && /^\d+(?:\.\d{1,2})?$/.test(plainPrice) ? plainPrice : null;
  return { price, rest: line.replace(NUMBER, " "), numbers: numbers.length };
}

export function parseRates(text: string, places: Place[]): { rates: Record<string, string>; unread: string[] } {
  const byName = new Map(places.flatMap((p) => [[plain(p.en), p.code] as const, [plain(p.ar), p.code] as const]));
  const rates: Record<string, string> = {};
  const unread: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = asciiDigits(raw).replace(/٬/g, ",").replace(/٫/g, ".").trim();
    if (!line) continue;
    const { price, rest, numbers } = readPrice(line);
    const code = byName.get(plain(rest.replace(/جنيهات|جنيه|ج\.?\s*م\.?|\bEGP\b|\bLE\b|£/gi, " ")));
    if (price && code) rates[code] = price;
    // A heading ("المحافظة  السعر") has no price and no governorate's name: nothing was lost with it.
    else if (numbers > 0 || code) unread.push(raw.trim());
  }
  return { rates, unread };
}
