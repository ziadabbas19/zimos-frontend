import type { ReactNode } from "react";
import { cn } from "@store-builder/ui";
import type { IconComponent } from "@/components/icons";
import "./iconTile.css";

/**
 * What the figure beside the tile is about, the same on every screen:
 * green money coming in, cyan people, violet rates and targets, amber what
 * waits for someone, orange orders and papers, teal parcels and stock, red
 * what was lost, pink a gift or an offer. It is written on the icon
 * (`data-tone`) and not drawn: every icon is the same quiet ink (iconTile.css).
 */
export type TileTone = "blue" | "green" | "cyan" | "violet" | "amber" | "orange" | "teal" | "red" | "pink";

/** A quiet square with an icon in it. Decoration: the label beside it says what the figure is. */
export function IconTile({ tone = "blue", alert = false, className, children }: { tone?: TileTone; /** Amber: the figure beside it needs a look now. */ alert?: boolean; className?: string; children: ReactNode }) {
  return (
    <span aria-hidden data-tone={tone} data-alert={alert ? "" : undefined} className={cn("icon-tile grid size-9.5 shrink-0 place-items-center rounded-[10px] [&>svg]:size-5", className)}>
      {children}
    </span>
  );
}

/** The same ink on an icon with no square behind it: a row of the side menu, the title of a card. */
export function ToneIcon({ icon: Glyph, tone = "blue", className, strokeWidth = 1.75 }: { icon: IconComponent; tone?: TileTone; className?: string; strokeWidth?: number }) {
  return <Glyph aria-hidden data-tone={tone} strokeWidth={strokeWidth} className={cn("icon-tone size-[18px] shrink-0", className)} />;
}
