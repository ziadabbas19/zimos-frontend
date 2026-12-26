import { useState } from "react";
import type { ReportsBoardMoney } from "@store-builder/api-client";
import { Button } from "@store-builder/ui";
import { Field, TextField } from "@/components/Field";
import { IconCoins } from "@/components/icons";
import { Select } from "@/components/Select";
import { Sheet } from "@/components/Sheet";
import { saveBoardLook } from "@/lib/analyticsBoard";
import { useErrorMessage } from "@/lib/errorMessages";
import { getIntlLocale, fmt, useCommon, useLocale, useT, type Messages } from "@/i18n/LocaleContext";
import { READING_CURRENCIES } from "./boardMoney";

const STRINGS = {
  en: {
    button: "Currency",
    title: "Show amounts in",
    hint: "Your orders stay in {base}. Every amount in your analytics is divided by the rate you write here, for you alone.",
    currency: "Currency",
    own: "{name} (the store's)",
    rate: "How much is 1 {currency} in {base}?",
    invalid: "Enter a number above zero.",
  },
  ar: {
    button: "العملة",
    title: "عرض المبالغ بعملة",
    hint: "تبقى طلباتك بعملة المتجر ({base}). يُقسم كل مبلغ في تحليلاتك على السعر الذي تكتبه هنا، وذلك لك وحدك.",
    currency: "العملة",
    own: "{name} (عملة المتجر)",
    rate: "كم يساوي 1 {currency} بـ {base}؟",
    invalid: "أدخل رقمًا أكبر من صفر.",
  },
} satisfies Messages;

/** The currency the member reads in, with the rate they gave it. `base` is the store's own. */
export function MoneyButton({ workspaceId, money, base }: { workspaceId: string; money: ReportsBoardMoney | null; base: string }) {
  const t = useT(STRINGS);
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
        <IconCoins className="size-4" aria-hidden />
        {t.button}
        {money && money.currency !== base && <bdi className="font-semibold text-primary">{money.currency}</bdi>}
      </Button>
      {open && <MoneyDialog workspaceId={workspaceId} money={money} base={base} onClose={() => setOpen(false)} />}
    </>
  );
}

function MoneyDialog({ workspaceId, money, base, onClose }: { workspaceId: string; money: ReportsBoardMoney | null; base: string; onClose: () => void }) {
  const t = useT(STRINGS);
  const common = useCommon();
  const { locale } = useLocale();
  const errorMessage = useErrorMessage();
  const [currency, setCurrency] = useState(money?.currency ?? base);
  const [rate, setRate] = useState(money && money.currency !== base ? String(money.rate) : "");
  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const names = new Intl.DisplayNames(locale === "ar" ? "ar" : getIntlLocale(), { type: "currency" });
  const own = currency === base;
  const value = Number(rate);
  const valid = own || (rate.trim() !== "" && Number.isFinite(value) && value > 0);

  async function save() {
    setChecked(true);
    if (!valid) return;
    setSaving(true);
    setError(null);
    try {
      await saveBoardLook(workspaceId, { money: own ? null : { currency, rate: value } });
      onClose();
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  function pick(code: string) {
    setCurrency(code);
    // A rate is of the currency it was written for.
    setRate(money && code === money.currency ? String(money.rate) : "");
    setChecked(false);
  }

  return (
    <Sheet
      open
      size="sm"
      onOpenChange={(open) => !open && onClose()}
      title={t.title}
      description={fmt(t.hint, { base: names.of(base) ?? base })}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            {common.cancel}
          </Button>
          <Button disabled={saving} onClick={() => void save()}>
            {saving ? common.saving : common.save}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label={t.currency}>
          {(props) => (
            <Select {...props} value={currency} onChange={(event) => pick(event.target.value)} className="w-full pointer-coarse:h-11">
              {[base, ...READING_CURRENCIES.filter((code) => code !== base)].map((code) => (
                <option key={code} value={code}>
                  {code === base ? fmt(t.own, { name: names.of(code) ?? code }) : names.of(code)}
                </option>
              ))}
            </Select>
          )}
        </Field>
        {!own && (
          <TextField
            label={fmt(t.rate, { currency: names.of(currency) ?? currency, base: names.of(base) ?? base })}
            value={rate}
            inputMode="decimal"
            dir="ltr"
            error={checked && !valid ? t.invalid : undefined}
            onChange={(event) => setRate(event.target.value)}
          />
        )}
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
      </div>
    </Sheet>
  );
}
