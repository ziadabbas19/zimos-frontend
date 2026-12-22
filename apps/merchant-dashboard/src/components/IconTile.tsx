import type { ReactNode } from "react";
import { cn } from "@store-builder/ui";
import "./iconTile.css";

/**
 * What the figure beside the tile is about, the same on every screen:
 * green money coming in, cyan people, violet rates and targets, amber what
 * waits for someone, orange orders and papers, teal parcels and stock, red
 * what was lost. Left out, the brand's blue.
 */
export type TileTone = "blue" | "green" | "cyan" | "violet" | "amber" | "orange" | "teal" | "red";

/** A coloured square with an icon in it. Decoration: the label beside it says what the figure is. */
export function IconTile({ tone = "blue", className, children }: { tone?: TileTone; className?: string; children: ReactNode }) {
  return (
    <span aria-hidden data-tone={tone} className={cn("icon-tile grid size-9.5 shrink-0 place-items-center rounded-[10px] [&>svg]:size-5", className)}>
      {children}
    </span>
  );
}
