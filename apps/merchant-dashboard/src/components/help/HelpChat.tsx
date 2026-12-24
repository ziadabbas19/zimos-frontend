import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { useLocation } from "react-router-dom";
import { ApiError, askAssistant, type AssistantAnswer, type AssistantTurn, type Permission } from "@store-builder/api-client";
import { cn } from "@store-builder/ui";
import {
  IconArrowOut,
  IconChart,
  IconChecklist,
  IconClose,
  IconCollapse,
  IconExpand,
  IconOrders,
  IconProducts,
  IconRobot,
  IconRotateBack,
  IconSend,
  IconSupport,
} from "@/components/icons";
import { useMediaQuery } from "@/components/report/useMediaQuery";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useLocale, useT, type Messages } from "@/i18n/LocaleContext";
import { apiClient } from "@/lib/apiClient";
import { ASSISTANT_ENABLED } from "@/lib/features";
import { hasPermission } from "@/lib/permissions";
import { useViewNavigate } from "@/lib/viewTransition";
import { AnswerText } from "./AnswerText";
import { matchReplies, replyAnswer } from "./helpReplies";
import { HELP_QUESTIONS, HELP_TOPICS, matchQuestions, questionsForPage, type HelpQuestion, type HelpTopicId } from "./helpTopics";

const STRINGS = {
  en: {
    open: "Zimos assistant",
    openHint: "Questions about the dashboard, answered with a picture",
    openHintSmart: "Ask about your store or the dashboard",
    title: "Zimos assistant",
    subtitle: "Answers right away, with a picture of the page",
    subtitleSmart: "Knows the dashboard, and reads your store",
    close: "Close the assistant",
    larger: "Larger window",
    smaller: "Smaller window",
    restart: "Start again",
    hello: "Hi! I'm the Zimos assistant. Choose a question, or write yours below.",
    helloSmart: "What would you like to know?",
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
    notSure: "I'm not sure what you mean. Maybe one of these?",
    notFound: "I don't have an answer for this yet. The Zimos team can help you.",
    limit: "Today's questions about your store are used up; they come back tomorrow. The written answers are still here.",
    busy: "I can't answer this right now. Try again in a moment.",
    support: "Contact support",
    log: "The conversation with the assistant",
    askSales: "How are my sales this week compared with last week?",
    askOrders: "How many orders are waiting for confirmation?",
    askProducts: "Which products sell best this month?",
    askSetup: "What is my store still missing?",
  },
  ar: {
    open: "مساعد زيموس",
    openHint: "أسئلة عن لوحة التحكم، والإجابة بصورة",
    openHintSmart: "اسأل عن متجرك أو عن لوحة التحكم",
    title: "مساعد زيموس",
    subtitle: "يجيبك فورًا، مع صورة للصفحة",
    subtitleSmart: "يعرف لوحة التحكم، ويقرأ بيانات متجرك",
    close: "إغلاق المساعد",
    larger: "شباك أكبر",
    smaller: "شباك أصغر",
    restart: "ابدأ من الأول",
    hello: "أهلًا! أنا مساعد زيموس. اختر سؤالًا، أو اكتب سؤالك بالأسفل.",
    helloSmart: "ماذا تريد أن تعرف؟",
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
    notSure: "لم أفهم سؤالك تمامًا. هل تقصد أحد هذه؟",
    notFound: "لا أملك إجابة عن هذا السؤال بعد. يستطيع فريق زيموس مساعدتك.",
    limit: "انتهت أسئلة اليوم عن متجرك، وتعود غدًا. الإجابات المكتوبة ما زالت متاحة هنا.",
    busy: "لا أستطيع الإجابة الآن. حاول مرة أخرى بعد قليل.",
    support: "تواصل مع الدعم",
    log: "المحادثة مع المساعد",
    askSales: "كيف مبيعاتي هذا الأسبوع مقارنة بالأسبوع الماضي؟",
    askOrders: "كم طلبًا ينتظر التأكيد؟",
    askProducts: "ما أكثر المنتجات مبيعًا هذا الشهر؟",
    askSetup: "ما الذي ينقص متجري؟",
  },
} satisfies Messages;

