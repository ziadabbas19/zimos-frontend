import { readsDictionary, inLanguage, getIntlLocale } from "@/i18n/LocaleContext";
import { HELP_REPLIES, type HelpReply } from "./helpReplies";
import { HELP_QUESTIONS, foldText, type HelpQuestion } from "./helpTopics";

/**
 * Which written answers a typed question means: the guides (helpTopics.ts)
 * and the short answers (helpReplies.ts) in one list, so they are weighed
 * against each other. A word tells more the fewer answers have it: in "احذف
 * منتج" the word that decides is احذف, for half the answers speak of products.
 */

/** Words that say nothing about which answer is meant, and the ways a sentence starts in Egyptian Arabic. */
const NOISE = new Set(
  foldText(
    "how do i a an the to my me is are what where when can could should would of in on for and or with it this that i'm want need why does did please there have has be isn't won't don't doesn't not " +
      "ازاي ازاى اعمل عايز عاوز عايزه عاوزه محتاج محتاجه اريد ممكن ينفع فين ايه اي يعني هو هي في من على عن مع و او ده دي دا اللي ال انا انت لو بس اقدر استطيع هل كيف ماذا لماذا اين عشان علشان ليه طب طيب يا بتاع بتاعي بتاعتي بتاعت عندي عند كده دلوقتي حاجه لسه خالص ما لا"
  ).split(" ")
);

/** Words that say something is wrong, not what: they choose between answers about the same thing. */
const TROUBLE = new Set(foldText("مش شغال شغاله بيشتغل يشتغل راضي لا يعمل بايظ واقع working broken failed").split(" "));
const isTrouble = (text: string) => /(?:^| )(?:مش|لا يعمل|لا يفتح|لا ترفع|لا يسجل|بايظ|واقع|not working|isn t|doesn t|won t|broken|down)(?: |$)/.test(foldText(text));

/** Other words merchants use for what an answer calls something: each group is one meaning. */
const SAME = [
  "اوردر اوردرات طلب طلبات طلبيه طلبيات order orders",
  "منتج منتجات بضاعه صنف اصناف سلعه product products item items",
  "خصم خصومات تخفيض تخفيضات كوبون كوبونات برومو discount discounts coupon coupons promo",
  "شحن توصيل دليفري shipping delivery",
  "ثيم تيم قالب قوالب theme template",
  "دومين نطاق domain",
  "موظف موظفين فريق staff team employee",
  "مبيعات مبيعاتي بعت ارباح sales sold",
  "رصيد محفظه كريديت balance wallet credit",
  "مرتجع مرتجعات استرجاع ارجاع return returns refund",
  "احذف حذف امسح مسح اشيل شيل delete remove",
  "اغير غير تغيير اعدل عدل تعديل ابدل change edit",
  "اضيف اضافه ازود احط انشئ add create new",
  "متجر استور موقع سايت store site website shop",
  "فانل فانلز مسار مسارات لاندينج هبوط funnel funnels landing",
  "واتساب واتس وتساب whatsapp",
  "رسايل رسائل رساله مسجات message messages",
  "صوره صور pictures picture photos photo images image",
  "كارت بطاقه فيزا ماستركارد card visa",
].map((group) => group.split(" "));
/** Each of those words with all it can stand for: looked up once a word, not searched for at every pair. */
const MEANS = new Map<string, Set<string>>();
for (const group of SAME) for (const word of group) MEANS.set(word, new Set([...(MEANS.get(word) ?? []), ...group]));

/** A word without the article and the letters Arabic joins to its front: وبالاوردرات is اوردرات. */
const bare = (word: string) => {
  const cut = word.replace(/^[وف]?(?:[بك]?ال|لل)/, "");
  return cut.length >= 3 ? cut : word;
};

/** Whether two words are one letter apart: one changed, added or missing, or two swapped. */
export function oneSlip(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  if (a.length > b.length) return a.slice(i + 1) === b.slice(i);
  if (a.length < b.length) return a.slice(i) === b.slice(i + 1);
  return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
}

/**
 * How surely a typed word is one of these: 1 as written, a little less with
 * another ending (منتج / منتجات), for another word for it, or a slip of the hand.
 */
function hitIn(list: readonly string[], word: string): number {
  let best = 0;
  const means = MEANS.get(word);
  for (const other of list) {
    if (other === word) return 1;
    const [short, long] = other.length < word.length ? [other, word] : [word, other];
    if (short.length >= 3 && long.length - short.length <= 3 && long.startsWith(short) && long.length >= 4) best = Math.max(best, 0.95);
    else if (best < 0.9 && means?.has(other)) best = 0.9;
    else if (best < 0.7 && word.length >= 5 && other.length >= 5 && oneSlip(word, other)) best = 0.7;
  }
  return best;
}

