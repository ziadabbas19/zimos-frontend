import { useState } from "react";
import { cn } from "@store-builder/ui";

/** The letter on a store's tile: its first character (a whole one, also for a name that starts with an emoji). */
function initialOf(name: string): string {
  return (Array.from(name.trim())[0] ?? "?").toLocaleUpperCase();
}

/** The letter stays white on the brand tile. */
const TILE = "zimos-store-tile flex shrink-0 items-center justify-center bg-primary font-semibold text-primary-foreground!";

/**
 * A store's tile: its logo on white when it has one (lib/storeIcon.ts), else
 * its letter on the brand colour. A logo that fails to load falls back to the letter.
 */
export function StoreTile({ name, logo, className }: { name: string; logo: string | null; className: string }) {
  const [broken, setBroken] = useState<string | null>(null);
  if (logo && broken !== logo) {
    return (
      <span aria-hidden className={cn("flex shrink-0 items-center justify-center overflow-hidden bg-white ring-1 ring-line", className)}>
        <img src={logo} alt="" className="size-full object-contain p-0.5" onError={() => setBroken(logo)} />
      </span>
    );
  }
  return (
    <span aria-hidden className={cn(TILE, className)}>
      {initialOf(name)}
    </span>
  );
}
