import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@store-builder/ui";
import { IconClose, IconSoundOff, IconSoundOn, IconTrophy } from "@/components/icons";
import { overlayTarget } from "@/components/overlayRoot";
import { useMediaQuery } from "@/components/report/useMediaQuery";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { formatCount } from "@/lib/analytics";
import { AssistantMark } from "../AssistantMark";
import { readBest, readMuted, saveBest, saveMuted } from "./best";
import { lineAt, press, startCourse, step, type Course, type Happening } from "./course";
import { draw, drift, newScene, react } from "./scene";
import { gameSounds } from "./sounds";

const STRINGS = {
  en: {
    name: "Run, Zimo!",
    goal: "Pick up the orders, and jump over the returned parcels and the breaks in the line.",
    twice: "Press again in the air for a second jump.",
    start: "Press Space to start",
    startTouch: "Tap to start",
    again: "Press Space to play again",
    againTouch: "Tap to play again",
    paused: "Paused",
    resume: "Press Space to go on",
    resumeTouch: "Tap to go on",
    score: "Score",
    best: "Best",
    over: "Game over",
    record: "A new best! 🎉",
    mute: "Sound off",
    unmute: "Sound on",
    close: "Close the game",
  },
  ar: {
    name: "اجري يا زيمو",
    goal: "اجمع الطلبات، واقفز فوق المرتجعات والفراغات في الخط.",
    twice: "اضغط مرة أخرى في الهواء لقفزة ثانية.",
    start: "اضغط المسطرة للبدء",
    startTouch: "المس الشاشة للبدء",
    again: "اضغط المسطرة للعب مرة أخرى",
    againTouch: "المس الشاشة للعب مرة أخرى",
    paused: "توقّف مؤقت",
    resume: "اضغط المسطرة للمتابعة",
    resumeTouch: "المس الشاشة للمتابعة",
    score: "النقاط",
    best: "أعلى نتيجة",
    over: "انتهت الجولة",
    record: "رقم قياسي جديد! 🎉",
    mute: "إيقاف الصوت",
    unmute: "تشغيل الصوت",
    close: "إغلاق اللعبة",
  },
} satisfies Messages;

type Phase = "ready" | "playing" | "paused" | "over";

const STEP = 1 / 120;
/** The game's own units across and down at the least: a phone held upright still sees far enough ahead. */
const MIN_WIDTH = 520;
const MIN_HEIGHT = 560;
/** After a crash, a press that was meant for the jump does not start the next run. */
const HOLD_MS = 450;

/** Zimo himself, as a picture the canvas can take. */
function portrait(svg: SVGSVGElement): Promise<HTMLImageElement> {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.setAttribute("width", "256");
  copy.setAttribute("height", "276");
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  return new Promise((resolve, reject) => {
    image.onload = () => resolve(image);
    image.onerror = reject;
  });
}

/**
 * The assistant's game, in a window over the page, which stays in view behind it:
 * one button, the space bar or a touch, starts it, jumps, and starts it again. It stops by itself
 * when the tab is left. The rules are in course.ts and the drawing in scene.ts;
 * here they meet the screen, the keys and the best score. `onClose` is told the
 * best run of this sitting, for the assistant to have a word about.
 */
