import { useState, type ReactNode } from "react";
import { cn } from "@store-builder/ui";

/**
 * A picture of something ready to add — a section, a funnel's page — taken
 * from the storefront itself and kept in public/sections. Decoration beside
 * its name: `fallback` shows if the picture can't be had.
 */
export function ReadyPicture({ src, fallback = null, className }: { src: string; fallback?: ReactNode; className?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  if (failed === src) return <>{fallback}</>;
  return (
    <span aria-hidden data-slot="ready-picture" className={cn("block aspect-[16/10] w-full overflow-hidden rounded-[0.75rem] bg-white ring-1 ring-line", className)}>
      <img src={src} alt="" loading="lazy" decoding="async" draggable={false} onError={() => setFailed(src)} className="size-full object-contain" />
    </span>
  );
}
