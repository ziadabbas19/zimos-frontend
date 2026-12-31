import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@store-builder/ui";
import { commonText } from "@/lib/commonStrings";

/**
 * An id shown short (its first 8 characters — enough to search by) with a
 * button that copies the whole of it. The full id is in the title and in the
 * button's label, so nothing is hidden from a screen reader.
 */
export function CopyId({ value, full = false, className }: { value: string; full?: boolean; className?: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy(e: React.MouseEvent) {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      return;
    }
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1500);
  }

  return (
    <span className={cn("inline-flex items-center gap-1", className)}>
      <code dir="ltr" title={value} className="font-mono text-xs text-ink-soft">
        {full ? value : `${value.slice(0, 8)}…`}
      </code>
      <button
        type="button"
        onClick={copy}
        aria-label={`${copied ? commonText().copied : commonText().copyId} ${value}`}
        className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-paper-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-primary"
      >
        {copied ? <Check className="size-3.5 text-success" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
      </button>
    </span>
  );
}
