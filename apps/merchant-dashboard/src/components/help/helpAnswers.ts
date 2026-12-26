import type { AssistantAnswer } from "@store-builder/api-client";
import { textIn, type Locale } from "@/i18n/LocaleContext";
import { matchHelp, type HelpMatch } from "./helpMatch";
import { asksForPlace, matchPlaces, placeAnswer } from "./helpPlaces";
import { replyAnswer, replyAsked } from "./helpReplies";
import { foldText, type HelpQuestion } from "./helpTopics";

/**
 * Which written answer a typed question gets: the short answers
 * (helpReplies.ts), the guides (helpTopics.ts) and the places of the
 * dashboard (helpPlaces.ts). A clear winner is answered; a close race is
 * offered as choices.
 */

export type Written =
  | { kind: "reply"; answer: AssistantAnswer }
  | { kind: "answer"; question: HelpQuestion }
  | { kind: "maybe"; questions: HelpQuestion[]; others: { label: string; answer: AssistantAnswer }[] }
  | { kind: "unknown" };

/** Who asks: their role and permissions hide the places they cannot open. */
export interface Asker {
  role?: string | null;
  permissions?: readonly string[] | null;
}

/** From here a match is an answer; under it, with nothing else as close, a choice to offer. */
const SURE = 0.62;
const AHEAD = 0.03;

const HOW = /(?:^| )(?:ازاي|كيف|how)(?: |$)/;
const WHERE = /(?:^| )(?:فين|اين|where)(?: |$)/;

/** The one of these answers a question clearly means, or null. */
function clearMatch([best, second]: HelpMatch[]): HelpMatch | null {
  return best && best.score >= SURE && best.score - (second?.score ?? 0) >= AHEAD ? best : null;
}

/** A short answer that fits the question better than any guide does: it is said at once, without asking the API. */
export function clearReply(text: string, locale: Locale, openPage: string, found?: HelpMatch[]): Extract<Written, { kind: "reply" }> | null {
  // One of our own questions, pressed under an answer.
  const asked = replyAsked(text);
  const best = asked ? null : clearMatch(found ?? matchHelp(text));
  const reply = asked ?? (best?.kind === "reply" ? best.reply : null);
  return reply && { kind: "reply", answer: replyAnswer(reply, locale, openPage) };
}

export function writtenAnswer(text: string, locale: Locale, openPage: string, asker: Asker = {}): Written {
  const places = matchPlaces(text, asker.role, asker.permissions);
  const place = (at: number): Written => ({ kind: "reply", answer: placeAnswer(places[at].entry, locale, openPage) });
  if (places.length > 0 && asksForPlace(text)) return place(0);

  // Weighed once: every answer is read for each word of the question.
  const found = matchHelp(text);
  const reply = clearReply(text, locale, openPage, found);
  if (reply) return reply;
  const clear = clearMatch(found);
  if (clear?.kind === "guide") return { kind: "answer", question: clear.question };
  // The exact name of a page, unless it is how to do something there that is asked, or an answer is as good.
  if (places.length > 0 && places[0].score >= 100 && !HOW.test(foldText(text)) && (WHERE.test(foldText(text)) || !found[0] || found[0].score < SURE)) return place(0);
  if (found.length === 0) return places.length > 0 ? place(0) : { kind: "unknown" };
  return {
    kind: "maybe",
    questions: found.flatMap((match) => (match.kind === "guide" ? [match.question] : [])),
    others: [
      ...found.flatMap((match) => (match.kind === "reply" ? [{ label: textIn(match.reply.question, locale), answer: replyAnswer(match.reply, locale, openPage) }] : [])),
      ...places.slice(0, 1).map(({ entry }) => ({ label: `📍 ${textIn(entry.title, locale)}`, answer: placeAnswer(entry, locale, openPage) })),
    ],
  };
}
