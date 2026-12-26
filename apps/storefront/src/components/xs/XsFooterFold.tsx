"use client";

import { useId, useState, type ReactNode } from "react";

/**
 * A link column that folds under its title on a phone (`footer.fold`,
 * lib/storeShell) and stands open on any wider screen, where the title is a
 * plain heading (app/xs-shell.css).
 */
export function XsFooterFold({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <>
      <h4 className="xs-footer__title xs-footer__title--wide">{title}</h4>
      <h4 className="xs-footer__title xs-footer__title--fold">
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          <span>{title}</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
            <path d="M5 12h14" />
            {!open && <path d="M12 5v14" />}
          </svg>
        </button>
      </h4>
      <div id={id} className="xs-footer__fold" data-open={open ? "" : undefined}>
        {children}
      </div>
    </>
  );
}
