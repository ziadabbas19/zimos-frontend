"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { getHome } from "@/content/home";
import { FAQ_WORDS, HELPER_TOPICS, HELPER_WORDS, TOPIC_WORDS } from "@/content/helper";
import type { Question } from "@/content/home";
import { useI18n } from "@/i18n/provider";
import { matchAnswer, smallTalk } from "@/lib/helper-match";
import { Arrow, X } from "./icons";

interface Said {
  from: "me" | "helper";
  text: string;
  link?: Question["link"];
}

/** How many questions are offered at once: the rest are found by typing. */
const OFFERED = 4;

/** The assistant's window (helper.tsx): what was said, the questions to pick from, and a line to type one. */
export function HelperPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { locale } = useI18n();
  const words = HELPER_WORDS[locale];
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const [typed, setTyped] = useState("");
  const [said, setSaid] = useState<Said[]>([{ from: "helper", text: words.hello }]);

  const answers = useMemo(() => [...HELPER_TOPICS[locale], ...getHome(locale).faq.items], [locale]);
  const entries = useMemo(() => answers.map((a, i) => `${a.question} ${[...TOPIC_WORDS, ...FAQ_WORDS][i] ?? ""}`), [answers]);
  const left = answers.filter((a) => !said.some((line) => line.from === "me" && line.text === a.question)).slice(0, OFFERED);

  // The window itself takes the focus, not its line to type in: a phone's keyboard would cover the questions.
  useEffect(() => {
    if (open) panel.current?.focus();
  }, [open]);

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [said, open]);

  const reply = (text: string): Said => {
    const talk = smallTalk(text);
    if (talk) return { from: "helper", text: words[talk] };
    const found = answers[matchAnswer(text, entries)];
    if (found) return { from: "helper", text: found.answer, link: found.link };
    return { from: "helper", text: words.none, link: { label: words.contact, href: "/contact" } };
  };

  const pick = (item: Question) => setSaid((s) => [...s, { from: "me", text: item.question }, { from: "helper", text: item.answer, link: item.link }]);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const text = typed.trim();
    if (!text) return;
    setSaid((s) => [...s, { from: "me", text }, reply(text)]);
    setTyped("");
  };

  return (
    <div
      ref={panel}
      className="lz-helper__panel"
      role="dialog"
      aria-labelledby={titleId}
      tabIndex={-1}
      hidden={!open}
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
    >
      <div className="lz-helper__head">
        {/* eslint-disable-next-line @next/next/no-img-element -- the button's own drawing */}
        <img src="/brand/zimos-assistant.svg" alt="" width={37} height={40} />
        <p>
          <strong id={titleId}>{words.title}</strong>
          <span>{words.hint}</span>
        </p>
        <button type="button" className="lz-icon" aria-label={words.close} onClick={onClose}>
          <X size={20} />
        </button>
      </div>

      <div className="lz-helper__log" ref={log}>
        <div role="log" className="lz-helper__said">
          {said.map((line, i) => (
            <div key={i} className={line.from === "me" ? "is-me" : undefined}>
              <p dir="auto">{line.text}</p>
              {line.link ? (
                <a className="lz-link" href={line.link.href.startsWith("http") ? line.link.href : `/${locale}${line.link.href}`}>
                  {line.link.label}
                </a>
              ) : null}
            </div>
          ))}
        </div>
        <div className="lz-helper__ask">
          {left.map((item) => (
            <button key={item.question} type="button" onClick={() => pick(item)}>
              {item.question}
            </button>
          ))}
        </div>
      </div>

      <form className="lz-helper__type" onSubmit={onSubmit}>
        <input value={typed} onChange={(event) => setTyped(event.target.value)} placeholder={words.placeholder} aria-label={words.placeholder} maxLength={200} autoComplete="off" />
        <button type="submit" className="lz-icon" aria-label={words.send}>
          <Arrow size={20} />
        </button>
      </form>
    </div>
  );
}
