import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Alert, Button } from "@store-builder/ui";
import { exchangeRateRemove, exchangeRateSet, exchangeRatesList, type ExchangeRate, type ExchangeRates } from "@store-builder/api-client";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { DataState } from "@/components/DataState";
import { Field, TextField } from "@/components/Field";
import { HelpMark } from "@/components/HelpMark";
import { IconEdit, IconDelete } from "@/components/icons";
import { Select } from "@/components/Select";
import { useToast } from "@/components/Toast";
import { apiClient } from "@/lib/apiClient";
import { useAsync } from "@/lib/useAsync";
import { useErrorMessage } from "@/lib/errorMessages";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { formatRate, formatRateDay, inHundredths, keepExchangeRates, parseRate } from "@/lib/reportCurrencies";
import { fmt, useLocale, useT, type Messages } from "@/i18n/LocaleContext";
import { READING_CURRENCIES } from "@/pages/analytics/board/boardMoney";

const STRINGS = {
  en: {
    title: "Currencies for reports",
    description:
      "Your orders stay in {base}. To read your analytics in another currency, write the rate you use: every amount is divided by it, and the reports say which rate they used. Rates are not fetched for you.",
    none: "No rates yet: your reports are in {base}.",
    pair: "1 {currency} = {rate} {base}",
    setBy: "{name}, {day}",
    setOn: "{day}",
    currency: "Currency",
    rate: "How much is 1 {currency} in {base}?",
    invalid: "Enter a number above zero, with a dot for decimals.",
    add: "Add rate",
    save: "Save rate",
    saving: "Saving…",
    cancel: "Cancel",
    edit: "Change the {currency} rate",
    remove: "Remove the {currency} rate",
    removeTitle: "Remove the {currency} rate?",
    removeBody: "Reports read in {currency} go back to {base}. You can add the rate again at any time.",
    removeConfirm: "Remove",
    removing: "Removing…",
    saved: "{currency} rate saved.",
    removed: "{currency} rate removed.",
  },
  ar: {
    title: "عملات التقارير",
    description:
      "تبقى طلباتك بعملة {base}. لتقرأ تحليلاتك بعملة أخرى اكتب السعر الذي تستخدمه: يُقسم عليه كل مبلغ، وتذكر التقارير السعر المستخدم. لا تُجلب الأسعار تلقائيًا.",
    none: "لا توجد أسعار بعد: تقاريرك بعملة {base}.",
    pair: "1 {currency} = {rate} {base}",
    setBy: "{name}، {day}",
    setOn: "{day}",
    currency: "العملة",
    rate: "كم يساوي 1 {currency} بـ {base}؟",
    invalid: "أدخل رقمًا أكبر من صفر، واستخدم النقطة للكسور.",
    add: "إضافة سعر",
    save: "حفظ السعر",
    saving: "جارٍ الحفظ…",
    cancel: "إلغاء",
    edit: "تغيير سعر {currency}",
    remove: "حذف سعر {currency}",
    removeTitle: "حذف سعر {currency}؟",
    removeBody: "تعود التقارير المعروضة بعملة {currency} إلى {base}. يمكنك إضافة السعر مرة أخرى في أي وقت.",
    removeConfirm: "حذف",
    removing: "جارٍ الحذف…",
    saved: "تم حفظ سعر {currency}.",
    removed: "تم حذف سعر {currency}.",
  },
} satisfies Messages;

/** Every currency a rate may be written for: the ones a store here meets first, then the rest by code. */
function rateCurrencies(base: string): string[] {
  const all = (Intl as unknown as { supportedValuesOf?: (key: string) => string[] }).supportedValuesOf?.("currency") ?? [...READING_CURRENCIES];
  const usable = all.filter((code) => code !== base && inHundredths(code));
  const first = READING_CURRENCIES.filter((code) => usable.includes(code));
  return [...first, ...usable.filter((code) => !first.includes(code as (typeof READING_CURRENCIES)[number]))];
}

const sorted = (rates: ExchangeRate[]) => [...rates].sort((a, b) => a.currency.localeCompare(b.currency));

/**
 * The store's own exchange rates (REPORT_CURRENCIES_ENABLED), under Time zone
 * and invoices: what the analytics' currency switch offers. One rate a
 * currency; writing it again replaces it.
 */
