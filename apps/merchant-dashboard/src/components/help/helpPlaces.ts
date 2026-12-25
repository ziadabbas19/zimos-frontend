import type { AssistantAnswer } from "@store-builder/api-client";
import { textIn, say, type Locale } from "@/i18n/LocaleContext";
import { SEARCH_INDEX, isEntryShown, searchEntries, type SearchEntry, type SearchHit } from "@/lib/search/siteIndex";
import { foldText } from "./helpTopics";

/**
 * Any page, tab or setting of the dashboard asked for by its name: "فين
 * الدومين", "open the media library". It reads the list the search at the top
 * reads (lib/search/siteIndex.ts), so a page added there is known here at
 * once, with the line that says what it is for.
 */

/** The words around a place's name, which are in no name themselves. */
const AROUND = new Set(
  foldText(
    "فين اين الاقي الاقيه اجد افتح افتحلي وديني ودينا خدني روح عايز عاوز اريد محتاج ممكن ازاي كيف اوصل اروح ادخل اشوف اغير اعدل اضبط اظبط صفحه مكان بتاع بتاعت ل الي علي في من عن ايه يعني هو هي ده دي لو سمحت " +
      "where is are the a an open go to take me show find page of my i want can how do get what for in on please change edit set"
  ).split(" ")
);
const TAKE_ME = /^(?:(?:عايز|عاوز|ممكن|لو سمحت|please|can you|i want to) )*(?:افتح|افتحلي|وديني|خدني|روح|اوصل|اروح|open|go to|take me)(?: |$)/;

/** Whether the message asks to be taken somewhere: then the place answers before any explanation does. */
export const asksForPlace = (typed: string) => TAKE_ME.test(foldText(typed));

/** The places a message names, closest first: only those this member's role opens. */
export function matchPlaces(typed: string, role: string | null | undefined, permissions: readonly string[] | null | undefined, limit = 3): SearchHit[] {
  const words = foldText(typed)
    .split(" ")
    .filter((word) => word.length > 1 && !AROUND.has(word))
    // The letters Arabic joins to a name: للدومين, بالشحن.
    .map((word) => word.replace(/^(?:لل|بال|وال)(?=.{3})/, ""));
  if (words.length === 0) return [];
  const open = SEARCH_INDEX.filter((entry) => isEntryShown(entry, role, permissions));
  // Named by its title or its other names; a word met only in a description is no match.
  const named = (asked: string[]) => searchEntries(asked.join(" "), open).filter((hit) => hit.score >= 70);
  const hits = named(words);
  if (hits.length > 0 || words.length < 2) return hits.slice(0, limit);
  // One word too many for any name ("مكتبة الصور القديمة"): the closest without it, a little less sure.
  return words
    .flatMap((_, at) => named(words.filter((_word, i) => i !== at)))
    .map((hit) => ({ ...hit, score: hit.score - 20 }))
    .filter((hit, i, all) => all.findIndex((other) => other.entry === hit.entry) === i)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

/** What a place is, where it sits, and a button to it. */
export function placeAnswer(entry: SearchEntry, locale: Locale, openPage: string): AssistantAnswer {
  const path = [...entry.trail, entry.title].map((place) => textIn(place, locale));
  const where = path.length > 1 ? `📍 ${path.join(locale === "ar" ? " ← " : " → ")}` : "";
  return {
    text: [entry.description ? `**${textIn(entry.title, locale)}**: ${textIn(entry.description, locale)}` : say(locale, { en: "Found it 👌 **{en}**", ar: "وجدتها 👌 **{ar}**" }, { en: textIn(entry.title, locale), ar: entry.title.ar }), where].filter(Boolean).join("\n"),
    guide: null,
    links: [{ label: openPage, to: entry.to }],
    next: [],
    support: false,
  };
}
