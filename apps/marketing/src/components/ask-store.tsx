"use client";
/* eslint-disable @next/next/no-img-element -- small marks, already sized and compressed. */

import { useId, useState } from "react";
import type { Locale } from "@/i18n/config";
import { ASSISTANT_TASKS, type AssistantTask, type Dictionary } from "@/i18n/dictionary";
import { asset } from "@/lib/asset";
import { fill, formatNumber, formatPrice } from "@/lib/format";
import { SAMPLE_MONTH, SAMPLE_OFFERS } from "@/lib/sample-store";
import { Icon3D, type Icon3DName } from "./icon-3d";

const SIGNS: Record<AssistantTask, Icon3DName> = { add: "package", price: "ticket", page: "palette", sales: "chart" };

type Copy = Dictionary["connect"]["assistant"];

/** What the request left in the store, drawn small under the answer. */
function Result({ task, drawn, locale }: { task: AssistantTask; drawn: Copy["drawn"]; locale: Locale }) {
  const price = (pounds: number) => <bdi>{formatPrice(pounds * 100, "EGP", locale)}</bdi>;
  if (task === "page")
    return (
      <div className="made">
        <small>{drawn.home}</small>
        <ol>
          {drawn.sections.map((name, i) => (
            <li key={name}>
              {name} {i === drawn.sections.length - 1 ? <em>{drawn.draft}</em> : null}
            </li>
          ))}
        </ol>
      </div>
    );
  if (task === "sales")
    return (
      <dl className="made">
        {(
          [
            [drawn.orders, formatNumber(SAMPLE_MONTH.orders, locale)],
            [drawn.total, price(SAMPLE_MONTH.total)],
            [drawn.profit, price(SAMPLE_MONTH.profit)],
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
    <div className="made made--good">
      <img src={asset(`/product/${added ? "case" : "charger"}.webp`)} width={added ? 213 : 279} height={400} alt="" loading="lazy" decoding="async" />
      <p>
        {added ? drawn.case : drawn.charger}
        {added ? <small>{drawn.colours}</small> : null}
        <span>
          <b>{price(added ? SAMPLE_OFFERS.case : SAMPLE_OFFERS.charger.now)}</b> {added ? <em>{drawn.draft}</em> : <s>{price(SAMPLE_OFFERS.charger.before)}</s>}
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
export function AskStore({ copy, exampleLabel, locale }: { copy: Copy; exampleLabel: string; locale: Locale }) {
  const [at, setAt] = useState<AssistantTask>(ASSISTANT_TASKS[0]);
  const id = useId();
  const money = (pounds: number) => formatPrice(pounds * 100, "EGP", locale);
  const figures = { case: money(SAMPLE_OFFERS.case), now: money(SAMPLE_OFFERS.charger.now), was: money(SAMPLE_OFFERS.charger.before) };

  return (
    <div className="zm-ask">
      <div className="zm-ask-pick" role="group" aria-label={copy.tasksLabel}>
        {ASSISTANT_TASKS.map((task) => (
          <button key={task} type="button" aria-pressed={task === at} aria-controls={id} onClick={() => setAt(task)}>
            <Icon3D name={SIGNS[task]} size={36} />
            <span>
              <b>{copy.tasks[task].title}</b>
              <small>{copy.tasks[task].body}</small>
            </span>
          </button>
        ))}
      </div>

      <div className="zm-ask-chat">
        <p className="who">
          {["claude", "chatgpt"].map((mark) => (
            <img key={mark} src={asset(`/integrations/${mark}.svg`)} width={24} height={24} alt="" loading="lazy" decoding="async" />
          ))}
          <small>{exampleLabel}</small>
        </p>
        <div id={id} className="talks" aria-live="polite">
          {ASSISTANT_TASKS.map((task) => (
            <div key={task} data-shown={task === at}>
              <p className="said">{fill(copy.tasks[task].ask, figures)}</p>
              <div className="reply">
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
