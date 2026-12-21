import type { ReactNode } from "react";
import { Card, cn } from "@store-builder/ui";
import { ViewLink } from "@/components/ViewLink";
import { Change } from "./Change";
import "./board.css";

export interface BoardCardProps {
  title: string;
  /** The report behind the card: the title opens it. */
  to?: string;
  /** The card's one number, over its drawing. */
  value?: ReactNode;
  /** Its change against the comparison period, in percent; null when there is nothing to compare with. */
  change?: number | null;
  inverted?: boolean;
  /** At the end of the title line. */
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
}

/** The frame of every card on the board: a title that opens its report, a number, a drawing. */
export function BoardCard({ title, to, value, change, inverted, actions, children, className }: BoardCardProps) {
  return (
    <Card data-slot="board-card" className={cn("board-card h-full min-w-0 gap-0 p-4", className)}>
      <div className="flex min-w-0 items-start justify-between gap-2">
        <h3 className="min-w-0 text-[13px] leading-5 font-semibold text-ink">
          {to ? (
            <ViewLink
              to={to}
              className="rounded underline decoration-line-strong/60 decoration-dotted underline-offset-4 hover:text-primary hover:decoration-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary pointer-coarse:-my-3 pointer-coarse:inline-block pointer-coarse:py-3"
            >
              {title}
            </ViewLink>
          ) : (
            title
          )}
        </h3>
        {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
      </div>
      {value !== undefined && (
        <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <p className="text-xl leading-8 font-semibold tracking-tight text-ink">
            <bdi>{value}</bdi>
          </p>
          {change !== undefined && <Change percent={change} inverted={inverted} />}
        </div>
      )}
      {children !== undefined && <div className="mt-3 min-w-0 flex-1">{children}</div>}
    </Card>
  );
}

/** In place of a drawing that has nothing to draw. */
export function BoardEmpty({ children, height = 120 }: { children: ReactNode; height?: number }) {
  return (
    <p
      style={{ minHeight: height }}
      className="flex h-full items-center justify-center rounded-xl bg-paper-sunken/70 px-4 text-center text-[13px] leading-5 text-pretty text-ink-soft"
    >
      {children}
    </p>
  );
}
