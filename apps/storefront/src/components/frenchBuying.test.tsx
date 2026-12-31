import { expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

// The screens a shopper buys through, in a French store: each brings its own words in French, not only
// Arabic and English (a component without them is drawn in English, lib/i18n pickText).
const SCREENS = ["components/OtpGate.tsx", "components/ShippingOptionPicker.tsx", "components/TrackOrderProgress.tsx", "components/product/BundlePicker.tsx", "lib/couponRefusals.ts", "lib/paymentMethodText.ts"];
const FOLDERS = ["components/cart", "components/checkout", "components/combos", "app/store/[workspaceId]/r"];
// Merchants' own texts are kept in Arabic and English only; these are not buying screens.
const files = (dir: string): string[] => readdirSync(dir).flatMap((name) => (statSync(join(dir, name)).isDirectory() ? files(join(dir, name)) : [join(dir, name)]));

it("the buying screens have French words", () => {
  const src = join(process.cwd(), "src");
  const all = [...SCREENS, "components/offers/CouponBits.tsx", "components/offers/StoreOffers.tsx", "components/offers/OfferVariantPicker.tsx"].map((path) => join(src, path)).concat(FOLDERS.flatMap((dir) => files(join(src, dir))));
  const missing = all
    .filter((path) => /\.tsx?$/.test(path) && !/\.test\./.test(path))
    .filter((path) => {
      const text = readFileSync(path, "utf8");
      return /^ {2}ar: \{/m.test(text) && !/^ {2}fr: \{/m.test(text);
    });
  expect(missing).toEqual([]);
});