/** One line of the conversation. The assistant's lines are what it shows; the merchant's are what they asked. */
type Line =
  | { id: number; from: "me"; text: string }
  | { id: number; from: "bot"; kind: "hello" }
  | { id: number; from: "bot"; kind: "topic"; topic: HelpTopicId }
  | { id: number; from: "bot"; kind: "answer"; question: HelpQuestion }
  | { id: number; from: "bot"; kind: "reply"; answer: AssistantAnswer }
  | { id: number; from: "bot"; kind: "note"; note: "limit" | "busy" }
  | { id: number; from: "bot"; kind: "maybe"; questions: HelpQuestion[] }
  | { id: number; from: "bot"; kind: "unknown" };

/** A line before it has its place in the conversation (each kind keeps its own fields). */
type NewLine<L = Line> = L extends Line ? Omit<L, "id"> : never;

/** What the API takes of the conversation (backend: assistantRoutes.js). */
const MAX_TURNS = 20;
const MAX_TURN_CHARS = 4000;
const MAX_QUESTION = 1000;

/** The editors fill the screen with their own panels: the assistant's button stays out of their way. */
function hiddenOn(pathname: string): boolean {
  return /\/edit$/.test(pathname) || /^\/funnels\/[^/]+/.test(pathname);
}

/**
 * A short answer of helpReplies.ts (what a word means, what to do when
 * something looks wrong, hello and thanks) that fits the question better than
 * any guide does: it is said at once, without asking the API. A word of
 * conversation needs less to be sure of than a question about the store.
 */
function clearReply(text: string, locale: "en" | "ar", openPage: string) {
  const [best, second] = matchReplies(text, locale, 2);
  if (!best) return null;
  const guide = matchQuestions(text, locale, 1)[0]?.score ?? 0;
  const sure = best.reply.topic === "chat" ? 1.4 : 2;
  if (best.score < sure || best.score - Math.max(guide, second?.score ?? 0) < 0.5) return null;
  return { from: "bot", kind: "reply", answer: replyAnswer(best.reply, locale, openPage) } as const;
}

/** The written answer a typed question gets: a clear winner is answered, a close race is offered as choices. */
function writtenAnswer(text: string, locale: "en" | "ar", openPage: string) {
  const reply = clearReply(text, locale, openPage);
  if (reply) return reply;
  const found = matchQuestions(text, locale);
  const best = found[0];
  if (!best) return { from: "bot", kind: "unknown" } as const;
  if (best.score >= 2 && (found.length === 1 || best.score - found[1].score >= 1)) return { from: "bot", kind: "answer", question: best.question } as const;
  return { from: "bot", kind: "maybe", questions: found.map((entry) => entry.question) } as const;
}

/**
 * The help assistant: a button in the corner of every dashboard page that
 * opens a conversation on the side. The merchant picks a question (those
 * about the page they are on first) or writes one. A question picked is
 * answered from helpTopics.ts: the steps, a picture of the page with the
 * button to press marked, and the page itself.
 *
 * A typed one goes to the API's assistant (ASSISTANT_ENABLED), which
 * understands it however it is written, remembers what was said and reads the
 * store with the member's own permissions. While that is off or cannot
 * answer, the written answers are matched to it; what neither answers goes to
 * support.
 *
 * The panel does not cover the page on a computer: the merchant follows the
 * steps with it open. On a phone it fills the screen, and opening a page closes it.
 */
