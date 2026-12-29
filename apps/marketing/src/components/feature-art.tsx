/* eslint-disable @next/next/no-img-element -- small pictures, already sized and compressed. */
import type { CSSProperties } from "react";
import type { FeatureGroupId, HomeCopy } from "@/content/home";
import { Good } from "./deal-parts";
import { Banknote, House, Package, PhoneCall, Truck } from "./signs";

const WALLETS = ["instapay", "vodafone", "orange", "we"] as const;
const PLATFORMS = ["meta.svg", "tiktok.svg", "google.png", "snapchat.svg", "whatsapp.svg"] as const;
const STAGES = [Package, PhoneCall, Truck, House] as const;
/** The heights of the bars, in % of the picture. */
const WEEKS = [28, 40, 34, 52, 60, 56, 82] as const;

/**
 * What an outcome looks like, in place of a list of what it is made of: two
 * merchants' stores as they are live, a phone with the ways to pay for it, an
 * order on its way, the platforms, a store's weeks. One picture to a screen
 * reader, which is told all of it at once.
 */
export function FeatureArt({ id, copy, alt }: { id: FeatureGroupId; copy: HomeCopy["features"]; alt: string }) {
  return (
    <div className={`zm-art zm-art--${id}`} role="img" aria-label={alt}>
      {id === "build" && (
        <>
          <img src="/stores/live/khatab-desk.webp" width={720} height={450} alt="" loading="lazy" decoding="async" />
          <img src="/stores/live/nare-phone.webp" width={260} height={520} alt="" loading="lazy" decoding="async" />
        </>
      )}
      {id === "sell" && (
        <>
          <Good name="iphone" />
          <div className="zm-art__pay">
            <i>
              <Banknote size={26} />
              {copy.cash}
            </i>
            {WALLETS.map((name) => (
              <i key={name}>
                <img src={`/payments/${name}.png`} width={name === "instapay" ? 152 : 96} height={96} alt="" loading="lazy" decoding="async" />
              </i>
            ))}
          </div>
        </>
      )}
      {id === "manage" && (
        <ol>
          {STAGES.map((Stage, i) => (
            <li key={copy.stages[i]}>
              <i>
                <Stage size={26} />
              </i>
              {copy.stages[i]}
            </li>
          ))}
        </ol>
      )}
      {id === "grow" && (
        <div className="zm-art__marks">
          {PLATFORMS.map((file) => (
            <i key={file}>
              <img src={`/integrations/${file}`} width={34} height={34} alt="" loading="lazy" decoding="async" />
            </i>
          ))}
        </div>
      )}
      {id === "analyze" && (
        <div className="zm-art__bars">
          {WEEKS.map((height, i) => (
            <i key={i} style={{ "--h": `${height}%` } as CSSProperties} />
          ))}
        </div>
      )}
    </div>
  );
}
