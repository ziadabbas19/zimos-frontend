import { useId } from "react";
import { cn } from "@store-builder/ui";

/**
 * The help assistant himself: a small robot in the ZIMOS mark's blues who
 * blinks. The mark is only hinted at: its folded strip on his head, its slant in
 * his arms and the light on his chest. He is a character beside the logo, not
 * the logo, which is only ever shown from its approved files (ZimosLogo).
 */
const CREST_FOLD =
  "M259.7 62.3A8 8 0 0 1 265.3 60L312.9 60A8 8 0 0 1 319 73.1L269.8 131.9A6 6 0 0 1 265.2 134L200.8 134A6 6 0 0 1 196.6 123.7Z";
const CREST_STRIP =
  "M208.7 19.5A18 18 0 0 1 221.6 14L334.5 14A16.8 16.8 0 0 1 346.6 42.4L323.3 66.5A18 18 0 0 1 310.4 72L197.5 72A16.8 16.8 0 0 1 185.4 43.6Z";
const EAR_START = "M62 206H70A36 36 0 0 1 106 242V274A36 36 0 0 1 70 310H62A36 36 0 0 1 26 274V242A36 36 0 0 1 62 206Z";
const EAR_END = "M442 206H450A36 36 0 0 1 486 242V274A36 36 0 0 1 450 310H442A36 36 0 0 1 406 274V242A36 36 0 0 1 442 206Z";
const ARM_DOWN =
  "M139.7 419.9A18 18 0 0 1 162 417.8L177.2 427.7A18 18 0 0 1 179.9 455.7L122.6 511.7A26 26 0 0 1 93.9 516.8L82.5 511.8A19.4 19.4 0 0 1 76.9 480Z";
const ARM_UP =
  "M343.3 450.9A16 16 0 0 1 345.3 430.7L433.8 342.2A26 26 0 0 1 462 336.5L473.5 341.2A20.1 20.1 0 0 1 480.9 373.2L387.5 476.8A18 18 0 0 1 359.2 474.7Z";
const BODY = "M208 380H304A62 62 0 0 1 366 442V458A62 62 0 0 1 304 520H208A62 62 0 0 1 146 458V442A62 62 0 0 1 208 380Z";
/** The light on his chest: one slanted strip. */
const CHEST_LIGHT =
  "M235.3 439.1A9 9 0 0 1 242.1 436L280.5 436A8.9 8.9 0 0 1 287.3 450.7L276.7 462.9A9 9 0 0 1 269.9 466L231.5 466A8.9 8.9 0 0 1 224.7 451.3Z";
const HEAD = "M194 112H318A128 128 0 0 1 446 240V270A128 128 0 0 1 318 398H194A128 128 0 0 1 66 270V240A128 128 0 0 1 194 112Z";
const SCREEN = "M196 168H316A84 84 0 0 1 400 252V262A84 84 0 0 1 316 346H196A84 84 0 0 1 112 262V252A84 84 0 0 1 196 168Z";
const EYE = "M203 206H203A25 25 0 0 1 228 231V261A25 25 0 0 1 203 286H203A25 25 0 0 1 178 261V231A25 25 0 0 1 203 206Z";
/** One part of him, on the white edge that keeps him clear of whatever is behind. */
function Part({ d, fill }: { d: string[]; fill: string[] }) {
  return (
    <>
      <path d={d.join("")} fill="#fff" stroke="#fff" strokeWidth="20" strokeLinejoin="round" />
      {d.map((path, index) => (
        <path key={path} d={path} fill={fill[index]} />
      ))}
    </>
  );
}

/**
 * Decorative: the button or the title beside him says who he is. `faceOnly` is
 * for a small place, where the arms and the chest would be too small to see.
 * Inside a `group`, he waves when it is pointed at.
 */
export function AssistantMark({ faceOnly = false, className }: { faceOnly?: boolean; className?: string }) {
  // Unique per drawing: the button and the open chat each take their own gradients.
  const id = "am" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const paint = (name: string) => `url(#${id}-${name})`;
  return (
    <svg
      viewBox={faceOnly ? "10 -8 492 422" : "0 -8 512 552"}
      aria-hidden
      focusable="false"
      data-slot="assistant-mark"
      className={cn("shrink-0", className)}
    >
      <defs>
        <linearGradient id={`${id}-head`} x1=".15" y1="0" x2=".85" y2="1">
          <stop offset="0" stopColor="#1fb6ff" />
          <stop offset=".5" stopColor="#0a6bff" />
          <stop offset="1" stopColor="#0024e6" />
        </linearGradient>
        <linearGradient id={`${id}-body`} x1=".1" y1="0" x2=".9" y2="1">
          <stop offset="0" stopColor="#0f86ff" />
          <stop offset="1" stopColor="#0020d0" />
        </linearGradient>
        <linearGradient id={`${id}-strip`} x1="0" y1=".2" x2="1" y2=".8">
          <stop offset="0" stopColor="#19bbff" />
          <stop offset="1" stopColor="#0030ff" />
        </linearGradient>
        <linearGradient id={`${id}-deep`} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#00127a" />
          <stop offset="1" stopColor="#0a62f0" />
        </linearGradient>
        <linearGradient id={`${id}-screen`} x1="0" y1="0" x2=".3" y2="1">
          <stop offset="0" stopColor="#020a38" />
          <stop offset="1" stopColor="#0b2f7d" />
        </linearGradient>
      </defs>
      <Part d={[CREST_FOLD, CREST_STRIP]} fill={[paint("deep"), paint("strip")]} />
      <Part d={[EAR_START]} fill={[paint("deep")]} />
      <Part d={[EAR_END]} fill={[paint("deep")]} />
      {!faceOnly && (
        <>
          <Part d={[ARM_DOWN]} fill={[paint("deep")]} />
          <g className="origin-[354px_467px] transition-transform duration-300 ease-[var(--ease-pop)] motion-safe:group-hover:rotate-[14deg]">
            <Part d={[ARM_UP]} fill={[paint("strip")]} />
          </g>
          <Part d={[BODY]} fill={[paint("body")]} />
          <path d={CHEST_LIGHT} fill="#5fe6ff" />
        </>
      )}
      <Part d={[HEAD]} fill={[paint("head")]} />
      <path d={SCREEN} fill={paint("screen")} />
      <path d="M152 222Q164 192 204 190" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="13" strokeLinecap="round" />
      <g className="zimos-assistant-eyes">
        {[0, 106].map((x) => (
          <g key={x} transform={`translate(${x})`}>
            <path d={EYE} fill="#5fe6ff" />
            <circle cx="211" cy="227" r="10" fill="#fff" />
          </g>
        ))}
      </g>
      <path d="M230 300q26 26 52 0" fill="none" stroke="#5fe6ff" strokeWidth="13" strokeLinecap="round" />
    </svg>
  );
}