export function ExchangeRatesSection() {
  const t = useT(STRINGS);
  const { intlLocale } = useLocale();
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const loaded = useAsync(() => exchangeRatesList(apiClient, workspaceId), [workspaceId]);
  const [editing, setEditing] = useState<string | null>(null);
  const [currency, setCurrency] = useState("");
  const [rate, setRate] = useState("");
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [removing, setRemoving] = useState<ExchangeRate | null>(null);

  const data = loaded.data;
  // The report pages read the same rates: what is saved here is what they offer.
  useEffect(() => {
    if (data) keepExchangeRates(workspaceId, data);
  }, [data, workspaceId]);

  const names = useMemo(() => new Intl.DisplayNames(intlLocale, { type: "currency" }), [intlLocale]);
  const nameOf = (code: string) => names.of(code) ?? code;
  const choices = useMemo(() => (data ? rateCurrencies(data.base).filter((code) => !data.rates.some((row) => row.currency === code)) : []), [data]);
  const picked = editing ?? (choices.includes(currency) ? currency : (choices[0] ?? ""));
  const value = parseRate(rate);

  const update = (next: ExchangeRates) => loaded.setData({ ...next, rates: sorted(next.rates) });

  function reset() {
    setEditing(null);
    setRate("");
    setChecked(false);
    setError(null);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setChecked(true);
    if (!data || !picked || value === null) return;
    setBusy(true);
    setError(null);
    try {
      const saved = await exchangeRateSet(apiClient, workspaceId, picked, value);
      update({ ...data, rates: [...data.rates.filter((row) => row.currency !== saved.currency), saved] });
      toast.success(fmt(t.saved, { currency: saved.currency }));
      reset();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove(row: ExchangeRate) {
    await exchangeRateRemove(apiClient, workspaceId, row.currency);
    if (data) update({ ...data, rates: data.rates.filter((other) => other.currency !== row.currency) });
    if (editing === row.currency) reset();
    setRemoving(null);
    toast.success(fmt(t.removed, { currency: row.currency }));
  }

  return (
    <section data-search-anchor="exchange-rates" className="rounded-[var(--radius-card)] border border-line p-5">
      <div className="flex items-center gap-1.5">
        <h2 className="font-display text-base font-semibold text-ink">{t.title}</h2>
        {data && <HelpMark>{fmt(t.description, { base: data.base })}</HelpMark>}
      </div>
      <div className="mt-4">
        <DataState loading={loaded.loading && !data} error={loaded.error} onRetry={() => void loaded.refresh()}>
          {data && (
            <div className="space-y-5">
              {data.rates.length === 0 ? (
                <p className="text-sm text-ink-soft">{fmt(t.none, { base: data.base })}</p>
              ) : (
                <ul className="divide-y divide-line rounded-[var(--radius-card)] border border-line">
                  {data.rates.map((row) => (
                    <li key={row.currency} className="flex items-center gap-3 px-4 py-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-ink">
                          <bdi dir="ltr">{fmt(t.pair, { currency: row.currency, rate: formatRate(row.rate), base: data.base })}</bdi>
                          <span className="ms-2 font-normal text-ink-soft">{nameOf(row.currency)}</span>
                        </p>
                        <p className="text-xs text-ink-soft">
                          {row.setBy ? fmt(t.setBy, { name: row.setBy.name, day: formatRateDay(row.setAt) }) : fmt(t.setOn, { day: formatRateDay(row.setAt) })}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-11"
                        aria-label={fmt(t.edit, { currency: row.currency })}
                        title={fmt(t.edit, { currency: row.currency })}
                        onClick={() => {
                          setEditing(row.currency);
                          setRate(String(row.rate));
                          setChecked(false);
                          setError(null);
                        }}
                      >
                        <IconEdit className="size-4" aria-hidden />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-11 text-danger"
                        aria-label={fmt(t.remove, { currency: row.currency })}
                        title={fmt(t.remove, { currency: row.currency })}
                        onClick={() => setRemoving(row)}
                      >
                        <IconDelete className="size-4" aria-hidden />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}

              {(editing || choices.length > 0) && (
                <form onSubmit={save} className="grid items-start gap-3 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]">
                  {/* Editing one rate: its row was pressed, and the label below names the currency. */}
                  {!editing && (
                    <Field label={t.currency}>
                      {({ id, ...aria }) => (
                        <Select id={id} {...aria} value={picked} onChange={(event) => setCurrency(event.target.value)} className="pointer-coarse:h-11">
                          {choices.map((code) => (
                            <option key={code} value={code}>
                              {code} · {nameOf(code)}
                            </option>
                          ))}
                        </Select>
                      )}
                    </Field>
                  )}
                  <TextField
                    label={fmt(t.rate, { currency: picked, base: data.base })}
                    value={rate}
                    inputMode="decimal"
                    dir="ltr"
                    error={checked && value === null ? t.invalid : undefined}
                    onChange={(event) => setRate(event.target.value)}
                  />
                  {error && (
                    <Alert variant="danger" className="sm:col-span-2">
                      {error}
                    </Alert>
                  )}
                  <div className="flex gap-2 sm:col-span-2">
                    <Button type="submit" className="min-h-11" disabled={busy}>
                      {busy ? t.saving : editing ? t.save : t.add}
                    </Button>
                    {editing && (
                      <Button type="button" variant="outline" className="min-h-11" onClick={reset}>
                        {t.cancel}
                      </Button>
                    )}
                  </div>
                </form>
              )}
            </div>
          )}
        </DataState>
      </div>
      <ConfirmDialog
        open={removing !== null}
        title={removing ? fmt(t.removeTitle, { currency: removing.currency }) : ""}
        description={removing && data ? fmt(t.removeBody, { currency: removing.currency, base: data.base }) : undefined}
        confirmLabel={t.removeConfirm}
        cancelLabel={t.cancel}
        busyLabel={t.removing}
        destructive
        onCancel={() => setRemoving(null)}
        onConfirm={() => (removing ? remove(removing) : undefined)}
      />
    </section>
  );
}
