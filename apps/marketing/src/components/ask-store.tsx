"use client";
/* eslint-disable @next/next/no-img-element -- small marks, already sized and compressed. */

import { useId, useState } from "react";
import type { HomeCopy } from "@/content/home";
import { ASSISTANT_TASKS, type AssistantTask } from "@/content/home/types";
import type { Locale } from "@/i18n/config";
import { formatNumber, formatPrice } from "@/lib/format";
import { SAMPLE_MONTH, SAMPLE_OFFERS } from "@/lib/sample-store";
import { Good } from "./deal-parts";
import { Chart, Package, Tag, Template } from "./signs";

const SIGNS = { add: Package, price: Tag, page: Template, sales: Chart } as const;

type Copy = HomeCopy["assistant"];

/** What the request left in the store, drawn small under the answer. */
function Result({ task, drawn, locale }: { task: AssistantTask; drawn: Copy["drawn"]; locale: Locale }) {
  const price = (pounds: number) => <bdi>{formatPrice(pounds * 100, "EGP", locale)}</bdi>;
  const { cases, charger } = SAMPLE_OFFERS;
  if (task === "page")
    return (
      <div className="zm-ask__made">
        <small>{drawn.home}</small>
        <ol>
          {drawn.sections.map((name, i) => (
            <li key={name}>
              {name} {i === drawn.sections.length - 1 && <em>{drawn.draft}</em>}
            </li>
          ))}
        </ol>
      </div>
    );
  if (task === "sales")
    return (
      <dl className="zm-ask__made">
        {(
          [
            [drawn.orders, formatNumber(SAMPLE_MONTH.total.orders, locale)],
            [drawn.total, price(SAMPLE_MONTH.total.amount)],
            [drawn.profit, price(SAMPLE_MONTH.profit.amount)],
          ] as const
        ).map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    );
  const added = task === "add";
  return (
    <div className="zm-ask__made zm-ask__good">
      <Good name={added ? "case" : "charger"} />
      <p>
        {added ? drawn.case : drawn.charger}
        {added && <small>{drawn.colours}</small>}
        <span>
          <b>{price(added ? cases[0] : charger.now)}</b> {added ? <em>{drawn.draft}</em> : <s>{price(charger.before)}</s>}
        </span>
      </p>
    </div>
  );
}

/**
 * Four things to ask Claude or ChatGPT for, and the chat that does each: what
 * is written, the answer, and what it left in the store. Every chat is in the
 * HTML, one of them shown.
 */
export function AskStore({ copy, locale }: { copy: Copy; locale: Locale }) {
  const [at, setAt] = useState<AssistantTask>(ASSISTANT_TASKS[0]);
  const id = useId();
  return (
    <div className="zm-ask">
      <div className="zm-ask__pick" role="group" aria-label={copy.tasksLabel}>
        {ASSISTANT_TASKS.map((task) => {
          const Sign = SIGNS[task];
          return (
            <button key={task} type="button" aria-pressed={task === at} aria-controls={id} onClick={() => setAt(task)}>
              <span className="lz-sign">
                <Sign />
              </span>
              <span>
                <b>{copy.tasks[task].title}</b>
                <small>{copy.tasks[task].body}</small>
              </span>
            </button>
          );
        })}
      </div>

      <div className="zm-ask__chat">
        <p className="zm-ask__who">
          {["claude", "chatgpt"].map((mark) => (
            <img key={mark} src={`/integrations/${mark}.svg`} width={24} height={24} alt="" />
          ))}
          <small>{copy.exampleLabel}</small>
        </p>
        <div id={id} aria-live="polite">
          {ASSISTANT_TASKS.map((task) => (
            <div key={task} className="zm-ask__talk" hidden={task !== at}>
              <p className="zm-ask__said">{copy.tasks[task].ask}</p>
              <div className="zm-ask__reply">
                <p>{copy.tasks[task].reply}</p>
                <Result task={task} drawn={copy.drawn} locale={locale} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
