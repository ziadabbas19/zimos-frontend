import { useEffect, useRef, useState, type FormEvent } from "react";
import { useLocation } from "react-router-dom";
import { cn } from "@store-builder/ui";
import { IconArrowOut, IconClose, IconExpand, IconRobot, IconRotateBack, IconSend, IconSupport } from "@/components/icons";
import { useMediaQuery } from "@/components/report/useMediaQuery";
import { useLocale, useT, type Messages } from "@/i18n/LocaleContext";
import { useViewNavigate } from "@/lib/viewTransition";
import { HELP_QUESTIONS, HELP_TOPICS, matchQuestions, questionsForPage, type HelpQuestion, type HelpTopicId } from "./helpTopics";

const STRINGS = {
  en: {
    open: "Zimos assistant",
    openHint: "Questions about the dashboard, answered with a picture",
    title: "Zimos assistant",
    subtitle: "Answers right away, with a picture of the page",
    close: "Close the assistant",
    restart: "Start again",
    hello: "Hi! I'm the Zimos assistant. Choose a question, or write yours below.",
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
    notSure: "I'm not sure what you mean. Maybe one of these?",
    notFound: "I don't have an answer for this yet. The Zimos team can help you.",
    support: "Contact support",
    log: "The conversation with the assistant",
  },
  ar: {
    open: "مساعد زيموس",
    openHint: "أسئلة عن لوحة التحكم، والإجابة بصورة",
    title: "مساعد زيموس",
    subtitle: "بيرد على طول، وبيوريك مكانها بصورة",
    close: "إغلاق المساعد",
    restart: "ابدأ من الأول",
    hello: "أهلاً! أنا مساعد زيموس. اختار سؤال، أو اكتب سؤالك تحت.",
    onThisPage: "أسئلة عن الصفحة دي",
    topics: "أو اختار موضوع",
    topicIntro: "أسئلة عن {topic}:",
    otherQuestions: "أسئلة تانية",
    input: "اكتب سؤالك…",
    send: "إرسال",
    openPage: "افتح الصفحة",
    zoom: "كبّر الصورة",
    picture: "مكانها في الصفحة",
    closePicture: "إغلاق الصورة",
    notSure: "مش متأكد قصدك إيه. يمكن واحد من دول؟",
    notFound: "لسه ماعنديش إجابة للسؤال ده. فريق زيموس يقدر يساعدك.",
    support: "تواصل مع الدعم",
    log: "المحادثة مع المساعد",
  },
} satisfies Messages;

/** One line of the conversation. The assistant's lines are what it shows; the merchant's are what they asked. */
type Line =
  | { id: number; from: "me"; text: string }
  | { id: number; from: "bot"; kind: "hello" }
  | { id: number; from: "bot"; kind: "topic"; topic: HelpTopicId }
  | { id: number; from: "bot"; kind: "answer"; question: HelpQuestion }
  | { id: number; from: "bot"; kind: "maybe"; questions: HelpQuestion[] }
  | { id: number; from: "bot"; kind: "unknown" };

/** A line before it has its place in the conversation (each kind keeps its own fields). */
type NewLine = Line extends infer L ? (L extends Line ? Omit<L, "id"> : never) : never;

/** The editors fill the screen with their own panels: the assistant's button stays out of their way. */
function hiddenOn(pathname: string): boolean {
  return /\/edit$/.test(pathname) || /^\/funnels\/[^/]+/.test(pathname);
}

/**
 * The help assistant: a button in the corner of every dashboard page that
 * opens a conversation on the side. The merchant picks a question (those
 * about the page they are on first) or writes one; the answer is the steps,
 * a picture of the page with the button to press marked, and the page
 * itself. It answers from helpTopics.ts, so it needs no AI; what it cannot
 * answer goes to support.
 *
 * The panel does not cover the page on a computer: the merchant follows the
 * steps with it open. On a phone it fills the screen, and opening a page closes it.
 */
