/**
 * "Choose Colour": the page's own verb before an option's name. An option the
 * merchant named in the other script ("Choose الخيار") reads as neither
 * language, so the verb stands alone there; the option's own name is written
 * beside it anyway.
 */
const ARABIC = /[\u0621-\u064A]/;

export const isArabic = (text: string): boolean => ARABIC.test(text);

export function chooseWords(sentence: string, name: string, alone: string): string {
  return name && ARABIC.test(alone) === ARABIC.test(name) ? sentence : alone;
}
