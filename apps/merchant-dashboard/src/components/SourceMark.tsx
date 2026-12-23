import { IconGlobe, IconLink } from "@/components/icons";
import { BrandLogo } from "@/components/BrandMark";
import { brandOf } from "@/components/brandIcons";
import { cn } from "@store-builder/ui";

/** Where a visit came from, as a small tile: the network's own mark, a link for a direct visit, a globe for any other site. */
export function SourceMark({ source, className }: { source: string; className?: string }) {
  const known = brandOf(source);
  const Other = source === "direct" ? IconLink : IconGlobe;
  return (
    <span aria-hidden data-slot="source-mark" className={cn("grid size-10 shrink-0 place-items-center rounded-lg border border-line bg-paper-raised text-ink", className)}>
      {known ? <BrandLogo brand={known} /> : <Other strokeWidth={1.75} className="size-4 text-ink-soft" />}
    </span>
  );
}
