"use client";

import { useEffect, useState, type ReactNode, type RefObject } from "react";

/**
 * The product page's buy bar as a card (`themeSettings.buyBar.style` "card",
 * lib/phoneBar): the picture, the name, what is chosen and its price beside
 * the button. A card in the middle of a wide screen; on a phone the bottom
 * edge, with the price, the choice and the button.
 *
 * It takes over while the page's own buttons are off screen, and `hidden`
 * keeps it away while the order form is on it. Styles: app/store-sections.css.
 */
export default function BuyBarCard({
  watch,
  hidden,
  image,
  name,
  choice,
  price,
  compareAt,
  children,
}: {
  /** The page's own buy buttons. */
  watch: RefObject<HTMLElement | null>;
  hidden: boolean;
  image: string | null;
  name: string;
  /** The options chosen ("Pink"); empty when the product has none. */
  choice: string;
  price: string;
  compareAt: string | null;
  children: ReactNode;
}) {
  const [buttonsShown, setButtonsShown] = useState(true);
  useEffect(() => {
    const el = watch.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setButtonsShown(entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [watch]);

  const away = hidden || buttonsShown;
  return (
    <div className="zs-buybar" data-sticky-action="" data-away={away ? "" : undefined} aria-hidden={away} inert={away}>
      {image && (
        // A thumbnail of a picture the page has already loaded.
        // eslint-disable-next-line @next/next/no-img-element
        <img className="zs-buybar__image" src={image} alt="" width={52} height={52} loading="lazy" decoding="async" />
      )}
      <div className="zs-buybar__info">
        <p className="zs-buybar__name">{name}</p>
        {choice && <p className="zs-buybar__choice">{choice}</p>}
      </div>
      <p className="zs-buybar__price">
        <span>{price}</span>
        {compareAt && <s>{compareAt}</s>}
      </p>
      <div className="zs-buybar__action">{children}</div>
    </div>
  );
}
