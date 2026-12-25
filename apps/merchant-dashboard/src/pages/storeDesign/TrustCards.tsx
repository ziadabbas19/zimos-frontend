import {
  STORE_INFO_CARD_KEYS,
  type StoreInfoCard,
  type StoreInfoCardKey,
  type StoreInfoSettings,
} from "@store-builder/api-client";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { Section } from "@/components/Section";
import { Field, TextField } from "@/components/Field";
import { Textarea } from "@/components/Textarea";
import { IconShield } from "@/components/icons";
import { ToggleRow } from "./SettingsFormFooter";

/** What the API takes per line of a card (backend storefront/storeInfo.js). */
const LINE_MAX = 200;
const LINES_MAX = 8;

const STRINGS = {
  en: {
    title: "Trust cards on product pages",
    description: "Three short cards under the buy button. The full policies are the texts above.",
    off: "Store details are hidden from the store, so these cards are too. Turn them on in Contact and social links.",
    shipping_policy: "Shipping",
    return_policy: "Returns",
    cod_policy: "Cash on delivery",
    cardShown: "Show this card",
    cardTitle: "Title",
    cardPoints: "Points (one per line)",
    cardPointsHint: "Up to eight short lines, for example: Delivery within 2-5 business days.",
  },
  ar: {
    title: "بطاقات الثقة في صفحات المنتجات",
    description: "ثلاث بطاقات قصيرة تحت زر الشراء. أما السياسات الكاملة فهي النصوص التي فوقها.",
    off: "بيانات المتجر مخفية من المتجر، فهذه البطاقات مخفية أيضًا. فعّلها من «التواصل والسوشيال».",
    shipping_policy: "الشحن",
    return_policy: "الاسترجاع",
    cod_policy: "الدفع عند الاستلام",
    cardShown: "إظهار هذه البطاقة",
    cardTitle: "العنوان",
    cardPoints: "النقاط (نقطة في كل سطر)",
    cardPointsHint: "حتى ثمانية أسطر قصيرة، مثال: التوصيل خلال 2-5 أيام عمل.",
  },
} satisfies Messages;

/** The short version of the policies, written where the policies are. */
export function TrustCards({ info, locked, onChange }: { info: StoreInfoSettings; locked: boolean; onChange: (patch: Partial<StoreInfoSettings>) => void }) {
  const t = useT(STRINGS);
  const patchCard = (key: StoreInfoCardKey, patch: Partial<StoreInfoCard>) => onChange({ [key]: { ...info[key], ...patch } });

  return (
    <Section title={t.title} icon={IconShield} description={t.description} searchAnchor="trust-cards">
      {!info.enabled && <p className="mb-4 text-sm text-ink-soft">{t.off}</p>}
      <div className="grid gap-6 @4xl:grid-cols-3">
        {STORE_INFO_CARD_KEYS.map((key) => {
          const card = info[key];
          return (
            <fieldset key={key} className="min-w-0 space-y-4">
              <legend className="mb-3 text-sm font-semibold text-ink">{t[key]}</legend>
              <ToggleRow label={t.cardShown} checked={card.enabled} disabled={locked} onChange={(enabled) => patchCard(key, { enabled })} />
              <TextField
                label={t.cardTitle}
                maxLength={120}
                value={card.title}
                disabled={locked || !card.enabled}
                onChange={(e) => patchCard(key, { title: e.target.value })}
              />
              <Field label={t.cardPoints} hint={t.cardPointsHint}>
                {({ id }) => (
                  <Textarea
                    id={id}
                    rows={4}
                    disabled={locked || !card.enabled}
                    value={card.points.join("\n")}
                    onChange={(e) =>
                      patchCard(key, {
                        points: e.target.value
                          .split("\n")
                          .slice(0, LINES_MAX)
                          .map((line) => line.slice(0, LINE_MAX)),
                      })
                    }
                  />
                )}
              </Field>
            </fieldset>
          );
        })}
      </div>
    </Section>
  );
}
