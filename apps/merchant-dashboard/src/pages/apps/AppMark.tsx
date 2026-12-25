import { cn } from "@store-builder/ui";
import { BrandLogo } from "@/components/BrandMark";
import { brandOf } from "@/components/brandIcons";
import { IconPlug } from "@/components/icons";
import { ProviderLogo } from "@/components/ProviderLogo";
import { PlatformIcon } from "@/pages/marketing/PlatformIcon";
import type { StoreApp } from "./appCatalog";

/**
 * What an app is recognised by, in one square whatever it is: a courier's
 * or gateway's logo, a brand's mark in its own colours, or one of our icons.
 * It is read before the name, so the mark fills the square. The logo files are
 * drawn for white, in the dark too. Always beside the app's name, so it is
 * decoration.
 */
export function AppMark({ app, className }: { app: StoreApp; className?: string }) {
  const { mark } = app;
  const Glyph = "icon" in mark ? mark.icon : IconPlug;
  const brand = "brand" in mark ? brandOf(mark.brand) : undefined;
  const ours = !("provider" in mark) && !("platform" in mark) && !brand;
  return (
    <span
      aria-hidden
      data-slot="app-mark"
      className={cn(
        "grid size-[4.25rem] shrink-0 sm:size-[4.5rem] place-items-center overflow-hidden rounded-[1.25rem] border border-line",
        // Ours stand on the brand's soft tint, so a feature of Zimos is told from an outside service at a glance.
        ours ? "border-transparent bg-primary-soft text-primary" : "bg-paper-raised text-ink",
        "provider" in mark && "bg-white",
        className
      )}
    >
      {"provider" in mark ? (
        <ProviderLogo code={mark.provider} name={app.name.en} size="sm" className="h-full w-full border-0 bg-transparent p-1.5" />
      ) : "platform" in mark ? (
        <PlatformIcon platform={mark.platform} className="size-10" />
      ) : brand ? (
        <BrandLogo brand={brand} className="size-10 text-ink" />
      ) : (
        <Glyph className="size-9" strokeWidth={1.6} />
      )}
    </span>
  );
}
