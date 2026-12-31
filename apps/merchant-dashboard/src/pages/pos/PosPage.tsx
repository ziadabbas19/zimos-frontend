import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, Button, cn } from "@store-builder/ui";
import {
  ApiError,
  apiErrorCode,
  posCreateSale,
  posLocations,
  posPreview,
  posProducts,
  type PosLocation,
  type PosPaymentMethod,
  type PosPreview,
  type PosProduct,
  type PosSale,
  type PosSaleInput,
  type PosVariant,
} from "@store-builder/api-client";
import { IconCard, IconCash, IconClose, IconMinus, IconPlus, IconSearch } from "@/components/icons";
import { apiClient } from "@/lib/apiClient";
import { useAsync } from "@/lib/useAsync";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useReportDirty, useUnsavedGuard } from "@/lib/useUnsavedGuard";
import { useWorkspace } from "@/context/WorkspaceContext";
import { hasPermission } from "@/lib/permissions";
import { formatMoney, formatOptions, majorToMinor } from "@/lib/format";
import { formatCount } from "@/lib/analytics";
import { useErrorMessage } from "@/lib/errorMessages";
import { fmt, useT } from "@/i18n/LocaleContext";
import { PageHeader } from "@/components/PageHeader";
import { DataState } from "@/components/DataState";
import { HelpMark } from "@/components/HelpMark";
import { TextField } from "@/components/Field";
import { MoneyInput } from "@/components/MoneyInput";
import { useToast } from "@/components/Toast";
import { PosReceipt } from "./PosReceipt";
import { POS_STRINGS, posErrorOverrides } from "./posStrings";
import { changeDue, isWholePhone, quickAmounts, rememberLocation, rememberedLocation } from "./posTill";

/**
 * Orders → Point of sale (/pos, orders.manage, VITE_POS_ENABLED): the till.
 *
 * The member sells from one location, which this device remembers. They find
 * products with what that location holds, build the sale, take cash (the change
 * due is worked out here) or record a card taken on the shop's own machine, and
 * get the receipt. The total always comes from the server's preview: discounts,
 * the store's automatic offers and tax are its rules, not the page's.
 *
 * Phone first: one column with the total and Charge fixed at the bottom; from
 * the lg breakpoint the products and the sale sit side by side.
 */
export function PosPage() {
  const t = useT(POS_STRINGS);
  const workspaceId = useWorkspaceId();
  const list = useAsync(() => posLocations(apiClient, workspaceId), [workspaceId]);
  const locations = useMemo(() => list.data?.locations ?? [], [list.data]);
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [sale, setSale] = useState<PosSale | null>(null);
  const { confirmLeave } = useUnsavedGuard();
  // The one picked here, else the one this device remembers (or the only one).
  const location = locations.find((l) => l.id === chosenId) ?? (list.data ? rememberedLocation(workspaceId, locations) : null);

  const choose = (next: PosLocation) => {
    rememberLocation(workspaceId, next.id);
    setChosenId(next.id);
    setChoosing(false);
  };

  if (sale) {
    return (
      <div>
        <PageHeader title={t.receipt} />
        <PosReceipt sale={sale} onNewSale={() => setSale(null)} />
      </div>
    );
  }

  // Another location starts another sale: the one half rung up is asked about first.
  const changeLocation = () => void confirmLeave().then((leave) => leave && setChoosing(true));
  const picking = choosing || !location;
  return (
    <div className="pb-28 lg:pb-0">
      <PageHeader
        title={t.title}
        description={t.description}
        detail={location && !picking ? fmt(t.sellingFrom, { name: location.name }) : undefined}
        actions={
          location && !picking && locations.length > 1 ? (
            <Button type="button" variant="outline" className="min-h-11" onClick={changeLocation}>
              {t.changeLocation}
            </Button>
          ) : undefined
        }
      />
      <DataState loading={list.loading && !list.data} error={list.data ? null : list.error} onRetry={() => list.refresh()}>
        {picking ? (
          <section aria-labelledby="pos-where" className="max-w-xl space-y-3">
            <h2 id="pos-where" className="text-base font-semibold text-ink">
              {t.chooseLocation}
            </h2>
            <p className="text-sm text-ink-soft">{t.chooseLocationHint}</p>
            {locations.length === 0 && <p className="text-sm text-ink-soft">{t.noLocations}</p>}
            <div className="grid gap-2 sm:grid-cols-2">
              {locations.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => choose(l)}
                  className={cn(
                    "min-h-16 rounded-[var(--radius-card)] border border-line bg-paper-raised px-4 py-3 text-start transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-primary",
                    location?.id === l.id && "border-primary"
                  )}
                >
                  <span className="block font-semibold text-ink">{l.name}</span>
                  {l.address && <span className="block text-sm text-ink-soft">{l.address}</span>}
                </button>
              ))}
            </div>
          </section>
        ) : (
          location && <PosTill key={location.id} location={location} onSold={setSale} />
        )}
      </DataState>
    </div>
  );
}

