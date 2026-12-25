import { cn } from "@store-builder/ui";
import { BrandLogo } from "@/components/BrandMark";
import { brandOf } from "@/components/brandIcons";
import { IconPlug, IconWallet } from "@/components/icons";
import { ProviderLogo } from "@/components/ProviderLogo";
import { INSTAPAY_LOGO, WALLET_LOGOS } from "@/lib/paymentLogos";
import { PlatformIcon } from "@/pages/marketing/PlatformIcon";
import type { StoreApp } from "./appCatalog";

/** Logo files that are a square of the brand's own colour: they fill the tile, with no white edge round them. */
const WHOLE_TILE: ReadonlySet<string> = new Set(["kashier"]);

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
  const file = "provider" in mark || "payment" in mark;
  const ours = !file && !("platform" in mark) && !brand;
  return (
    <span
      aria-hidden
      data-slot="app-mark"
      className={cn(
        "grid size-16 shrink-0 place-items-center overflow-hidden rounded-[1.125rem] border border-line",
        // Ours stand on the brand's soft tint, so a feature of Zimos is told from an outside service at a glance.
        ours ? "border-transparent bg-primary-soft text-primary" : "bg-paper-raised text-ink",
        file && "bg-white",
        className
      )}
    >
      {"provider" in mark ? (
        <ProviderLogo code={mark.provider} name={app.name.en} size="sm" className={cn("h-full w-full border-0 bg-transparent", !WHOLE_TILE.has(mark.provider) && "p-1.5")} />
      ) : "payment" in mark ? (
        mark.payment === "instapay" ? (
          <img src={INSTAPAY_LOGO} alt="" draggable={false} className="h-full w-full object-contain p-1.5" />
        ) : (
          // The wallets it takes, and any other number. The tile is white in the dark too, so our glyph keeps its light colours.
          <span className="grid grid-cols-2 gap-1">
            {WALLET_LOGOS.map((wallet) => (
              <img key={wallet.name} src={wallet.src} alt="" draggable={false} className="size-6 rounded-[7px] object-contain" />
            ))}
            <span className="grid size-6 place-items-center rounded-[7px] bg-[#eef2ff] text-[#1147c9]">
              <IconWallet className="size-3.5" strokeWidth={2} />
            </span>
          </span>
        )
      ) : "platform" in mark ? (
        <PlatformIcon platform={mark.platform} className="size-9" />
      ) : brand ? (
        <BrandLogo brand={brand} className="size-9 text-ink" />
      ) : (
        <Glyph className="size-7.5" strokeWidth={1.75} />
      )}
    </span>
  );
}
