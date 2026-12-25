import { lazy, Suspense, useEffect, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import { ApiError, askAssistant, type AssistantTurn, type Permission } from "@store-builder/api-client";
import { Card, cn } from "@store-builder/ui";
import {
  IconArrowOut,
  IconChart,
  IconChecklist,
  IconClose,
  IconCollapse,
  IconExpand,
  IconOrders,
  IconPlay,
  IconProducts,
  IconRotateBack,
  IconSend,
  IconSupport,
} from "@/components/icons";
import { overlayTarget } from "@/components/overlayRoot";
import { useMediaQuery } from "@/components/report/useMediaQuery";
import { useAuth } from "@/context/AuthContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import { englishOf, useLocale, useT, textIn, type Messages } from "@/i18n/LocaleContext";
import { apiClient } from "@/lib/apiClient";
import { formatCount } from "@/lib/analytics";
import { ASSISTANT_ENABLED, HELP_GAME_ENABLED } from "@/lib/features";
import { hasPermission } from "@/lib/permissions";
import { useViewNavigate } from "@/lib/viewTransition";
import { AnswerText } from "./AnswerText";
import { AssistantMark } from "./AssistantMark";
import { readBest } from "./game/best";
import { clearReply, writtenAnswer, type Written } from "./helpAnswers";
import { factAsked, readFact, type Fact } from "./helpFacts";
import { hearSmallTalk } from "./helpSmallTalk";
import { HELP_QUESTIONS, HELP_TOPICS, questionsForPage, type HelpQuestion, type HelpTopicId } from "./helpTopics";

// Its own file: who never plays never loads it.
const ZimoGame = lazy(() => import("./game/ZimoGame").then((m) => ({ default: m.ZimoGame })));

const STRINGS = {
  en: {
    title: "Zimos assistant",
    subtitle: "Knows the dashboard, and your store's numbers",
    subtitleSmart: "Knows the dashboard, and reads your store",
    close: "Close the assistant",
    larger: "Larger window",
    smaller: "Smaller window",
    restart: "Start again",
    onThisPage: "Questions about this page",
    topics: "Or choose a topic",
    topicIntro: "Questions about {topic}:",
    otherQuestions: "Other questions",
    input: "Write your question…",
    send: "Send",
    openPage: "Open the page",
    zoom: "See the picture larger",
    picture: "Where it is on the page",
    closePicture: "Close the picture",
    thinking: "Looking…",
    notSure: "I think you mean one of these 👇",
    notFound: "This one is beyond me for now 😅 Say it in other words, choose a topic, or ask the Zimos team.",
    limit: "Today's questions about your store are used up; they come back tomorrow. The written answers are still here.",
    busy: "I can't answer this right now. Try again in a moment.",
    unread: "I couldn't read your store's numbers just now 🙏 Try again in a moment.",
    askJoke: "Another joke",
    askGame: "Play a quick game",
    gameName: "Run, Zimo!",
    gameInvite: "Need a break? One button, and off we go.",
    gameBest: "Your best: {n}",
    play: "Play",
    playedBest: "{n} points: your best yet! 🎉 Shall we beat it?",
    played: "{n} points, well played 👏 Your best is {best}. One more?",
    support: "Contact support",
    log: "The conversation with the assistant",
    askSales: "How are my sales this week compared with last week?",
    askOrders: "How many orders are waiting for confirmation?",
    askProducts: "Which products sell best this month?",
    askSetup: "What is my store still missing?",
    invite: "Ask me anything about your store, or pick a question.",
    more: "Show all questions",
    browse: "Questions by topic",
  },
  ar: {
    title: "مساعد زيموس",
    subtitle: "يعرف لوحة التحكم وأرقام متجرك",
    subtitleSmart: "يعرف لوحة التحكم، ويقرأ بيانات متجرك",
    close: "إغلاق المساعد",
    larger: "شباك أكبر",
    smaller: "شباك أصغر",
    restart: "ابدأ من الأول",
    onThisPage: "أسئلة عن هذه الصفحة",
    topics: "أو اختر موضوعًا",
    topicIntro: "أسئلة عن {topic}:",
    otherQuestions: "أسئلة أخرى",
    input: "اكتب سؤالك…",
    send: "إرسال",
    openPage: "افتح الصفحة",
    zoom: "كبّر الصورة",
    picture: "مكانها في الصفحة",
    closePicture: "إغلاق الصورة",
    thinking: "بدوّر…",
    notSure: "أظنك تقصد واحدًا من هذه 👇",
    notFound: "هذا السؤال أكبر مني حاليًا 😅 جرّب كلمات أخرى، أو اختر موضوعًا، أو اسأل فريق زيموس.",
    limit: "انتهت أسئلة اليوم عن متجرك، وتعود غدًا. الإجابات المكتوبة ما زالت متاحة هنا.",
    busy: "لا أستطيع الإجابة الآن. حاول مرة أخرى بعد قليل.",
    unread: "لم أستطع قراءة أرقام متجرك الآن 🙏 حاول مرة أخرى بعد قليل.",
    askJoke: "نكتة كمان",
    askGame: "العب لعبة سريعة",
    gameName: "اجري يا زيمو",
    gameInvite: "محتاج استراحة؟ زر واحد ونبدأ.",
    gameBest: "أعلى نتيجة لك: {n}",
    play: "العب",
    playedBest: "{n} نقطة، أعلى رقم ليك لحد دلوقتي! 🎉 نكسره؟",
    played: "{n} نقطة، لعب حلو 👏 أعلى رقم ليك {best}. دور كمان؟",
    support: "تواصل مع الدعم",
    log: "المحادثة مع المساعد",
    askSales: "كيف مبيعاتي هذا الأسبوع مقارنة بالأسبوع الماضي؟",
    askOrders: "كم طلبًا ينتظر التأكيد؟",
    askProducts: "ما أكثر المنتجات مبيعًا هذا الشهر؟",
    askSetup: "ما الذي ينقص متجري؟",
    invite: "اسألني عن أي شيء في متجرك، أو اختر سؤالًا.",
    more: "اعرض كل الأسئلة",
    browse: "أسئلة حسب الموضوع",
  },
} satisfies Messages;

/** One line of the conversation. The assistant's lines are what it shows; the merchant's are what they asked. */
type Line =
  | { id: number; from: "me"; text: string }
  | { id: number; from: "bot"; kind: "hello" }
  | { id: number; from: "bot"; kind: "topic"; topic: HelpTopicId }
  | { id: number; from: "bot"; kind: "game"; text: string }
  | { id: number; from: "bot"; kind: "note"; note: "limit" | "busy" | "unread" }
  | ({ id: number; from: "bot" } & Written);

/** A line before it has its place in the conversation (each kind keeps its own fields). */
type NewLine<L = Line> = L extends Line ? Omit<L, "id"> : never;

/** What the API takes of the conversation (backend: assistantRoutes.js). */
const MAX_TURNS = 20;
const MAX_TURN_CHARS = 4000;
const MAX_QUESTION = 1000;
/** Of a topic's questions, how many are laid out on the page before the rest are asked for. */
const SHELF = 6;

/** After these the talk rests: no question is offered under them. */
const RESTS = new Set(["thanks", "ok", "no", "bye", "good-night", "wait"]);

/**
 * The help assistant's conversation, opened by its button (HelpChat.tsx),
 * which loads this file and all its written answers at the first opening. It
 * stays mounted while closed, so the talk is still there. The merchant picks a question (those
 * about the page they are on first) or writes one. A question picked is
 * answered from helpTopics.ts: the steps, a picture of the page with the
 * button to press marked, and the page itself.
 *
 * A greeting is greeted back (helpSmallTalk.ts). A typed question goes to the
 * API's assistant (ASSISTANT_ENABLED), which understands it however it is
 * written, remembers what was said and reads the store with the member's own
 * permissions. While that is off or cannot answer, a question about the
 * store's numbers is read from its pages' own requests (helpFacts.ts), and
 * any other is matched to the written answers (helpAnswers.ts); what none of
 * them answers goes to support.
 *
 * The panel does not cover the page on a computer: the merchant follows the
 * steps with it open. On a phone it fills the screen, and opening a page closes it.
 * `inline` draws it as a part of the page it is on (HelpHome.tsx) instead: a
 * card with every topic's questions laid out until something is asked.
 */
export function HelpPanel({ open, inline = false, onClose }: { open: boolean; inline?: boolean; onClose: () => void }) {
  const t = useT(STRINGS);
  const { locale } = useLocale();
  const { currentWorkspace } = useWorkspace();
  const { user } = useAuth();
  const { pathname } = useLocation();
  const navigate = useViewNavigate();
  const wide = useMediaQuery("(min-width: 48rem)");
  const [large, setLarge] = useState(false);
  const [shelf, setShelf] = useState<HelpTopicId>(HELP_TOPICS[0].id);
  const [allOfShelf, setAllOfShelf] = useState(false);
  const [lines, setLines] = useState<Line[]>(() => [{ id: 0, from: "bot", kind: "hello" }]);
  const [draft, setDraft] = useState("");
  const [picture, setPicture] = useState<HelpQuestion | null>(null);
  const [thinking, setThinking] = useState(false);
  const [playing, setPlaying] = useState(false);
  const backFromGame = useRef(false);
  const nextId = useRef(1);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const waiting = useRef<AbortController | null>(null);
  // The question about the store asked last: "and yesterday?" is about it.
  const lastFact = useRef<Fact | null>(null);
  // The page the conversation started on: its questions are offered first.
  const [startedOn, setStartedOn] = useState(pathname);
  const workspaceId = currentWorkspace?.id;
  const smart = ASSISTANT_ENABLED && Boolean(workspaceId);
  const firstName = user?.fullName?.trim().split(/\s+/)[0] ?? "";

  const say = (...next: NewLine[]) =>
    setLines((current) => [...current, ...next.map((line) => ({ ...line, id: nextId.current++ }) as Line)]);

  // What was asked last, at the top, with its answer read from its start; the end of the conversation while both fit.
  useEffect(() => {
    const log = logRef.current;
    if (!log) return;
    const asked = log.querySelectorAll<HTMLElement>("[data-asked]");
    const last = asked[asked.length - 1];
    log.scrollTo({ top: last ? last.offsetTop - log.offsetTop - 12 : 0, behavior: "smooth" });
  }, [lines, open, thinking]);

  // Back from the game, what he says about it is in view, with the button to play again under the finger.
  useEffect(() => {
    if (!backFromGame.current) return;
    backFromGame.current = false;
    const cards = logRef.current?.querySelectorAll<HTMLElement>("[data-slot=help-game]");
    const last = cards?.[cards.length - 1];
    last?.scrollIntoView?.({ block: "center" });
    last?.focus({ preventScroll: true });
  }, [lines]);

  // The box grows with what is written in it, up to its max height.
  useEffect(() => {
    const box = inputRef.current;
    if (!box) return;
    box.style.height = "auto";
    if (box.scrollHeight > 0) box.style.height = `${box.scrollHeight}px`;
  }, [draft, open]);

  // Another store's numbers have no place in this one's conversation: it starts again with the store.
  useEffect(() => {
    const call = waiting;
    return () => {
      call.current?.abort();
      call.current = null;
      lastFact.current = null;
      setThinking(false);
      setLines([{ id: nextId.current++, from: "bot", kind: "hello" }]);
    };
  }, [workspaceId]);

  // Escape closes the picture first, then the assistant.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (picture) setPicture(null);
      else onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, picture, onClose]);

  // Opened with nothing said yet, it starts from the page it was opened on.
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (open && lines.length === 1) setStartedOn(pathname);
  }

  useEffect(() => {
    // On the page it is one part among others: the page opens at its top.
    if (!open || inline) return;
    const timer = window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 50);
    return () => window.clearTimeout(timer);
  }, [open, inline]);

  if (!open) return null;

  function start() {
    waiting.current?.abort();
    waiting.current = null;
    lastFact.current = null;
    setThinking(false);
    setStartedOn(pathname);
    setLines([{ id: nextId.current++, from: "bot", kind: "hello" }]);
    setDraft("");
  }

  function ask(question: HelpQuestion) {
    say({ from: "me", text: textIn(question.question, locale) }, { from: "bot", kind: "answer", question });
  }

  function chooseTopic(topic: HelpTopicId) {
    const name = textIn(HELP_TOPICS.find((entry) => entry.id === topic)?.label, locale) ?? topic;
    say({ from: "me", text: name }, { from: "bot", kind: "topic", topic });
  }

  /** The conversation as the API reads it: what was asked, and what was answered in words. */
  function saidSoFar(): AssistantTurn[] {
    const turns: AssistantTurn[] = [];
    for (const line of lines) {
      if (line.from === "me") turns.push({ from: "me", text: line.text });
      else if (line.kind === "reply") turns.push({ from: "bot", text: line.answer.text });
      else if (line.kind === "answer") turns.push({ from: "bot", text: textIn(line.question.steps, locale).join("\n") });
    }
    return turns.slice(-MAX_TURNS).map((turn) => ({ ...turn, text: turn.text.slice(0, MAX_TURN_CHARS) }));
  }

  /** The store's answer to a question about it. Rejects when it could not be read. */
  function factLine(fact: Fact, storeId: string, signal: AbortSignal): Promise<NewLine> {
    lastFact.current = fact;
    const store = { id: storeId, role: currentWorkspace?.role, permissions: currentWorkspace?.permissions };
    return readFact(fact, store, locale, t.openPage, signal).then((answer) => ({ from: "bot", kind: "reply", answer }));
  }

  /** Holds the box while `work` looks something up, and says what it found unless the talk was started again. */
  async function lookUp(work: (signal: AbortSignal) => Promise<NewLine[]>) {
    const call = new AbortController();
    waiting.current = call;
    setThinking(true);
    try {
      const found = await work(call.signal);
      if (!call.signal.aborted) say(...found);
    } finally {
      if (waiting.current === call) {
        waiting.current = null;
        setThinking(false);
      }
    }
  }

  async function submit(typed: string) {
    const text = typed.trim();
    if (!text || waiting.current) return;
    setDraft("");
    const turn = lines.filter((line) => line.from === "me").length;
    // A question of ours, pressed under an answer in another language, is known by the English it came from.
    const talk = hearSmallTalk(englishOf(text), locale, firstName, turn);
    if (talk.question === "" && talk.text) {
      if (talk.ids.includes("game")) {
        say({ from: "me", text }, { from: "bot", kind: "game", text: talk.text });
        return;
      }
      const game = HELP_GAME_ENABLED ? [t.askGame] : [];
      const next = talk.ids.some((id) => id === "joke" || id === "laugh") ? [t.askJoke, ...game] : HELP_GAME_ENABLED && talk.ids.some((id) => id === "tired" || id === "bored") ? game : talk.ids.some((id) => RESTS.has(id)) ? [] : starters.slice(0, 3).map((starter) => starter.text);
      say({ from: "me", text }, { from: "bot", kind: "reply", answer: { text: talk.text, guide: null, links: [], next, support: false } });
      return;
    }

    // What was asked, without its greeting. A greeting's own words can be the question too: "المتجر عامل ايه".
    const asked = talk.question;
    const wholeFact = factAsked(englishOf(text), lastFact.current);
    const fact = factAsked(asked, lastFact.current) ?? wholeFact;
    const greeted: NewLine[] = talk.text && !(wholeFact && !factAsked(asked, lastFact.current)) ? [{ from: "bot", kind: "reply", answer: { text: talk.text, guide: null, links: [], next: [], support: false } }] : [];
    const written = (): NewLine => ({ from: "bot", ...writtenAnswer(asked, locale, t.openPage, { role: currentWorkspace?.role, permissions: currentWorkspace?.permissions }) });

    if (!smart || !workspaceId) {
      if (!fact || !workspaceId) {
        say({ from: "me", text }, ...greeted, written());
        return;
      }
      say({ from: "me", text }, ...greeted);
      await lookUp((signal) => factLine(fact, workspaceId, signal).then((line) => [line], () => [{ from: "bot", kind: "note", note: "unread" }]));
      return;
    }

    const known = clearReply(asked, locale, t.openPage);
    if (known) {
      say({ from: "me", text }, ...greeted, { from: "bot", ...known });
      return;
    }
    const history = saidSoFar();
    say({ from: "me", text });
    await lookUp(async (signal) => {
      try {
        const answer = await askAssistant(
          apiClient,
          workspaceId,
          { question: text, history, locale, page: /^\/[\w\-/]*$/.test(pathname) ? pathname : "/", guides: HELP_QUESTIONS.map((question) => question.id) },
          signal
        );
        return [{ from: "bot", kind: "reply", answer }];
      } catch (err) {
        if (signal.aborted) return [];
        // The store's own numbers, or a written answer that fits, stand alone; otherwise say why the question itself was not answered.
        if (fact) {
          const line = await factLine(fact, workspaceId, signal).catch(() => null);
          if (line) return [line];
        }
        const line = written();
        const note: NewLine = { from: "bot", kind: "note", note: err instanceof ApiError && err.code === "ASSISTANT_LIMIT" ? "limit" : "busy" };
        if (line.from === "bot" && (line.kind === "answer" || line.kind === "reply")) return [line];
        return line.from === "bot" && line.kind === "maybe" ? [note, line] : [note];
      }
    });
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void submit(draft);
  }

  // Enter sends and Shift+Enter starts a line; an Enter that finishes a composed word does neither.
  function onKeyDown(event: ReactKeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    void submit(draft);
  }

  function go(to: string) {
    navigate(to);
    if (!wide) onClose();
  }

  const shotOf = (question: HelpQuestion) => `/help/${locale}/${question.shot}.webp`;

  const choiceClass =
    "w-full cursor-pointer rounded-xl bg-paper px-3.5 py-2.5 text-start text-sm font-medium text-ink ring-1 ring-line transition-colors hover:bg-primary-soft hover:text-primary focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-default disabled:opacity-60 pointer-coarse:py-3";
  const choice = (question: HelpQuestion) => (
    <button key={question.id} type="button" onClick={() => ask(question)} className={choiceClass}>
      {textIn(question.question, locale)}
    </button>
  );
  const label = (text: string) => <p className="px-1 text-xs font-semibold text-ink-soft">{text}</p>;
  const bubble = "w-fit max-w-full rounded-2xl rounded-ss-md bg-paper-sunken px-4 py-3 text-[15px] leading-relaxed text-ink";

  const guide = (question: HelpQuestion) => (
    <div className="space-y-3 rounded-2xl bg-paper p-3.5 text-sm leading-relaxed text-ink ring-1 ring-line">
      <p className="font-semibold">{textIn(question.question, locale)}</p>
      <ol className="list-decimal space-y-1.5 ps-5 marker:font-semibold marker:text-primary">
        {textIn(question.steps, locale).map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      {question.shot && (
        <button
          type="button"
          onClick={() => setPicture(question)}
          aria-label={t.zoom}
          title={t.zoom}
          className="group relative block w-full cursor-zoom-in overflow-hidden rounded-xl bg-paper ring-1 ring-line focus-visible:outline-2 focus-visible:outline-primary"
        >
          <img src={shotOf(question)} alt={t.picture} loading="lazy" width={1024} height={640} className="block aspect-[16/10] w-full object-cover object-top" />
          <span className="absolute end-2 bottom-2 flex size-8 items-center justify-center rounded-full bg-paper/90 text-ink shadow-sm ring-1 ring-line transition-transform group-hover:scale-110">
            <IconExpand className="size-4" aria-hidden />
          </span>
        </button>
      )}
      <button
        type="button"
        onClick={() => go(question.to)}
        className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground transition-[filter,scale] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-[0.98] pointer-coarse:h-11"
      >
        {t.openPage}
        <IconArrowOut className="size-4 rtl:-scale-x-100" aria-hidden />
      </button>
    </div>
  );

  const supportButton = (
    <button
      type="button"
      onClick={() => go("/support")}
      className="flex w-full cursor-pointer items-center gap-2 rounded-xl bg-paper px-3.5 py-2.5 text-start text-sm font-semibold text-primary ring-1 ring-line hover:bg-primary-soft focus-visible:outline-2 focus-visible:outline-primary pointer-coarse:py-3"
    >
      <IconSupport className="size-4" aria-hidden />
      {t.support}
    </button>
  );

  const topicChips = (
    <div className="flex flex-wrap gap-1.5">
      {HELP_TOPICS.map((topic) => (
        <button
          key={topic.id}
          type="button"
          onClick={() => chooseTopic(topic.id)}
          className="cursor-pointer rounded-full bg-paper px-3.5 py-2 text-sm font-medium text-ink ring-1 ring-line transition-colors hover:bg-paper-sunken focus-visible:outline-2 focus-visible:outline-primary pointer-coarse:py-2.5"
        >
          {textIn(topic.label, locale)}
        </button>
      ))}
    </div>
  );

  // Questions about the store itself, of what this member may see.
  const may = (permission: Permission) => hasPermission(currentWorkspace?.permissions, permission);
  const starters = [
    { text: t.askSales, icon: IconChart, on: may("analytics.view") },
    { text: t.askOrders, icon: IconOrders, on: may("orders.view") },
    { text: t.askProducts, icon: IconProducts, on: may("analytics.view") },
    { text: t.askSetup, icon: IconChecklist, on: true },
  ].filter((starter) => starter.on);

  const gameCard = HELP_GAME_ENABLED && (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      data-slot="help-game"
      className="flex w-full cursor-pointer items-center gap-3 rounded-2xl bg-[#070a22] p-3 text-start text-white transition-[filter] hover:brightness-125 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <AssistantMark className="h-12 w-auto" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">{t.gameName}</span>
        <span className="block text-[13px] text-white/70">{readBest() > 0 ? t.gameBest.replace("{n}", formatCount(readBest())) : t.gameInvite}</span>
      </span>
      <span className="flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#5fe6ff] px-4 text-sm font-bold text-[#04122e]">
        <IconPlay className="size-4" aria-hidden />
        {t.play}
      </span>
    </button>
  );

  /** Back from the game: a word about how it went, and the way back in. */
  function played(score: number) {
    setPlaying(false);
    if (score === 0) return;
    const best = readBest();
    backFromGame.current = true;
    say({ from: "bot", kind: "game", text: (score >= best ? t.playedBest : t.played).replace("{n}", formatCount(score)).replace("{best}", formatCount(best)) });
  }
  const game = playing && (
    <Suspense fallback={null}>
      <ZimoGame onClose={played} />
    </Suspense>
  );

  const starterCards = workspaceId && (
    <div className={cn("grid grid-cols-2 gap-2", inline && "gap-3 lg:grid-cols-4 max-sm:gap-2")}>
      {starters.map(({ text, icon: Icon }) => (
        <button
          key={text}
          type="button"
          disabled={thinking}
          onClick={() => void submit(text)}
          className="flex cursor-pointer flex-col items-start gap-2.5 rounded-2xl bg-paper p-3.5 text-start text-sm font-medium text-ink ring-1 ring-line transition-colors hover:bg-primary-soft focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-default disabled:opacity-60"
        >
          <Icon className="size-5 text-ink-soft" aria-hidden />
          {text}
        </button>
      ))}
    </div>
  );

  function botLine(line: Exclude<Line, { from: "me" }>, last: boolean) {
    switch (line.kind) {
      case "hello": {
        const here = questionsForPage(startedOn);
        return (
          <div className="space-y-5">
            {starterCards}
            {here.length > 0 && (
              <div className="space-y-1.5">
                {label(t.onThisPage)}
                {here.map(choice)}
              </div>
            )}
            <div className="space-y-2">
              {label(t.topics)}
              {topicChips}
            </div>
            {last && gameCard}
          </div>
        );
      }
      case "game":
        return (
          <div className="space-y-2.5" data-slot="help-reply">
            <p className={bubble}>{line.text}</p>
            {/* One way in at a time: further up the talk it would only repeat itself. */}
            {last && gameCard}
          </div>
        );
      case "topic": {
        const name = textIn(HELP_TOPICS.find((entry) => entry.id === line.topic)?.label, locale) ?? "";
        return (
          <div className="space-y-1.5">
            <p className={bubble}>{t.topicIntro.replace("{topic}", name)}</p>
            {HELP_QUESTIONS.filter((question) => question.topic === line.topic).map(choice)}
          </div>
        );
      }
      case "answer": {
        const { question } = line;
        const more = HELP_QUESTIONS.filter((other) => other.topic === question.topic && other.id !== question.id).slice(0, 2);
        return (
          <div className="space-y-2.5" data-slot="help-answer">
            {guide(question)}
            {last && more.length > 0 && (
              <div className="space-y-1.5">
                {label(t.otherQuestions)}
                {more.map(choice)}
              </div>
            )}
          </div>
        );
      }
      case "reply": {
        const { answer } = line;
        const shown = answer.guide ? HELP_QUESTIONS.find((question) => question.id === answer.guide) : undefined;
        return (
          <div className="space-y-2.5" data-slot="help-reply">
            <div className={bubble}>
              <AnswerText text={answer.text} />
            </div>
            {shown && guide(shown)}
            {answer.links.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {answer.links.map((link) => (
                  <button
                    key={link.to}
                    type="button"
                    onClick={() => go(link.to)}
                    className="flex h-9 cursor-pointer items-center gap-2 rounded-full bg-primary-soft px-4 text-sm font-semibold text-primary transition-[filter] hover:brightness-95 focus-visible:outline-2 focus-visible:outline-primary pointer-coarse:h-11"
                  >
                    {link.label}
                    <IconArrowOut className="size-4 rtl:-scale-x-100" aria-hidden />
                  </button>
                ))}
              </div>
            )}
            {answer.support && supportButton}
            {last && answer.next.length > 0 && (
              <div className="space-y-1.5">
                {answer.next.map((text) => (
                  <button key={text} type="button" onClick={() => void submit(text)} className={choiceClass}>
                    {text}
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      }
      case "note":
        return <p className={bubble}>{t[line.note]}</p>;
      case "maybe":
        return (
          <div className="space-y-1.5">
            <p className={bubble}>{t.notSure}</p>
            {line.questions.map(choice)}
            {line.others.map((other) => (
              <button
                key={other.label}
                type="button"
                onClick={() => say({ from: "me", text: other.label }, { from: "bot", kind: "reply", answer: other.answer })}
                className={choiceClass}
              >
                {other.label}
              </button>
            ))}
          </div>
        );
      case "unknown":
        return (
          <div className="space-y-2.5">
            <p className={bubble}>{t.notFound}</p>
            {topicChips}
            {supportButton}
          </div>
        );
    }
  }

  const headerButton =
    "flex size-9 cursor-pointer items-center justify-center rounded-full text-ink-soft hover:bg-paper-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-primary pointer-coarse:size-11";

  const talk = (
    <>
      {lines.map((line, index) =>
        line.from === "me" ? (
          <div key={line.id} data-asked className="flex justify-end">
            <p
              dir="auto"
              className="max-w-[85%] rounded-2xl rounded-se-md bg-primary px-4 py-2.5 text-[15px] leading-relaxed break-words whitespace-pre-wrap text-primary-foreground"
            >
              {line.text}
            </p>
          </div>
        ) : inline && line.kind === "hello" ? null : (
          <div key={line.id}>{botLine(line, index === lines.length - 1)}</div>
        )
      )}
      {thinking && (
        <div className={cn(bubble, "flex items-center gap-2.5 text-ink-soft")} data-slot="help-thinking">
          <span className="flex gap-1" aria-hidden>
            {[0, 150, 300].map((delay) => (
              <span key={delay} className="size-1.5 animate-bounce rounded-full bg-primary motion-reduce:animate-none" style={{ animationDelay: `${delay}ms` }} />
            ))}
          </span>
          {t.thinking}
        </div>
      )}
    </>
  );

  const box = (
    <form onSubmit={onSubmit} className={inline ? "px-5 py-4 max-sm:px-4" : "border-t border-line px-4 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] md:pb-3.5"}>
      <div className="flex items-end gap-2 rounded-[1.5rem] bg-paper-sunken p-1.5 ps-4 focus-within:outline-2 focus-within:outline-primary">
        <textarea
          ref={inputRef}
          rows={1}
          dir={draft ? "auto" : undefined}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder={t.input}
          aria-label={t.input}
          maxLength={MAX_QUESTION}
          className="max-h-36 min-h-10 min-w-0 flex-1 resize-none bg-transparent py-2 text-[15px] leading-6 text-ink outline-none placeholder:text-ink-soft max-md:text-base"
        />
        <button
          type="submit"
          aria-label={t.send}
          title={t.send}
          disabled={!draft.trim() || thinking}
          className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-40 pointer-coarse:size-11"
        >
          <IconSend className="size-4 rtl:-scale-x-100" aria-hidden />
        </button>
      </div>
    </form>
  );

  const zoomed = picture && (
      <div
        role="dialog"
        aria-label={textIn(picture.question, locale)}
        className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4"
        onClick={() => setPicture(null)}
      >
        <img src={shotOf(picture)} alt={t.picture} className="max-h-full max-w-full rounded-xl shadow-2xl" />
        <button
          type="button"
          onClick={() => setPicture(null)}
          aria-label={t.closePicture}
          className="absolute end-4 top-4 flex size-10 cursor-pointer items-center justify-center rounded-full bg-paper text-ink shadow focus-visible:outline-2 focus-visible:outline-primary"
        >
          <IconClose className="size-5" aria-hidden />
        </button>
      </div>
    );

  if (inline) {
    const talking = thinking || lines.length > 1;
    const onShelf = HELP_QUESTIONS.filter((question) => question.topic === shelf);
    return (
      <Card role="region" aria-label={t.title} data-slot="help-chat" className="min-w-0 gap-0 p-0">
        <div className="flex items-center gap-4 px-5 pt-5 max-sm:gap-3 max-sm:px-4 max-sm:pt-4">
          <AssistantMark className="h-24 w-auto max-sm:h-16" />
          <div className="min-w-0 flex-1">
            <h2 className="text-2xl leading-snug font-semibold text-ink max-sm:text-lg">{t.invite}</h2>
          </div>
          {talking && (
            <button type="button" onClick={start} aria-label={t.restart} title={t.restart} className={headerButton}>
              <IconRotateBack className="size-[18px]" aria-hidden />
            </button>
          )}
        </div>
        {talking && (
          <div ref={logRef} role="log" aria-live="polite" aria-label={t.log} className="mt-4 max-h-[36rem] overflow-y-auto border-t border-line px-5 py-5 max-sm:px-4">
            <div className="mx-auto max-w-3xl space-y-5">{talk}</div>
          </div>
        )}
        {box}
        {!talking && (
          <div className="space-y-6 px-5 pb-5 max-sm:px-4 max-sm:pb-4">
            {starterCards}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-ink">{t.browse}</h3>
              <div className="flex flex-wrap gap-1.5">
                {HELP_TOPICS.map((topic) => (
                  <button
                    key={topic.id}
                    type="button"
                    aria-pressed={topic.id === shelf}
                    onClick={() => {
                      setShelf(topic.id);
                      setAllOfShelf(false);
                    }}
                    className={cn(
                      "cursor-pointer rounded-full px-3.5 py-2 text-sm font-medium ring-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary pointer-coarse:py-2.5",
                      topic.id === shelf ? "bg-primary-soft text-primary ring-primary/30" : "bg-paper text-ink ring-line hover:bg-paper-sunken"
                    )}
                  >
                    {textIn(topic.label, locale)}
                  </button>
                ))}
              </div>
              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{(allOfShelf ? onShelf : onShelf.slice(0, SHELF)).map(choice)}</div>
              {!allOfShelf && onShelf.length > SHELF && (
                <button
                  type="button"
                  onClick={() => setAllOfShelf(true)}
                  className="cursor-pointer rounded text-sm font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary pointer-coarse:py-2.5"
                >
                  {t.more}
                </button>
              )}
            </div>
            {gameCard}
          </div>
        )}
        {game}
        {/* Out of the card, which would hold it inside itself. */}
        {zoomed && createPortal(zoomed, overlayTarget())}
      </Card>
    );
  }

  return (
    <aside
      role="dialog"
      aria-label={t.title}
      data-slot="help-chat"
      className={cn(
        "fixed inset-0 z-[60] flex flex-col bg-paper-raised motion-reduce:transition-none md:inset-auto md:end-4 md:top-4 md:bottom-4 md:max-w-[calc(100vw-2rem)] md:rounded-[1.5rem] md:shadow-[var(--shadow-raised)] md:ring-1 md:ring-line md:transition-[width] md:duration-200",
        large ? "md:w-[46rem]" : "md:w-[30rem]"
      )}
    >
      <header className="flex items-center gap-3 border-b border-line px-5 py-4 pt-[max(1rem,env(safe-area-inset-top))] md:pt-4">
        <AssistantMark faceOnly className="h-11 w-auto" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-semibold text-ink">{t.title}</p>
          <p className="truncate text-[13px] text-ink-soft">{smart ? t.subtitleSmart : t.subtitle}</p>
        </div>
        <button type="button" onClick={start} aria-label={t.restart} title={t.restart} className={headerButton}>
          <IconRotateBack className="size-[18px]" aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => setLarge((now) => !now)}
          aria-label={large ? t.smaller : t.larger}
          title={large ? t.smaller : t.larger}
          className={cn(headerButton, "max-md:hidden")}
        >
          {large ? <IconCollapse className="size-[18px]" aria-hidden /> : <IconExpand className="size-[18px]" aria-hidden />}
        </button>
        <button type="button" onClick={onClose} aria-label={t.close} title={t.close} className={headerButton}>
          <IconClose className="size-[18px]" aria-hidden />
        </button>
      </header>

      <div ref={logRef} role="log" aria-live="polite" aria-label={t.log} className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-5">
        {talk}
      </div>

      {box}

      {game}
      {zoomed}
    </aside>
  );
}