interface CartLine {
  variantId: string;
  name: string;
  options: string;
  currency: string;
  priceAmount: number;
  available: number;
  quantity: number;
  /** A price typed at the till, in major units as typed; "" for the list price. */
  price: string;
  editingPrice: boolean;
}

const SEARCH_DELAY_MS = 250;
const PREVIEW_DELAY_MS = 300;

/** The lines a refused sale is short of, with what the location still has free of each. */
function shortLines(err: unknown): { variantId: string; free: number }[] {
  const details = err instanceof ApiError && Array.isArray(err.details) ? err.details : [];
  return details.filter((line) => typeof line?.variantId === "string" && typeof line?.free === "number");
}

function PosTill({ location, onSold }: { location: PosLocation; onSold: (sale: PosSale) => void }) {
  const t = useT(POS_STRINGS);
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const failure = (err: unknown) => errorMessage(err, posErrorOverrides(t));
  const { currentWorkspace } = useWorkspace();
  // A price or a discount typed by hand lowers what is charged: the same right as the store's discounts.
  const canDiscount = hasPermission(currentWorkspace?.permissions, "discounts.manage");

  // ---------------------------------------------------------------- products
  const [query, setQuery] = useState("");
  const [products, setProducts] = useState<PosProduct[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<unknown>(null);
  const [searchRound, setSearchRound] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setSearching(true);
    const timer = window.setTimeout(() => {
      posProducts(apiClient, workspaceId, { locationId: location.id, q: query, limit: 30 }, controller.signal)
        .then((answer) => {
          setProducts(answer.products);
          setSearchError(null);
        })
        .catch((err) => {
          if (!controller.signal.aborted) setSearchError(err);
        })
        .finally(() => {
          if (!controller.signal.aborted) setSearching(false);
        });
    }, query ? SEARCH_DELAY_MS : 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [workspaceId, location.id, query, searchRound]);

  // ---------------------------------------------------------------- the sale
  const [cart, setCart] = useState<CartLine[]>([]);
  useReportDirty(cart.length > 0);
  const [phone, setPhone] = useState("");
  const [fullName, setFullName] = useState("");
  const [discountCode, setDiscountCode] = useState("");
  const [discount, setDiscount] = useState("");
  const [method, setMethod] = useState<PosPaymentMethod>("cash");
  const [cash, setCash] = useState("");
  const [preview, setPreview] = useState<PosPreview | null>(null);
  const [previewError, setPreviewError] = useState<unknown>(null);
  const [pricing, setPricing] = useState(false);
  const [charging, setCharging] = useState(false);
  const [chargeError, setChargeError] = useState<unknown>(null);
  const attempt = useRef<{ body: string; key: string } | null>(null);
  const paymentRef = useRef<HTMLElement>(null);

  const inCart = (variantId: string) => cart.find((l) => l.variantId === variantId)?.quantity ?? 0;

  function add(product: PosProduct, variant: PosVariant) {
    setCart((lines) => {
      const found = lines.find((l) => l.variantId === variant.variantId);
      if (found) return lines.map((l) => (l === found ? { ...l, quantity: Math.min(l.available, l.quantity + 1) } : l));
      return [
        ...lines,
        {
          variantId: variant.variantId,
          name: product.name,
          options: formatOptions(variant.optionValues) || variant.sku || "",
          currency: variant.currency,
          priceAmount: variant.priceAmount,
          available: variant.available,
          quantity: 1,
          price: "",
          editingPrice: false,
        },
      ];
    });
  }

  const setLine = (variantId: string, patch: Partial<CartLine>) =>
    setCart((lines) => lines.map((l) => (l.variantId === variantId ? { ...l, ...patch } : l)));
  const removeLine = (variantId: string) => setCart((lines) => lines.filter((l) => l.variantId !== variantId));

  // What is sent: the preview and the sale share it, so the total shown is the one charged.
  const draft = useMemo((): PosSaleInput | null => {
    if (cart.length === 0) return null;
    const discountMinor = canDiscount && discount.trim() ? majorToMinor(discount) : 0;
    return {
      locationId: location.id,
      items: cart.map((l) => {
        const override = canDiscount && l.price.trim() ? majorToMinor(l.price) : NaN;
        return { variantId: l.variantId, quantity: l.quantity, ...(Number.isFinite(override) && override >= 0 ? { unitPriceAmount: override } : {}) };
      }),
      ...(phone.trim() ? { customer: { phone: phone.trim(), ...(fullName.trim() ? { fullName: fullName.trim() } : {}) } } : {}),
      ...(discountCode.trim() ? { discountCode: discountCode.trim() } : {}),
      ...(Number.isFinite(discountMinor) && discountMinor > 0 ? { discountAmount: discountMinor } : {}),
    };
  }, [cart, canDiscount, discount, location.id, phone, fullName, discountCode]);
  // Pricing holds the sale's stock on the server for a moment, so it is asked only for what moves the
  // total: never for the name, nor for a phone still being typed.
  const { customer: buyer, ...unnamed } = draft ?? {};
  const toPrice = draft && ({ ...unnamed, ...(buyer && isWholePhone(buyer.phone) ? { customer: { phone: buyer.phone } } : {}) } as PosSaleInput);
  const draftKey = toPrice ? JSON.stringify(toPrice) : "";

  useEffect(() => {
    if (!toPrice) {
      setPreview(null);
      setPreviewError(null);
      return;
    }
    const controller = new AbortController();
    setPricing(true);
    const timer = window.setTimeout(() => {
      posPreview(apiClient, workspaceId, toPrice, controller.signal)
        .then((answer) => {
          setPreview(answer.preview);
          setPreviewError(null);
        })
        .catch((err) => {
          if (controller.signal.aborted) return;
          setPreview(null);
          setPreviewError(err);
        })
        .finally(() => {
          if (!controller.signal.aborted) setPricing(false);
        });
    }, PREVIEW_DELAY_MS);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
    // draftKey stands for toPrice: a new object with the same content prices nothing again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftKey, workspaceId]);

  const currency = preview?.currency ?? cart[0]?.currency ?? "EGP";
  const money = (minor: number) => formatMoney(minor, currency);
  const total = preview && !pricing ? preview.totalAmount : null;
  const cashMinor = cash.trim() ? majorToMinor(cash) : NaN;
  const due = total !== null && Number.isFinite(cashMinor) ? changeDue(cashMinor, total) : null;
  const canCharge = Boolean(draft) && total !== null && !charging && (method === "card" || (due !== null && due >= 0));

  async function charge() {
    if (!draft || total === null) return;
    if (!canCharge) {
      paymentRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const body: PosSaleInput = { ...draft, paymentMethod: method, ...(method === "cash" ? { cashReceivedAmount: cashMinor } : {}) };
    const bodyKey = JSON.stringify(body);
    // The same sale tried again keeps its key, so the server answers the first try instead of selling twice.
    if (!attempt.current || attempt.current.body !== bodyKey) attempt.current = { body: bodyKey, key: crypto.randomUUID() };
    setCharging(true);
    setChargeError(null);
    try {
      const { sale } = await posCreateSale(apiClient, workspaceId, body, attempt.current.key);
      attempt.current = null;
      toast.success(t.sold);
      onSold(sale);
    } catch (err) {
      setChargeError(err);
      // What the location holds moved under the sale: show the numbers as they are now, in the
      // products and on the lines already in the sale (the refusal names what is free of each).
      if (apiErrorCode(err) === "INSUFFICIENT_STOCK_AT_LOCATION") {
        setSearchRound((n) => n + 1);
        const free = new Map(shortLines(err).map((line) => [line.variantId, line.free]));
        setCart((lines) => lines.map((l) => ({ ...l, available: free.get(l.variantId) ?? l.available })));
      }
    } finally {
      setCharging(false);
    }
  }

  const chargeLabel = charging ? t.charging : total !== null ? fmt(t.charge, { amount: money(total) }) : t.pay;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
      {/* ------------------------------------------------------------ products */}
      <section aria-label={t.search} className="min-w-0 space-y-3">
        <label className="relative block">
          <span className="sr-only">{t.search}</span>
          <IconSearch className="pointer-events-none absolute inset-y-0 start-3 my-auto size-5 text-ink-soft" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.search}
            autoFocus
            className="min-h-12 w-full rounded-[var(--radius-card)] border border-line bg-paper-raised ps-11 pe-3 text-base text-ink outline-none focus-visible:border-primary"
          />
        </label>
        {searchError ? (
          <Alert variant="danger" role="alert">
            {failure(searchError)}
          </Alert>
        ) : null}
        {searching && !products && <p className="text-sm text-ink-soft">{t.searching}</p>}
        {products && products.length === 0 && !searching && <p className="text-sm text-ink-soft">{t.noProducts}</p>}
        <ul className="grid gap-2 sm:grid-cols-2" aria-busy={searching}>
          {(products ?? []).map((product) => (
            <li key={product.productId} className="rounded-[var(--radius-card)] border border-line bg-paper-raised p-3">
              <div className="mb-2 flex items-center gap-3">
                {product.imageUrl && <img src={product.imageUrl} alt="" className="size-12 shrink-0 rounded-md object-cover" />}
                <p className="min-w-0 font-semibold text-ink">{product.name}</p>
              </div>
              <ul className="space-y-1.5">
                {product.variants.map((variant) => {
                  const left = variant.available - inCart(variant.variantId);
                  const label = formatOptions(variant.optionValues) || variant.sku || product.name;
                  return (
                    <li key={variant.variantId}>
                      <button
                        type="button"
                        disabled={left <= 0}
                        onClick={() => add(product, variant)}
                        aria-label={`${t.add} ${product.name} ${label}`}
                        className="flex min-h-12 w-full items-center gap-3 rounded-md border border-line px-3 text-start transition-colors hover:border-primary disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:border-line"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm text-ink">{label}</span>
                          <span className={cn("block text-xs", variant.available > 0 ? "text-ink-soft" : "text-danger")}>
                            {variant.available > 0 ? fmt(t.available, { count: formatCount(variant.available) }) : t.none}
                          </span>
                        </span>
                        <span className="text-sm font-semibold text-ink tabular-nums">{formatMoney(variant.priceAmount, variant.currency)}</span>
                        <IconPlus className="size-4 shrink-0 text-primary" aria-hidden />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ul>
      </section>

      {/* ------------------------------------------------------------ the sale */}
      <div className="space-y-4 lg:sticky lg:top-4">
        <section aria-labelledby="pos-cart" className="rounded-[var(--radius-card)] border border-line bg-paper-raised p-4">
          <h2 id="pos-cart" className="mb-3 text-base font-semibold text-ink">
            {t.cart}
          </h2>
          {cart.length === 0 ? (
            <p className="text-sm text-ink-soft">{t.emptyCart}</p>
          ) : (
            <ul className="divide-y divide-line">
              {cart.map((line) => {
                const priced = preview?.items.find((i) => i.variantId === line.variantId);
                return (
                  <li key={line.variantId} className="space-y-2 py-3">
                    <div className="flex items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-ink">{line.name}</p>
                        {line.options && <p className="text-xs text-ink-soft">{line.options}</p>}
                      </div>
                      <span className="text-sm font-semibold text-ink tabular-nums">
                        {priced ? money(priced.lineTotalAmount) : money(line.priceAmount * line.quantity)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex items-center rounded-md border border-line">
                        <button
                          type="button"
                          aria-label={`${t.less}: ${line.name}`}
                          onClick={() => (line.quantity <= 1 ? removeLine(line.variantId) : setLine(line.variantId, { quantity: line.quantity - 1 }))}
                          className="inline-flex size-11 items-center justify-center text-ink hover:text-primary"
                        >
                          <IconMinus className="size-4" aria-hidden />
                        </button>
                        <span className="min-w-8 text-center text-sm font-semibold tabular-nums" aria-live="polite">
                          {formatCount(line.quantity)}
                        </span>
                        <button
                          type="button"
                          aria-label={`${t.more}: ${line.name}`}
                          disabled={line.quantity >= line.available}
                          title={line.quantity >= line.available ? fmt(t.onlyAvailable, { count: formatCount(line.available) }) : undefined}
                          onClick={() => setLine(line.variantId, { quantity: line.quantity + 1 })}
                          className="inline-flex size-11 items-center justify-center text-ink hover:text-primary disabled:opacity-40"
                        >
                          <IconPlus className="size-4" aria-hidden />
                        </button>
                      </div>
                      {canDiscount && !line.editingPrice && (
                        <Button type="button" variant="ghost" className="min-h-11" onClick={() => setLine(line.variantId, { editingPrice: true })}>
                          {t.changePrice}
                        </Button>
                      )}
                      <Button type="button" variant="ghost" className="ms-auto min-h-11" aria-label={`${t.remove}: ${line.name}`} onClick={() => removeLine(line.variantId)}>
                        <IconClose className="size-4" aria-hidden />
                      </Button>
                    </div>
                    {line.quantity >= line.available && (
                      <p className="text-xs text-ink-soft">{fmt(t.onlyAvailable, { count: formatCount(line.available) })}</p>
                    )}
                    {canDiscount && line.editingPrice && (
                      <MoneyInput
                        label={t.unitPrice}
                        value={line.price}
                        currency={line.currency}
                        placeholder={(line.priceAmount / 100).toFixed(2)}
                        onChange={(price) => setLine(line.variantId, { price })}
                      />
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section aria-labelledby="pos-customer" className="space-y-3 rounded-[var(--radius-card)] border border-line bg-paper-raised p-4">
          <h2 id="pos-customer" className="flex items-center gap-1.5 text-base font-semibold text-ink">
            {t.customer}
            <HelpMark>{t.customerHint}</HelpMark>
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            <TextField label={t.phone} type="tel" inputMode="tel" autoComplete="off" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <TextField label={t.name} autoComplete="off" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            <TextField label={t.discountCode} autoComplete="off" value={discountCode} onChange={(e) => setDiscountCode(e.target.value)} />
            {canDiscount && <MoneyInput label={t.manualDiscount} value={discount} currency={currency} onChange={setDiscount} />}
          </div>
        </section>

        <section ref={paymentRef} aria-labelledby="pos-payment" className="space-y-3 rounded-[var(--radius-card)] border border-line bg-paper-raised p-4">
          <h2 id="pos-payment" className="text-base font-semibold text-ink">
            {t.payment}
          </h2>
          {previewError ? (
            <Alert variant="danger" role="alert">
              {failure(previewError)}
            </Alert>
          ) : null}
          <dl className="space-y-1 text-sm">
            {preview && (
              <>
                <Row label={t.subtotal} value={money(preview.subtotalAmount)} />
                {preview.discountAmount > 0 && <Row label={t.discount} value={`−${money(preview.discountAmount)}`} />}
                {preview.taxAmount > 0 && <Row label={t.tax} value={money(preview.taxAmount)} />}
              </>
            )}
            <div className="flex items-center justify-between border-t border-line pt-2 text-base font-semibold text-ink">
              <dt>{t.total}</dt>
              <dd className="tabular-nums" data-testid="pos-total">
                {total !== null ? money(total) : cart.length > 0 && pricing ? t.pricing : "—"}
              </dd>
            </div>
          </dl>

          <div role="radiogroup" aria-label={t.payment} className="grid grid-cols-2 gap-2">
            {(
              [
                ["cash", t.cash, IconCash],
                ["card", t.card, IconCard],
              ] as const
            ).map(([value, label, Icon]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={method === value}
                onClick={() => setMethod(value)}
                className={cn(
                  "inline-flex min-h-12 items-center justify-center gap-2 rounded-md border text-sm font-semibold transition-colors",
                  method === value ? "border-primary bg-primary/10 text-primary" : "border-line text-ink hover:border-primary"
                )}
              >
                <Icon className="size-5" aria-hidden />
                {label}
              </button>
            ))}
          </div>

          {method === "card" ? (
            <p className="flex items-center gap-1.5 text-sm text-ink-soft">
              {t.card}
              <HelpMark>{t.cardHint}</HelpMark>
            </p>
          ) : (
            <div className="space-y-2">
              <MoneyInput label={t.cashReceived} value={cash} currency={currency} onChange={setCash} />
              {total !== null && (
                <div className="flex flex-wrap gap-2">
                  {quickAmounts(total).map((amount, i) => (
                    <Button key={amount} type="button" variant="outline" className="min-h-11" onClick={() => setCash((amount / 100).toFixed(2))}>
                      {i === 0 ? t.exact : money(amount)}
                    </Button>
                  ))}
                </div>
              )}
              {due !== null && (
                <p
                  role="status"
                  className={cn("flex items-center justify-between rounded-md px-3 py-2 text-base font-semibold", due >= 0 ? "bg-success-soft text-success" : "bg-danger/10 text-danger")}
                >
                  <span>{due >= 0 ? t.change : fmt(t.short, { amount: money(-due) })}</span>
                  {due >= 0 && <span className="tabular-nums">{money(due)}</span>}
                </p>
              )}
            </div>
          )}

          {chargeError ? (
            <Alert variant="danger" role="alert">
              {failure(chargeError)}
            </Alert>
          ) : null}
          <Button type="button" className="hidden min-h-12 w-full text-base lg:inline-flex" disabled={!canCharge} onClick={() => void charge()}>
            {chargeLabel}
          </Button>
        </section>
      </div>

      {/* On a phone the total and Charge stay under the thumb, just above the dock (components/MobileTabBar:
          h-16 at max(0.75rem, the safe area) from the bottom), which would otherwise cover them and take the press.
          From md up there is no dock, so the bar sits on the bottom edge. */}
      <div className="fixed inset-x-3 bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+4.5rem)] z-30 mx-auto max-w-md md:inset-x-0 md:bottom-0 md:max-w-none md:border-t md:border-line md:bg-paper md:px-3 md:pt-3 md:pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:hidden [&>*]:shadow-[var(--shadow-card)] md:[&>*]:shadow-none">
        <Button
          type="button"
          className="min-h-12 w-full text-base"
          disabled={!draft || total === null || charging}
          onClick={() => void charge()}
          data-testid="pos-charge-bar"
        >
          {chargeLabel}
        </Button>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-ink-soft">
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}
