"use client";

import { useId, useState, type ReactNode } from "react";
import { Plus } from "./icons";

/**
 * On a phone a plan is its name and its price, and the rest of it opens under
 * them, so all the prices are read together. A wider screen shows it whole
 * and has no button; nor has a page without script (plans.css).
 */
export function PlanFold({ label, open: first = false, children }: { label: string; open?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(first);
  const id = useId();

  return (
    <>
      <button type="button" className="zp-fold" aria-expanded={open} aria-controls={id} aria-label={label} onClick={() => setOpen(!open)}>
        <Plus size={20} />
      </button>
      <div id={id} className="zp-body">
        {children}
      </div>
    </>
  );
}
