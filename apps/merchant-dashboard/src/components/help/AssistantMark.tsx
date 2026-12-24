import { useId } from "react";
import { cn } from "@store-builder/ui";

/**
 * The help assistant's own face: a robot cut the way the ZIMOS mark is, its
 * head and screen slanted at the top left and the bottom right like the Z's two
 * ends, in the mark's blues. It is a character beside the logo, not the logo:
 * that one is only ever shown from its approved files (components/ZimosLogo).
 */
const ANTENNA =
  "M282.8 26.2A14 14 0 0 1 294.5 20L310.5 20A12.1 12.1 0 0 1 320.5 38.8L281.2 97.8A14 14 0 0 1 269.5 104L253.5 104A12.1 12.1 0 0 1 243.5 85.2Z";
const EAR_LEFT =
  "M2 241A24 24 0 0 1 26 217L42 217A24 24 0 0 1 66 241L66 323A24 24 0 0 1 42 347L26 347A24 24 0 0 1 2 323Z";
const EAR_RIGHT =
  "M446 225A24 24 0 0 1 470 201L486 201A24 24 0 0 1 510 225L510 307A24 24 0 0 1 486 331L470 331A24 24 0 0 1 446 307Z";
const HEAD =
  "M182.9 101.1A40 40 0 0 1 208.3 92L408 92A60 60 0 0 1 468 152L468 314.1A40 40 0 0 1 453.4 345L329.1 446.9A40 40 0 0 1 303.7 456L104 456A60 60 0 0 1 44 396L44 233.9A40 40 0 0 1 58.6 203Z";
const SCREEN =
  "M185.7 164.8A30 30 0 0 1 204.7 158L374 158A40 40 0 0 1 414 198L414 299.1A30 30 0 0 1 403 322.3L326.3 385.2A30 30 0 0 1 307.3 392L138 392A40 40 0 0 1 98 352L98 250.9A30 30 0 0 1 109 227.7Z";
const EYE =
  "M185.2 228.8A18 18 0 0 1 202.4 216L212.5 216A16.8 16.8 0 0 1 228.5 237.6L214.8 283.2A18 18 0 0 1 197.6 296L187.5 296A16.8 16.8 0 0 1 171.5 274.4Z";

/** For a white disc, as the mark sits on its app-icon tile: the same in Light and Dark. */
export function AssistantMark({ className }: { className?: string }) {
  // Unique per drawing: the button and the open chat each take their own gradients.
  const id = "am" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <svg
      viewBox="0 -18 512 512"
      aria-hidden
      focusable="false"
      data-slot="assistant-mark"
      className={cn("shrink-0", className)}
    >
      <defs>
        <linearGradient id={`${id}-head`} x1="0" y1=".2" x2="1" y2=".7">
          <stop offset="0" stopColor="#05b4ff" />
          <stop offset="1" stopColor="#0024ff" />
        </linearGradient>
        <linearGradient id={`${id}-deep`} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#00106e" />
          <stop offset=".55" stopColor="#0060f0" />
          <stop offset="1" stopColor="#05a0ff" />
        </linearGradient>
        <linearGradient id={`${id}-light`}>
          <stop offset="0" stopColor="#0050ff" />
          <stop offset="1" stopColor="#5fdcff" />
        </linearGradient>
        <linearGradient id={`${id}-screen`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0a1e6e" />
          <stop offset="1" stopColor="#020a3a" />
        </linearGradient>
        <linearGradient id={`${id}-eye`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c9f6ff" />
          <stop offset="1" stopColor="#4fdcff" />
        </linearGradient>
      </defs>
      <path d={ANTENNA} fill={`url(#${id}-deep)`} />
      <circle cx="308" cy="32" r="30" fill="#35c8ff" />
      <path d={EAR_LEFT} fill={`url(#${id}-deep)`} />
      <path d={EAR_RIGHT} fill={`url(#${id}-light)`} />
      <path d={HEAD} fill={`url(#${id}-head)`} />
      <path d={SCREEN} fill={`url(#${id}-screen)`} />
      <path d={EYE} fill={`url(#${id}-eye)`} />
      <path d={EYE} fill={`url(#${id}-eye)`} transform="translate(112)" />
      <path
        d="M222 334q34 24 68 0"
        fill="none"
        stroke="#5fe0ff"
        strokeWidth="18"
        strokeLinecap="round"
      />
    </svg>
  );
}
