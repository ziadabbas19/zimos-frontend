"use client";
/* eslint-disable @next/next/no-img-element -- small marks, already sized and compressed. */

import { useId, useState } from "react";
import type { HomeCopy } from "@/content/home";
import { Keyed } from "./keyed";
import { PlanTag, type PlanNotes } from "./plan-tag";

/** From each tool to the mark between them: three down one side, three down the other, in the buttons' order. */
const LINES = [15, 45, 75].flatMap((y) => [`M22 ${y} C38 ${y} 36 45 50 45`, `M78 ${y} C62 ${y} 64 45 50 45`]);

/**
 * Six tools a store is joined to, around the mark and joined to it by a line,
 * opened one at a time: what each does for the store in a line,
 * with an example in three steps, for the eye to take in at a glance. Every answer is in the HTML, one of them shown.
 */
export function ConnectTools({ copy, notes }: { copy: HomeCopy["integrations"]; notes: PlanNotes }) {
  const [at, setAt] = useState(0);
  const id = useId();

  return (
    <div className="zm-tools">
      <div className="zm-tools__pick" role="group" aria-label={copy.toolsLabel}>
        <svg className="zm-tools__lines" viewBox="0 0 100 90" preserveAspectRatio="none" aria-hidden>
          {copy.tools.map((tool, i) => (
            <g key={tool.name} className={i === at ? "is-on" : undefined}>
              <path d={LINES[i]} />
              {/* Drawn anew each time its tool is chosen, so the light runs again. */}
              <path key={`${i === at}`} d={LINES[i]} />
            </g>
          ))}
        </svg>
        <img className="zm-tools__hub" src="/brand/zimos-icon-180.png" width={72} height={72} alt="" loading="lazy" />
        {copy.tools.map((tool, i) => (
          <button key={tool.name} type="button" aria-pressed={i === at} aria-controls={id} onClick={() => setAt(i)}>
            <img src={`/integrations/${tool.mark}`} width={22} height={22} alt="" />
            <bdi>{tool.name}</bdi>
          </button>
        ))}
      </div>
      <div className="zm-tools__answer" id={id} aria-live="polite">
        {copy.tools.map((tool, i) => (
          <div key={tool.name} hidden={i !== at}>
            <h3>
              {tool.title} <PlanTag plan={tool.plan} notes={notes} />
            </h3>
            <p>
              <Keyed text={tool.body} />
            </p>
            <div className="zm-tools__example">
              <small>{copy.exampleLabel}</small>
              <ol>
                {tool.example.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