export function ZimoGame({ onClose }: { onClose: (score: number) => void }) {
  const t = useT(STRINGS);
  const touch = useMediaQuery("(pointer: coarse)");
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const mark = useRef<HTMLDivElement>(null);
  const counter = useRef<HTMLElement>(null);
  const [phase, setPhase] = useState<Phase>("ready");
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(readBest);
  const [record, setRecord] = useState(false);
  const [muted, setMuted] = useState(readMuted);
  const quiet = useRef(muted);
  const sitting = useRef(0);
  const close = useRef(() => {});
  useEffect(() => {
    quiet.current = muted;
    close.current = () => onClose(sitting.current);
  });

  const pressed = useRef(() => {});

  useEffect(() => {
    const box = stage.current;
    const board = canvas.current;
    const ctx = board?.getContext("2d");
    if (!box || !board || !ctx) return;
    const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const sounds = gameSounds();
    const scene = newScene(calm);
    let course: Course = startCourse();
    course.obstacles = [];
    course.goods = [];
    let now: Phase = "ready";
    let robot: HTMLImageElement | null = null;
    let frame = 0;
    let before = 0;
    let owed = 0;
    let ended = 0;
    let shown = -1;
    let scale = 1;
    let gone = false;

    const turn = (next: Phase) => {
      now = next;
      setPhase(next);
    };
    const happened = (what: Happening) => {
      react(scene, course, what);
      if (!quiet.current) sounds.play(what);
      if (what !== "crash") return;
      ended = performance.now();
      const old = readBest();
      const beaten = course.score > old;
      if (beaten) saveBest(course.score);
      sitting.current = Math.max(sitting.current, course.score);
      setScore(course.score);
      setBest(Math.max(old, course.score));
      setRecord(beaten);
      turn("over");
    };
    const fit = () => {
      const { clientWidth, clientHeight } = box;
      if (!clientWidth || !clientHeight) return;
      const dots = Math.min(2, window.devicePixelRatio || 1);
      board.width = Math.round(clientWidth * dots);
      board.height = Math.round(clientHeight * dots);
      const zoom = Math.min(clientWidth / MIN_WIDTH, clientHeight / MIN_HEIGHT, 1.5);
      scene.width = clientWidth / zoom;
      scene.height = clientHeight / zoom;
      scale = zoom * dots;
    };
    const paint = (time: number) => {
      frame = requestAnimationFrame(paint);
      // A frame that comes late is made up for, but never by more than a tenth of a second.
      const passed = Math.min(0.1, (time - before) / 1000);
      before = time;
      if (now !== "paused") {
        owed += passed;
        while (owed >= STEP) {
          owed -= STEP;
          if (now === "playing") step(course, STEP, happened);
          else if (now === "ready") {
            // Until it starts he strolls along an empty line.
            course.x += 190 * STEP;
            course.y = lineAt(course.x);
          }
        }
        drift(scene, course, passed);
      }
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      draw(ctx, scene, course, robot, time / 1000);
      if (counter.current && course.score !== shown) {
        shown = course.score;
        counter.current.textContent = formatCount(shown);
      }
    };

    pressed.current = () => {
      sounds.wake();
      if (now === "playing") press(course);
      else if (now === "paused") turn("playing");
      else if (now === "ready" || performance.now() - ended > HOLD_MS) {
        course = startCourse();
        scene.eye = lineAt(0);
        scene.trail = [];
        scene.sparks = [];
        owed = 0;
        turn("playing");
      }
    };
    const pause = () => {
      if (now === "playing") turn("paused");
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") pause();
    };
    // Heard before the dashboard's own shortcuts and the assistant's Escape, which must not act under the game.
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Tab") {
        // The page behind is covered: Tab goes round the game's own parts.
        const parts = [box, ...(root.current?.querySelectorAll<HTMLElement>("button") ?? [])];
        const at = parts.indexOf(document.activeElement as HTMLElement);
        event.preventDefault();
        parts[(at + (event.shiftKey ? parts.length - 1 : 1)) % parts.length]?.focus();
        return;
      }
      event.stopImmediatePropagation();
      if (event.key === "Escape") {
        event.preventDefault();
        close.current();
        return;
      }
      if (event.code !== "Space" && event.key !== "ArrowUp") return;
      // On the sound or the close button, the space bar presses that button.
      if (event.target instanceof HTMLButtonElement && root.current?.contains(event.target)) return;
      event.preventDefault();
      if (!event.repeat) pressed.current();
    };

    const svg = mark.current?.querySelector("svg");
    if (svg) portrait(svg).then((image) => !gone && (robot = image), () => undefined);
    fit();
    const sized = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(fit);
    sized?.observe(box);
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("blur", pause);
    document.addEventListener("visibilitychange", onVisibility);
    const opener = document.activeElement;
    box.focus({ preventScroll: true });
    before = performance.now();
    frame = requestAnimationFrame(paint);
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      sized?.disconnect();
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("blur", pause);
      document.removeEventListener("visibilitychange", onVisibility);
      sounds.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  const button =
    "flex size-11 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/15 transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white [&>svg]:size-5";
  const prompt = "mt-4 inline-flex min-h-11 items-center rounded-full bg-[#5fe6ff] px-6 text-base font-bold text-[#04122e] shadow-[0_0_36px_rgb(95_230_255/0.45)]";

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/45 p-3"
      data-slot="zimo-game-backdrop"
      onPointerDown={(event) => {
        // A press beside the window closes it, but not one that slips in the middle of a run.
        if (event.target === event.currentTarget && phase !== "playing") close.current();
      }}
    >
      <div
        ref={root}
        role="dialog"
        aria-modal="true"
        aria-label={t.name}
        data-slot="zimo-game"
        className="relative h-[min(33rem,78dvh)] w-full max-w-[52rem] overflow-hidden rounded-3xl bg-[#050617] text-white shadow-2xl ring-1 ring-white/15 select-none"
      >
        <div ref={mark} hidden>
          <AssistantMark />
        </div>
        <div
          ref={stage}
          tabIndex={0}
          role="application"
          aria-label={`${t.name}. ${t.goal}`}
          className="absolute inset-0 cursor-pointer touch-none outline-none"
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            event.preventDefault();
            event.currentTarget.focus({ preventScroll: true });
            pressed.current();
          }}
        >
          <canvas ref={canvas} aria-hidden className="block size-full" />
        </div>

        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-4 p-4 sm:p-5">
          <dl className={cn("flex items-end gap-6", phase === "ready" && "invisible")}>
            <div>
              <dt className="text-xs font-medium text-white/60">{t.score}</dt>
              <dd ref={counter} className="text-3xl leading-none font-bold tabular-nums" />
            </div>
            <div>
              <dt className="text-xs font-medium text-white/60">{t.best}</dt>
              <dd className="text-lg leading-tight font-semibold text-[#ffd24a] tabular-nums">{formatCount(best)}</dd>
            </div>
          </dl>
          <div className="pointer-events-auto flex gap-2">
            <button
              type="button"
              className={button}
              aria-label={muted ? t.unmute : t.mute}
              title={muted ? t.unmute : t.mute}
              onClick={() => {
                saveMuted(!muted);
                setMuted(!muted);
                // The space bar is the game's again.
                stage.current?.focus({ preventScroll: true });
              }}
            >
              {muted ? <IconSoundOff aria-hidden /> : <IconSoundOn aria-hidden />}
            </button>
            <button type="button" className={button} aria-label={t.close} title={t.close} onClick={() => close.current()}>
              <IconClose aria-hidden />
            </button>
          </div>
        </div>

        <div role="status" className="pointer-events-none absolute inset-x-0 top-[13%] flex flex-col items-center px-6 text-center">
          {phase === "ready" && (
            <>
              <p className="text-4xl leading-tight font-extrabold text-white [text-shadow:0_0_34px_rgb(31_182_255/0.8)] max-sm:text-3xl">{t.name}</p>
              <p className="mt-2 max-w-md text-[15px] leading-relaxed text-white/80">{t.goal}</p>
              <p className="mt-1 text-sm text-white/60">{t.twice}</p>
              <p className={prompt}>{touch ? t.startTouch : t.start}</p>
              {best > 0 && (
                <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-[#ffd24a]">
                  <IconTrophy aria-hidden className="size-4" />
                  {t.best}: <bdi className="tabular-nums">{formatCount(best)}</bdi>
                </p>
              )}
            </>
          )}
          {phase === "paused" && (
            <>
              <p className="text-4xl font-extrabold">{t.paused}</p>
              <p className={prompt}>{touch ? t.resumeTouch : t.resume}</p>
            </>
          )}
          {phase === "over" && (
            <>
              <p className={cn("text-lg font-semibold", record ? "text-[#ffd24a]" : "text-white/70")}>{record ? t.record : t.over}</p>
              <p className="mt-1 text-6xl leading-none font-extrabold tabular-nums [text-shadow:0_0_34px_rgb(31_182_255/0.8)]">{formatCount(score)}</p>
              <p className={prompt}>{touch ? t.againTouch : t.again}</p>
            </>
          )}
        </div>
      </div>
    </div>,
    overlayTarget()
  );
}