/** What a sentence says, its empty words left out: "delete my store" is "delete store". */
const gist = (text: string) => ` ${foldText(text).split(" ").filter((word) => word.length > 1 && !NOISE.has(word)).join(" ")} `;

const tokens = (text: string) => [
  ...new Set(
    foldText(text)
      .split(" ")
      .filter((word) => word.length > 1 && !NOISE.has(word))
      .map(bare)
  ),
];

export type HelpMatch = ({ kind: "guide"; question: HelpQuestion } | { kind: "reply"; reply: HelpReply }) & {
  /** About 0 to 1: how much of the question it answers, how much of its own question was asked, and whether merchants say it in just these words. */
  score: number;
};

type Entry = ({ kind: "guide"; question: HelpQuestion } | { kind: "reply"; reply: HelpReply }) & { titles: string[][]; extra: string[]; phrases: string; trouble: boolean };
const entry = (source: HelpQuestion | HelpReply) => {
  const extra = tokens(source.words);
  const about = extra.filter((word) => !TROUBLE.has(word));
  const general = source.id === "something-broken";
  return { titles: [tokens(source.question.en), tokens(source.question.ar)], extra: general ? extra : about, phrases: gist(source.words), trouble: isTrouble(source.question.en) };
};
const ENTRIES: readonly Entry[] = [
  ...HELP_QUESTIONS.map((question) => ({ kind: "guide" as const, question, ...entry(question) })),
  ...HELP_REPLIES.map((reply) => ({ kind: "reply" as const, reply, ...entry(reply) })),
];

/** The answers' own questions in a language read from a dictionary, worked out once for each. */
let spoken: { locale: string; titles: string[][] } = { locale: "", titles: [] };
function translatedTitles(): string[][] {
  if (!readsDictionary()) return [];
  if (spoken.locale !== getIntlLocale()) {
    spoken = { locale: getIntlLocale(), titles: ENTRIES.map((found) => tokens(inLanguage(found.kind === "guide" ? found.question.question.en : found.reply.question.en))) };
  }
  return spoken.titles;
}

/** How much a word tells, from how many answers have it. */
const weigh = (having: number) => Math.log(1 + ENTRIES.length / (1 + having));
const heard = new Map<string, number>();
const weightOf = (word: string) => {
  const known = heard.get(word) ?? weigh(ENTRIES.filter(({ titles, extra }) => [...titles, extra].some((list) => hitIn(list, word) > 0)).length);
  heard.set(word, known);
  return known;
};

/** How much of an answer's own question was asked: "فيديو" left unsaid says more than "جديد" does. */
function named(title: string[], asked: string[]): number {
  const all = title.reduce((sum, word) => sum + weightOf(word), 0);
  return all === 0 ? 0 : title.reduce((sum, word) => sum + (hitIn(asked, word) > 0 ? weightOf(word) : 0), 0) / all;
}

/** The written answers a question most likely means, best first. */
export function matchHelp(typed: string, limit = 4): HelpMatch[] {
  const said = tokens(typed);
  const things = said.filter((word) => !TROUBLE.has(word));
  const asked = things.length > 0 ? things : said;
  if (asked.length === 0) return [];
  const trouble = isTrouble(typed);
  const phrase = gist(typed);
  const isPhrase = said.length > 1;
  const translated = translatedTitles();
  const hits = ENTRIES.map(({ titles, extra }, i) => asked.map((word) => Math.max(hitIn(translated[i] ?? [], word), hitIn(titles[0], word), hitIn(titles[1], word), 0.93 * hitIn(extra, word))));
  const weights = asked.map((_, at) => weigh(hits.filter((row) => row[at] > 0).length));
  const all = weights.reduce((sum, weight) => sum + weight, 0);
  return ENTRIES.map((found, i) => {
    const covered = hits[i].reduce((sum, hit, at) => sum + hit * weights[at], 0) / all;
    // An answer about something going wrong is not for a question that says nothing did, nor the other way round.
    const score = 0.8 * covered + 0.2 * Math.max(...[...found.titles, translated[i] ?? []].map((title) => named(title, asked))) - (covered > 0 && found.trouble !== trouble ? 0.1 : 0) + (isPhrase && found.phrases.includes(phrase) ? 0.1 : 0);
    return found.kind === "guide" ? { kind: found.kind, question: found.question, score } : { kind: found.kind, reply: found.reply, score };
  })
    .filter((found) => found.score >= 0.3)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
