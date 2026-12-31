"use client";
/* eslint-disable @next/next/no-img-element -- small marks, already sized and compressed. */

import { useId, useState } from "react";
import type { Dictionary } from "@/i18n/dictionary";
import { asset } from "@/lib/asset";
import { Keyed } from "./keyed";

/** From each tool to the mark between them: three down one side, three down the other, in the buttons' order. */
const LINES = [15, 45, 75].flatMap((y) => [`M22 ${y} C38 ${y} 36 45 50 45`, `M78 ${y} C62 ${y} 64 45 50 45`]);

/**
 * Six tools a store is joined to, around the ZIMOS mark and joined to it by a
 * line, opened one at a time: what each does for the store, with an example
 * in three steps. Every answer is in the HTML, one of them shown.
 */
export function ConnectTools({ copy }: { copy: Pick<Dictionary["connect"], "tools" | "toolsLabel" | "exampleLabel"> }) {
  const [at, setAt] = useState(0);
  const id = useId();

  return (
    <div className="zm-hub">
      <div className="zm-hub-pick" role="group" aria-label={copy.toolsLabel}>
        <svg viewBox="0 0 100 90" preserveAspectRatio="none" aria-hidden>
          {copy.tools.map((tool, i) => (
            <g key={tool.name} className={i === at ? "on" : undefined}>
              <path d={LINES[i]} />
              {/* Drawn anew each time its tool is chosen, so the light runs again. */}
              <path key={`${i === at}`} d={LINES[i]} />
            </g>
          ))}
        </svg>
        <img className="mark" src={asset("/brand/zimos-icon-180.webp")} width={72} height={72} alt="" loading="lazy" decoding="async" />
        {copy.tools.map((tool, i) => (
          <button key={tool.name} type="button" aria-pressed={i === at} aria-controls={id} onClick={() => setAt(i)}>
            <img src={asset(`/integrations/${tool.mark}`)} width={36} height={36} alt="" loading="lazy" decoding="async" />
            <bdi>{tool.name}</bdi>
          </button>
        ))}
      </div>
      <div className="zm-hub-say" id={id} aria-live="polite">
        {copy.tools.map((tool, i) => (
          <div key={tool.name} data-shown={i === at}>
            <h3>{tool.title}</h3>
            <p>
              <Keyed text={tool.body} />
            </p>
            <small>{copy.exampleLabel}</small>
            <ol>
              {tool.example.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </div>
  );
}
