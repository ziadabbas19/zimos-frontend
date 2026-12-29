"use client";

import type { StorefrontProduct } from "@store-builder/api-client";
import { QuickAddButton } from "@/components/QuickAddButton";
import { StoreLink } from "@/components/StoreRoute";
import { Stars } from "@/components/reviews/ReviewBits";
import { REVIEW_TEXT } from "@/components/reviews/reviewText";
import { useCopy, useDictionary, useStore } from "@/lib/StoreContext";
import { formatNumber, formatPrice, type Locale } from "@/lib/i18n";
import { compareAtOf, defaultOfferOf, needsProductPage, offerAppliesTo, priceOf } from "@/lib/product";
import { cardColours, type CardExtras } from "@/lib/xsCard";

/** The most dots a card shows; the rest are counted. */
const DOTS = 5;

/**
 * The parts a merchant added to the template's product card (lib/xsCard): its
 * stars, what it saves, its colours and a button. The button adds a product
 * with nothing to choose in one tap and leads to the product's page otherwise.
 */
export function XsCardExtras({ product, extras, currency, locale }: { product: StorefrontProduct; extras: CardExtras; currency: string; locale: Locale }) {
  const format = useStore().store?.currencyFormat ?? null;
  const t = useDictionary(locale);
  const words = useCopy(REVIEW_TEXT, locale);
  const price = priceOf(product);
  const compareAt = compareAtOf(product);
  const stars = extras.stars && product.stars && product.stars.count > 0 ? product.stars : null;
  const colours = extras.colours ? cardColours(product) : [];
  // One whose shade we do not know is counted, never left out: the card says how many there are.
  const dots = colours.flatMap(({ name, hex }) => (hex ? [{ name, hex }] : [])).slice(0, DOTS);
  const others = colours.filter((colour) => !dots.some((dot) => dot.name === colour.name));

  const only = product.variants.length === 1 ? product.variants[0] : undefined;
  const quickAdd = only && only.inStock && !needsProductPage(product) ? only : undefined;
  const offer = quickAdd ? defaultOfferOf(product) : undefined;
  const available = product.variants.some((variant) => variant.inStock);

  return (
    <div className="xs-products__extras">
      {stars ? (
        <span className="xs-products__stars">
          <Stars rating={stars.average} label={words.stars(stars.average)} size="text-sm" />
          <span>({formatNumber(stars.count, locale, format)})</span>
        </span>
      ) : null}
      {extras.saving && compareAt && price !== undefined ? <span className="xs-products__saving">{t.product.youSave(formatPrice(compareAt - price, currency, locale, format))}</span> : null}
      {colours.length > 1 && dots.length > 0 ? (
        <ul className="xs-products__colours">
          {dots.map((colour) => (
            <li key={colour.name} style={{ backgroundColor: colour.hex }} title={colour.name}>
              <span className="sr-only">{colour.name}</span>
            </li>
          ))}
          {others.length > 0 ? (
            <li data-more="" title={others.map((colour) => colour.name).join(" · ")}>
              +{formatNumber(others.length, locale, format)}
            </li>
          ) : null}
        </ul>
      ) : null}
      {extras.button ? (
        <div className="xs-products__buy">
          {quickAdd ? (
            <QuickAddButton variantId={quickAdd.id} offerId={offer && offerAppliesTo(offer, quickAdd.id) ? offer.id : undefined} label={t.product.addToCart} />
          ) : (
            <StoreLink href={`/products/${product.slug}`} className="xs-products__choose">
              {available ? t.shop.chooseOptions : t.product.viewDetails}
            </StoreLink>
          )}
        </div>
      ) : null}
    </div>
  );
}