export function HelpChat() {
  const t = useT(STRINGS);
  const { locale } = useLocale();
  const { pathname } = useLocation();
  const navigate = useViewNavigate();
  const wide = useMediaQuery("(min-width: 48rem)");
  const [open, setOpen] = useState(false);
  const [lines, setLines] = useState<Line[]>(() => [{ id: 0, from: "bot", kind: "hello" }]);
  const [draft, setDraft] = useState("");
  const [picture, setPicture] = useState<HelpQuestion | null>(null);
  const nextId = useRef(1);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // The page the conversation started on: its questions are offered first.
  const [startedOn, setStartedOn] = useState(pathname);

  const say = (...next: NewLine[]) =>
    setLines((current) => [...current, ...next.map((line) => ({ ...line, id: nextId.current++ }) as Line)]);

  // The newest line in view.
  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTo({ top: log.scrollHeight, behavior: "smooth" });
  }, [lines, open]);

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
    const label = HELP_TOPICS.find((entry) => entry.id === topic)?.label[locale] ?? topic;
    say({ from: "me", text: label }, { from: "bot", kind: "topic", topic });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setDraft("");
    const found = matchQuestions(text, locale);
    const best = found[0];
    // A clear winner is answered; a close race is offered as choices.
    if (best && best.score >= 2 && (found.length === 1 || best.score - found[1].score >= 1)) {
      say({ from: "me", text }, { from: "bot", kind: "answer", question: best.question });
    } else if (found.length > 0) {
      say({ from: "me", text }, { from: "bot", kind: "maybe", questions: found.map((entry) => entry.question) });
    } else {
      say({ from: "me", text }, { from: "bot", kind: "unknown" });
    }
  }

  function go(to: string) {
    navigate(to);
    if (!wide) setOpen(false);
  }

  const shotOf = (question: HelpQuestion) => `/help/${locale}/${question.shot}.webp`;

  const choice = (question: HelpQuestion) => (
    <button
      key={question.id}
      type="button"
      onClick={() => ask(question)}
      className="w-full cursor-pointer rounded-xl bg-paper px-3 py-2 text-start text-[13px] font-medium text-primary ring-1 ring-line transition-colors hover:bg-primary-soft focus-visible:outline-2 focus-visible:outline-primary pointer-coarse:py-3"
    >
      {question.question[locale]}
    </button>
  );

  const bubble = "max-w-[92%] rounded-2xl rounded-ss-md bg-paper-sunken px-3.5 py-2.5 text-[13.5px] leading-relaxed text-ink";

  function botLine(line: Exclude<Line, { from: "me" }>) {
    switch (line.kind) {
      case "hello": {
        const here = questionsForPage(startedOn);
        return (
          <div className="space-y-3">
            <p className={bubble}>{t.hello}</p>
            {here.length > 0 && (
              <div className="space-y-1.5">
                <p className="px-1 text-xs font-semibold text-ink-soft">{t.onThisPage}</p>
                {here.map(choice)}
              </div>
            )}
            <div className="space-y-1.5">
              <p className="px-1 text-xs font-semibold text-ink-soft">{t.topics}</p>
              <div className="flex flex-wrap gap-1.5">
                {HELP_TOPICS.map((topic) => (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => chooseTopic(topic.id)}
                    className="cursor-pointer rounded-full bg-paper px-3 py-1.5 text-[13px] font-medium text-ink ring-1 ring-line transition-colors hover:bg-paper-sunken focus-visible:outline-2 focus-visible:outline-primary pointer-coarse:py-2.5"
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
        const label = HELP_TOPICS.find((entry) => entry.id === line.topic)?.label[locale] ?? "";
        return (
          <div className="space-y-1.5">
            <p className={bubble}>{t.topicIntro.replace("{topic}", label)}</p>
            {HELP_QUESTIONS.filter((question) => question.topic === line.topic).map(choice)}
          </div>
        );
      }
      case "answer": {
        const { question } = line;
        const more = HELP_QUESTIONS.filter((other) => other.topic === question.topic && other.id !== question.id).slice(0, 2);
        return (
          <div className="space-y-2" data-slot="help-answer">
            <div className={cn(bubble, "space-y-2.5")}>
              <p className="font-semibold">{question.question[locale]}</p>
              <ol className="list-decimal space-y-1 ps-5 marker:font-semibold marker:text-primary">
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
                <span className="absolute end-2 bottom-2 flex size-7 items-center justify-center rounded-full bg-paper/90 text-ink shadow-sm ring-1 ring-line transition-transform group-hover:scale-110">
                  <IconExpand className="size-3.5" aria-hidden />
                </span>
              </button>
              <button
                type="button"
                onClick={() => go(question.to)}
                className="flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-3 text-[13px] font-semibold text-primary-foreground transition-[filter,scale] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-[0.98] pointer-coarse:h-11"
              >
                {t.openPage}
                <IconArrowOut className="size-4 rtl:-scale-x-100" aria-hidden />
              </button>
            </div>
            {more.length > 0 && (
              <div className="space-y-1.5">
                <p className="px-1 text-xs font-semibold text-ink-soft">{t.otherQuestions}</p>
                {more.map(choice)}
              </div>
            )}
          </div>
        );
      }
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
            <button
              type="button"
              onClick={() => go("/support")}
              className="flex w-full cursor-pointer items-center gap-2 rounded-xl bg-paper px-3 py-2 text-start text-[13px] font-semibold text-primary ring-1 ring-line hover:bg-primary-soft focus-visible:outline-2 focus-visible:outline-primary pointer-coarse:py-3"
            >
              <IconSupport className="size-4" aria-hidden />
              {t.support}
            </button>
          </div>
        );
    }
  }

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={show}
          aria-label={t.open}
          title={t.openHint}
          data-slot="help-launcher"
          className="fixed end-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[36] flex size-13 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[var(--shadow-raised)] ring-4 ring-paper/70 transition-[scale,filter] duration-150 hover:scale-105 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-95 motion-reduce:transition-none md:bottom-6 md:end-6"
        >
          <IconRobot className="size-6" aria-hidden />
        </button>
      )}

      {open && (
        <aside
          role="dialog"
          aria-label={t.title}
          data-slot="help-chat"
          className="fixed inset-0 z-[60] flex flex-col bg-paper-raised md:inset-auto md:end-4 md:top-4 md:bottom-4 md:w-[24rem] md:rounded-[1.5rem] md:shadow-[var(--shadow-raised)] md:ring-1 md:ring-line"
        >
          <header className="flex items-center gap-3 border-b border-line px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] md:pt-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground" aria-hidden>
              <IconRobot className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-semibold text-ink">{t.title}</p>
              <p className="truncate text-xs text-ink-soft">{t.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={start}
              aria-label={t.restart}
              title={t.restart}
              className="flex size-9 cursor-pointer items-center justify-center rounded-full text-ink-soft hover:bg-paper-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-primary pointer-coarse:size-11"
            >
              <IconRotateBack className="size-[18px]" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t.close}
              title={t.close}
              className="flex size-9 cursor-pointer items-center justify-center rounded-full text-ink-soft hover:bg-paper-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-primary pointer-coarse:size-11"
            >
              <IconClose className="size-[18px]" aria-hidden />
            </button>
          </header>

          <div ref={logRef} role="log" aria-live="polite" aria-label={t.log} className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4">
            {lines.map((line) =>
              line.from === "me" ? (
                <div key={line.id} className="flex justify-end">
                  <p className="max-w-[85%] rounded-2xl rounded-se-md bg-primary px-3.5 py-2 text-[13.5px] text-primary-foreground">{line.text}</p>
                </div>
              ) : (
                <div key={line.id} className="flex items-start gap-2">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary" aria-hidden>
                    <IconRobot className="size-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">{botLine(line)}</div>
                </div>
              )
            )}
          </div>

          <form onSubmit={submit} className="flex items-center gap-2 border-t border-line px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:pb-3">
            <input
              ref={inputRef}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={t.input}
              aria-label={t.input}
              maxLength={200}
              className="h-10 min-w-0 flex-1 rounded-full bg-paper-sunken px-4 text-sm text-ink placeholder:text-ink-soft focus-visible:outline-2 focus-visible:outline-primary pointer-coarse:h-11"
            />
            <button
              type="submit"
              aria-label={t.send}
              title={t.send}
              disabled={!draft.trim()}
              className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary pointer-coarse:size-11"
            >
              <IconSend className="size-4 rtl:-scale-x-100" aria-hidden />
            </button>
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
