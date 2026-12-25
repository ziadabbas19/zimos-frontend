import { cn } from "@store-builder/ui";
import { BrandLogo } from "@/components/BrandMark";
import { brandOf } from "@/components/brandIcons";
import { IconPlug } from "@/components/icons";
import { ProviderLogo } from "@/components/ProviderLogo";
import { PlatformIcon } from "@/pages/marketing/PlatformIcon";
import type { StoreApp } from "./appCatalog";

/**
 * What an app is recognised by, in one square whatever it is: a courier's or
 * gateway's logo, a brand's mark in its own colours, or one of our icons in
 * Zimos's blue, so a feature of ours stands beside the logos. The logo files are drawn for white, in the dark too. Always beside the app's name, so it is decoration.
 */
export function AppMark({ app, className }: { app: StoreApp; className?: string }) {
  const { mark } = app;
  const Glyph = "icon" in mark ? mark.icon : IconPlug;
  const brand = "brand" in mark ? brandOf(mark.brand) : undefined;
  const ours = !("provider" in mark) && !("platform" in mark) && !brand;
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl border",
        ours ? "border-transparent bg-primary-soft text-primary" : "border-line bg-paper-raised text-ink-soft",
        "provider" in mark && "bg-white",
        className
      )}
    >
      {"provider" in mark ? (
        <ProviderLogo code={mark.provider} name={app.name.en} size="sm" className="h-full w-full border-0 bg-transparent p-1.5" />
      ) : "platform" in mark ? (
        <PlatformIcon platform={mark.platform} className="size-5.5" />
      ) : brand ? (
        <BrandLogo brand={brand} className="size-5.5 text-ink" />
      ) : (
        <Glyph className="size-5" strokeWidth={1.75} />
      )}
    </span>
  );
}
