import type { ReactNode } from "react";
import { Card, cn } from "@store-builder/ui";
import { HelpMark } from "@/components/HelpMark";
import { ToneIcon, type TileTone } from "@/components/IconTile";
import type { IconComponent } from "@/components/icons";

interface SectionProps {
  title: string;
  /** Before the title, in the colour of what the panel is about (`tone`, the list is IconTile's). */
  icon?: IconComponent;
  tone?: TileTone;
  /** What the panel shows; behind the question mark beside the title. */
  description?: string;
  /** A line that stays in view under the title: a figure, a warning. */
  detail?: string;
  /** Rendered on the title line, at the end — a link, a button, a filter. */
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Drops the card's own padding, for a section whose body is a table. */
  flush?: boolean;
  /** Marks the block for the dashboard's search: brought into view and marked when a search result opens it (lib/search/reveal.ts). */
  searchAnchor?: string;
}

/**
 * A titled panel on the dashboard's white card. Every screen's sections use
 * this so headings, spacing and the surface stay identical across the app.
 */
export function Section({ title, icon, tone, description, detail, actions, children, className, flush, searchAnchor }: SectionProps) {
  return (
    <Card data-search-anchor={searchAnchor} className={cn("min-w-0 gap-0 p-0", className)}>
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3 md:px-5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            {icon && <ToneIcon icon={icon} tone={tone} className="me-0.5" />}
            <h2 className="min-w-0 text-base font-semibold text-ink">{title}</h2>
            {description && <HelpMark>{description}</HelpMark>}
          </div>
          {detail && <p className="mt-0.5 text-xs text-ink-soft">{detail}</p>}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </div>
      <div className={cn("min-w-0", !flush && "p-4 md:p-5")}>{children}</div>
    </Card>
  );
}
