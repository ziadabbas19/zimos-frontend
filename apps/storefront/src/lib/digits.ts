import { feminine } from "./feminine";
import type { MoneyFormat } from "./moneyFormat";

/**
 * The Arabic store's own copy with 1, 2, 3 in place of ١، ٢، ٣, for a store
 * that asks for it (dashboard → Languages → "1, 2, 3 in Arabic",
 * `shopperDisplay.digits`). The dictionaries stay one, as with lib/feminine:
 * what they say is turned on the way out, their functions for counts included.
 */
const SIGNS: Record<string, string> = { "٫": ".", "٬": ",", "٪": "%" };

export const latinText = (text: string) => text.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[٫٬٪]/g, (sign) => SIGNS[sign]);

const done = new WeakMap<object, object>();

function turn(value: unknown): unknown {
  if (typeof value === "string") return latinText(value);
  if (typeof value === "function") return (...args: unknown[]) => turn((value as (...a: unknown[]) => unknown)(...args));
  if (Array.isArray(value)) return value.map(turn);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, turn(inner)]));
  return value;
}

/** A set of words the way the store writes: its digits, and spoken to a woman when it asks for that. The very same object for a store that chose neither. Made once. */
export function withDigits<T extends object>(texts: T, format: MoneyFormat | null | undefined): T {
  const words = format?.addressee === "woman" ? feminine(texts) : texts;
  if (format?.digits !== "latin") return words;
  const known = done.get(words);
  if (known) return known as T;
  const out = turn(words) as T;
  done.set(words, out);
  return out;
}