export function HelpChat() {
  const t = useT(STRINGS);
  const { locale } = useLocale();
  const { currentWorkspace } = useWorkspace();
  const { pathname } = useLocation();
  const navigate = useViewNavigate();
  const wide = useMediaQuery("(min-width: 48rem)");
  const [open, setOpen] = useState(false);
  const [large, setLarge] = useState(false);
  const [lines, setLines] = useState<Line[]>(() => [{ id: 0, from: "bot", kind: "hello" }]);
  const [draft, setDraft] = useState("");
  const [picture, setPicture] = useState<HelpQuestion | null>(null);
  const [thinking, setThinking] = useState(false);
  const nextId = useRef(1);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const waiting = useRef<AbortController | null>(null);
  // The page the conversation started on: its questions are offered first.
  const [startedOn, setStartedOn] = useState(pathname);
  const workspaceId = currentWorkspace?.id;
  const smart = ASSISTANT_ENABLED && Boolean(workspaceId);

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
      else setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, picture]);

  if (hiddenOn(pathname) && !open) return null;

  function start() {
    waiting.current?.abort();
    waiting.current = null;
    setThinking(false);
    setStartedOn(pathname);
    setLines([{ id: nextId.current++, from: "bot", kind: "hello" }]);
    setDraft("");
  }

  function show() {
    if (lines.length === 1) setStartedOn(pathname);
    setOpen(true);
    window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 50);
  }

  function ask(question: HelpQuestion) {
    say({ from: "me", text: question.question[locale] }, { from: "bot", kind: "answer", question });
  }

  function chooseTopic(topic: HelpTopicId) {
    const name = HELP_TOPICS.find((entry) => entry.id === topic)?.label[locale] ?? topic;
    say({ from: "me", text: name }, { from: "bot", kind: "topic", topic });
  }

  /** The conversation as the API reads it: what was asked, and what was answered in words. */
  function saidSoFar(): AssistantTurn[] {
    const turns: AssistantTurn[] = [];
    for (const line of lines) {
      if (line.from === "me") turns.push({ from: "me", text: line.text });
      else if (line.kind === "reply") turns.push({ from: "bot", text: line.answer.text });
      else if (line.kind === "answer") turns.push({ from: "bot", text: line.question.steps[locale].join("\n") });
    }
    return turns.slice(-MAX_TURNS).map((turn) => ({ ...turn, text: turn.text.slice(0, MAX_TURN_CHARS) }));
  }

  async function submit(typed: string) {
    const text = typed.trim();
    if (!text || waiting.current) return;
    setDraft("");
    if (!smart || !workspaceId) {
      say({ from: "me", text }, writtenAnswer(text, locale, t.openPage));
      return;
    }
    const known = clearReply(text, locale, t.openPage);
    if (known) {
      say({ from: "me", text }, known);
      return;
    }
    const history = saidSoFar();
    const call = new AbortController();
    waiting.current = call;
    setThinking(true);
    say({ from: "me", text });
    try {
      const answer = await askAssistant(
        apiClient,
        workspaceId,
        { question: text, history, locale, page: /^\/[\w\-/]*$/.test(pathname) ? pathname : "/", guides: HELP_QUESTIONS.map((question) => question.id) },
        call.signal
      );
      if (!call.signal.aborted) say({ from: "bot", kind: "reply", answer });
    } catch (err) {
      if (call.signal.aborted) return;
      // A written answer that fits stands alone; otherwise say why the question itself was not answered.
      const written = writtenAnswer(text, locale, t.openPage);
      const note = err instanceof ApiError && err.code === "ASSISTANT_LIMIT" ? "limit" : "busy";
      if (written.kind === "answer" || written.kind === "reply") say(written);
      else if (written.kind === "maybe") say({ from: "bot", kind: "note", note }, written);
      else say({ from: "bot", kind: "note", note });
    } finally {
      if (waiting.current === call) {
        waiting.current = null;
        setThinking(false);
      }
    }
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
    if (!wide) setOpen(false);
  }

  const shotOf = (question: HelpQuestion) => `/help/${locale}/${question.shot}.webp`;

  const choiceClass =
    "w-full cursor-pointer rounded-xl bg-paper px-3.5 py-2.5 text-start text-sm font-medium text-ink ring-1 ring-line transition-colors hover:bg-primary-soft hover:text-primary focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-default disabled:opacity-60 pointer-coarse:py-3";
  const choice = (question: HelpQuestion) => (
    <button key={question.id} type="button" onClick={() => ask(question)} className={choiceClass}>
      {question.question[locale]}
    </button>
  );
  const label = (text: string) => <p className="px-1 text-xs font-semibold text-ink-soft">{text}</p>;
  const bubble = "w-fit max-w-full rounded-2xl rounded-ss-md bg-paper-sunken px-4 py-3 text-[15px] leading-relaxed text-ink";

  const guide = (question: HelpQuestion) => (
    <div className="space-y-3 rounded-2xl bg-paper p-3.5 text-sm leading-relaxed text-ink ring-1 ring-line">
      <p className="font-semibold">{question.question[locale]}</p>
      <ol className="list-decimal space-y-1.5 ps-5 marker:font-semibold marker:text-primary">
        {question.steps[locale].map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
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

  // Questions about the store itself, of what this member may see.
  const may = (permission: Permission) => hasPermission(currentWorkspace?.permissions, permission);
  const starters = [
    { text: t.askSales, icon: IconChart, on: may("analytics.view") },
    { text: t.askOrders, icon: IconOrders, on: may("orders.view") },
    { text: t.askProducts, icon: IconProducts, on: may("analytics.view") },
    { text: t.askSetup, icon: IconChecklist, on: true },
  ].filter((starter) => starter.on);

  function botLine(line: Exclude<Line, { from: "me" }>, last: boolean) {
    switch (line.kind) {
      case "hello": {
        const here = questionsForPage(startedOn);
        return (
          <div className="space-y-5">
            {smart ? <p className="pt-1 text-xl font-semibold text-ink">{t.helloSmart}</p> : <p className={bubble}>{t.hello}</p>}
            {smart && (
              <div className="grid grid-cols-2 gap-2">
                {starters.map(({ text, icon: Icon }) => (
                  <button
                    key={text}
                    type="button"
                    disabled={thinking}
                    onClick={() => void submit(text)}
                    className="flex cursor-pointer flex-col items-start gap-2.5 rounded-2xl bg-paper p-3.5 text-start text-sm font-medium text-ink ring-1 ring-line transition-colors hover:bg-primary-soft focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-default disabled:opacity-60"
                  >
                    <Icon className="size-5 text-primary" aria-hidden />
                    {text}
                  </button>
                ))}
              </div>
            )}
            {here.length > 0 && (
              <div className="space-y-1.5">
                {label(t.onThisPage)}
                {here.map(choice)}
              </div>
            )}
            <div className="space-y-2">
              {label(t.topics)}
              <div className="flex flex-wrap gap-1.5">
                {HELP_TOPICS.map((topic) => (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => chooseTopic(topic.id)}
                    className="cursor-pointer rounded-full bg-paper px-3.5 py-2 text-sm font-medium text-ink ring-1 ring-line transition-colors hover:bg-paper-sunken focus-visible:outline-2 focus-visible:outline-primary pointer-coarse:py-2.5"
                  >
                    {topic.label[locale]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        );
      }
      case "topic": {
        const name = HELP_TOPICS.find((entry) => entry.id === line.topic)?.label[locale] ?? "";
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
          </div>
        );
      case "unknown":
        return (
          <div className="space-y-1.5">
            <p className={bubble}>{t.notFound}</p>
            {supportButton}
          </div>
        );
    }
  }

  const headerButton =
    "flex size-9 cursor-pointer items-center justify-center rounded-full text-ink-soft hover:bg-paper-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-primary pointer-coarse:size-11";

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={show}
          aria-label={t.open}
          title={smart ? t.openHintSmart : t.openHint}
          data-slot="help-launcher"
          // Over a page's own action on a phone (PageActionBar), never on top of it.
          className="fixed end-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[36] flex size-12 md:size-14 max-md:[body:has([data-page-action])_&]:bottom-[calc(9rem+env(safe-area-inset-bottom))] cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[var(--shadow-raised)] ring-4 ring-paper/70 transition-[scale,filter] duration-150 hover:scale-105 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-95 motion-reduce:transition-none md:bottom-6 md:end-6"
        >
          <IconRobot className="size-7" aria-hidden />
        </button>
      )}

      {open && (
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
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground" aria-hidden>
              <IconRobot className="size-[22px]" />
            </span>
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
            <button type="button" onClick={() => setOpen(false)} aria-label={t.close} title={t.close} className={headerButton}>
              <IconClose className="size-[18px]" aria-hidden />
            </button>
          </header>

          <div ref={logRef} role="log" aria-live="polite" aria-label={t.log} className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-5">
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
              ) : (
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
          </div>

          <form onSubmit={onSubmit} className="border-t border-line px-4 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] md:pb-3.5">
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

          {picture && (
            <div
              role="dialog"
              aria-label={picture.question[locale]}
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
          )}
        </aside>
      )}
    </>
  );
}
