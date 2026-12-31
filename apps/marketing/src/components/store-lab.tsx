"use client";
/* eslint-disable @next/next/no-img-element -- small pictures, already sized and compressed. */

import { useId, useRef, useState, type CSSProperties } from "react";
import type { Locale } from "@/i18n/config";
import { PAY_METHODS, SHOP_COLOURS, type Dictionary, type PayMethod, type ShopColour } from "@/i18n/dictionary";
import { asset } from "@/lib/asset";
import { formatPrice } from "@/lib/format";
import { SAMPLE_ORDER } from "@/lib/sample-store";
import { Arrow } from "./duo-icons";
import { Icon3D } from "./icon-3d";
import { Keyed } from "./keyed";
import { SectionLabel } from "./section-label";

/** The store's own colours, not the page's: white is read on each of them. */
const COLOURS: Record<ShopColour, string> = { berry: "#9c243b", blue: "#1654c9", green: "#155e4f", navy: "#242438" };

/** The ways known by a logo: InstaPay's own, and those of the wallets a transfer can come from (public/payments). */
const LOGOS: Record<"instapay" | "wallet", readonly string[]> = { instapay: ["instapay"], wallet: ["vodafone", "orange", "we"] };

/** A way of paying at a glance, before its name is read. Decoration: the name is beside it. */
function PayMark({ method }: { method: PayMethod }) {
  if (method === "cash" || method === "card") return <Icon3D name={method === "cash" ? "money" : "card"} size={28} />;
  return (
    <i className="zm-paylogos" aria-hidden>
      {LOGOS[method].map((logo) => (
        <img key={logo} src={asset(`/payments/${logo}.png`)} width={logo === "instapay" ? 152 : 96} height={96} alt="" loading="lazy" decoding="async" />
      ))}
    </i>
  );
}

/**
 * A small store to try: its name, the colour of its button, which side its
 * picture is on. Its button turns it into its own checkout, with the last
 * step of an order paid each way a store can take, so the store a visitor
 * made is the one that is paid. All of it stays in the browser, and nothing
 * typed is sent or kept.
 *
 * The store and its checkout lie one over the other in one place, so the
 * page does not move when one takes over from the other; the one behind is
 * `visibility: hidden`, out of reach of the keyboard and of screen readers.
 */
export function StoreLab({ copy, locale }: { copy: Dictionary["lab"]; locale: Locale }) {
  const [typed, setTyped] = useState("");
  const [colour, setColour] = useState<ShopColour>("berry");
  const [flipped, setFlipped] = useState(false);
  const [paying, setPaying] = useState(false);
  const [method, setMethod] = useState<PayMethod>("cash");
  const id = useId();
  const buy = useRef<HTMLButtonElement>(null);
  const back = useRef<HTMLButtonElement>(null);

  const name = typed.trim() || copy.namePlaceholder;
  const price = formatPrice(SAMPLE_ORDER.price * 100, "EGP", locale);
  const { pay } = copy;

  /** The button that was pressed goes out of sight: the focus moves to the one that undoes it. */
  const turn = (to: boolean) => {
    setPaying(to);
    window.requestAnimationFrame(() => (to ? back : buy).current?.focus({ preventScroll: true }));
  };

  return (
    <section className="zm-sec zm-sec--tight" id="try" aria-labelledby="zm-try" data-section="lab">
      <div className="zm-in zm-lab">
        <div className="zm-lab-l rv">
          <SectionLabel n="02" text={copy.kicker} />
          <h2 id="zm-try">{copy.heading}</h2>
          <p className="lead">
            <Keyed text={copy.intro} />
          </p>

          <label className="zm-lab-name">
            {copy.nameLabel}
            <input dir="auto" maxLength={28} autoComplete="off" value={typed} placeholder={copy.namePlaceholder} onChange={(event) => setTyped(event.target.value)} />
          </label>
          <div className="zm-lab-ways">
            <fieldset>
              <legend>{copy.colourLabel}</legend>
              {SHOP_COLOURS.map((one) => (
                <label key={one} style={{ "--shop": COLOURS[one] } as CSSProperties}>
                  <input type="radio" name={`${id}-colour`} aria-label={copy.colours[one]} checked={one === colour} onChange={() => setColour(one)} />
                </label>
              ))}
            </fieldset>
            <button type="button" className="zm-chip" aria-pressed={flipped} onClick={() => setFlipped(!flipped)}>
              {copy.flip}
            </button>
          </div>
        </div>

        <div className="zm-lab-r rv" style={{ "--shop": COLOURS[colour] } as CSSProperties}>
          <div className="zm-shop">
            <p className="zm-shop-bar">
              <b dir="auto">{name}</b>
              <span className="dots" aria-hidden />
            </p>

            <div className="zm-shop-in">
              <div className={flipped ? "zm-shop-item is-flipped" : "zm-shop-item"} data-shown={!paying}>
                <img src={asset("/product/iphone.webp")} width={578} height={800} alt={copy.productAlt} loading="lazy" decoding="async" />
                <div>
                  <small>{copy.badge}</small>
                  <h3>{copy.product}</h3>
                  <p>{price}</p>
                  <button ref={buy} type="button" onClick={() => turn(true)}>
                    {copy.buy}
                  </button>
                </div>
              </div>

              <div className="zm-shop-pay" data-shown={paying}>
                <h3>{pay.heading}</h3>
                <fieldset>
                  <legend className="sr-only">{pay.listLabel}</legend>
                  {PAY_METHODS.map((one) => (
                    <label key={one}>
                      <input type="radio" name={`${id}-pay`} checked={one === method} onChange={() => setMethod(one)} />
                      <span>
                        {pay.methods[one].title}
                        <small>{pay.methods[one].tag}</small>
                      </span>
                      <PayMark method={one} />
                    </label>
                  ))}
                </fieldset>
                {/* The four answers in one place too, as tall as the longest. */}
                <div className="how" aria-live="polite">
                  {PAY_METHODS.map((one) => (
                    <p key={one} data-shown={one === method && paying}>
                      {pay.methods[one].body}
                    </p>
                  ))}
                </div>
                <p className="due">
                  <span>{pay.methods[method].due}</span> <b>{price}</b>
                </p>
                <button ref={back} type="button" onClick={() => turn(false)}>
                  <Arrow size={15} className="zm-arr zm-arr--back" />
                  {pay.back}
                </button>
              </div>
            </div>
          </div>
          <p className="zm-note">{paying ? pay.note : copy.note}</p>
        </div>
      </div>
    </section>
  );
}
