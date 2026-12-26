import type { ReactNode } from "react";
import { cn } from "@store-builder/ui";

/**
 * A list's one card: the search and the Filters button on its first line, the
 * chips of what is filtered under them, then the rows. Sharks' list page keeps
 * the filter and the table together, so the merchant reads them as one thing.
 *
 * A table that brings its own card (OrdersTable, a <Card> around a
 * <DataTable>) is drawn flat in here; the rule is in packages/ui's app.css,
 * under "A list's one card". The card is drawn from md up only (the glass
 * layer's md:bg-paper-raised sheet), so on a phone it steps back and the rows
 * are the cards, as they are everywhere else.
 */
export function ListSheet({ tools, children, className }: { tools: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div data-slot="list-sheet" className={cn("min-w-0 md:rounded-[var(--radius-card)] md:bg-paper-raised md:ring-1 md:ring-line", className)}>
      <div data-slot="list-sheet-tools" className="flex flex-col gap-3 p-3">
        {tools}
      </div>
      <div data-slot="list-body" className="min-w-0">
        {children}
      </div>
    </div>
  );
}
