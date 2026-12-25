import { cn } from "@store-builder/ui";
import { BrandLogo } from "@/components/BrandMark";
import { brandOf } from "@/components/brandIcons";
import { platformLetter } from "./pixelPlatforms";

/**
 * A tracking platform's logo in its own colours (components/brandIcons), or a
 * circle with its first letter for one with no logo there. Always beside the
 * platform's name, so it is decorative.
 */
export function PlatformIcon({ platform, className }: { platform: string; className?: string }) {
  const brand = brandOf(platform);
  return (
    <span
      aria-hidden
      data-platform-icon={platform}
      data-mark={brand ? "brand" : "letter"}
      className={cn("inline-flex size-5 shrink-0 items-center justify-center text-ink", !brand && "rounded-full bg-current", className)}
    >
      {brand ? (
        <BrandLogo brand={brand} className="size-full" />
      ) : (
        <span className="text-[11px] leading-none font-bold text-paper-raised">{platformLetter(platform)}</span>
      )}
    </span>
  );
}
