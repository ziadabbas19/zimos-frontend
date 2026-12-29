/**
 * Which written answer a typed question means (components/helper.tsx). The
 * dashboard's assistant weighs his the same way (its help/helpMatch.ts): a
 * word tells more the fewer answers have it.
 */

/** Letters as people type them: one alef, one yeh, no marks, no signs. */
export function fold(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Words that say nothing about which answer is meant. */
const NOISE = new Set(
  fold(
    "how do does did i a an the to my me is are was be what where when can could would should of in on for and or with it this that you your if there have has want need please " +
      "ازاي عايز عاوز عايزه عاوزه محتاج اريد ممكن ينفع فين ايه اي يعني هو هي في من علي عن مع و او ده دي دا اللي ال انا انت لو اقدر استطيع يمكن يمكنني هل كيف ماذا اين عشان ليه طب يا بتاع بتاعي عندي عند كده دلوقتي ما لا لي"
  ).split(" ")
);

/** A word without the article and the letters Arabic joins to its front. */
const bare = (word: string) => {
  const cut = word.replace(/^[وف]?(?:[بك]?ال|لل)/, "");
  return cut.length >= 3 ? cut : word;
};

const tokens = (text: string) => [...new Set(fold(text).split(" ").filter((word) => word.length > 1 && !NOISE.has(word)).map(bare))];

/** The same word, or the same with another ending (منتج / منتجات, price / prices). */
function same(a: string, b: string): boolean {
  if (a === b) return true;
  const [short, long] = a.length < b.length ? [a, b] : [b, a];
  return short.length >= 4 && long.length - short.length <= 2 && long.startsWith(short);
}

const HELLO = /^(?:hi|hello|hey|السلام عليكم|سلام|اهلا|مرحبا|هاي|صباح|مساء)(?: |$)/;
const THANKS = /^(?:thanks|thank you|thx|شكرا|متشكر|تسلم)(?: |$)/;

/** What was typed, when it is only a greeting or a thank you. */
export function smallTalk(typed: string): "hello" | "thanks" | null {
  const said = fold(typed);
  if (said.split(" ").length > 4) return null;
  if (HELLO.test(said)) return "hello";
  return THANKS.test(said) ? "thanks" : null;
}

/** The place in `entries` (each one's own words) of the answer meant, or -1 when none is near enough. */
export function matchAnswer(typed: string, entries: readonly string[]): number {
  const asked = tokens(typed);
  if (asked.length === 0) return -1;
  const known = entries.map(tokens);
  const has = known.map((words) => asked.map((word) => words.some((other) => same(word, other))));
  const weights = asked.map((_, at) => {
    const having = has.filter((row) => row[at]).length;
    return having ? Math.log(1 + entries.length / having) : 1;
  });
  const all = weights.reduce((sum, weight) => sum + weight, 0);
  let best = -1;
  let most = 0;
  has.forEach((row, i) => {
    const score = row.reduce((sum, hit, at) => sum + (hit ? weights[at] : 0), 0) / all;
    if (score > most) [best, most] = [i, score];
  });
  return most >= 0.4 ? best : -1;
}
