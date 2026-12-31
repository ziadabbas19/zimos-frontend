"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { isApiErrorCode, type CheckoutOtpChallenge, type ShopperPaymentStatus, type StorefrontPaymentMethod } from "@store-builder/api-client";
import { CheckIcon } from "@/components/Icons";
import { StoreLink, useStoreBasePath } from "@/components/StoreRoute";
import { btnPrimary, btnSecondary, card, container } from "@/components/ui";
import { createStorefrontApiClient } from "@/lib/apiClient";
import { otpChallengeOf } from "@/lib/checkoutOtp";
import { getOrderSnapshot, purchaseOf, saveOrderSnapshot } from "@/lib/commerce";
import { forgetPlacedOrder } from "@/lib/funnelSession";
import { toLatinDigits } from "@/lib/egypt";
import { forgetUnpaidOrder, getPaymentReturn, getPaymentToken, paymentPageUrl, usePreviewToken } from "@/lib/payments";
import { useIsClient } from "@/lib/useIsClient";
import { usePageRestored } from "@/lib/usePageRestored";
import { orderErrorMessage } from "@/lib/placeOrder";
import { useStore } from "@/lib/StoreContext";
import { storeHref } from "@/lib/storeHref";
import { trackPurchaseOnce } from "@/lib/track";
import { StorePageLoader } from "@/components/StoreLoader";

// While the latest attempt is open, ask again this often, for this long. Each
// ask may make the server check with the gateway (throttled there too).
const POLL_MS = 3000;
const POLL_FOR_MS = 2 * 60 * 1000;

/**
 * Signed fields a gateway puts on the redirect (Paymob: hmac / id; Kashier:
 * signature / paymentStatus); their presence means "just came back". The
 * server works out which gateway signed them.
 */
const GATEWAY_REDIRECT_MARKERS = ["hmac", "id", "signature", "paymentStatus"];

function gatewayQuery(search: URLSearchParams): Record<string, string> | null {
  if (!GATEWAY_REDIRECT_MARKERS.some((key) => search.has(key))) return null;
  const out: Record<string, string> = {};
  search.forEach((value, key) => {
    out[key] = value;
  });
  return out;
}

/**
 * /pay/:orderId — where the gateway sends the shopper back, and where an
 * unpaid online order can be resumed, retried with another method, or turned
 * into cash on delivery. Needs the order's payment token, which only the
 * browser that placed the order holds.
 */
function PaymentPage() {
  const { workspaceId, orderId } = useParams<{ workspaceId: string; orderId: string }>();
  const search = useSearchParams();
  const router = useRouter();
  const basePath = useStoreBasePath();
  const { t, money, intlLocale } = useStore();
  const [client] = useState(() => createStorefrontApiClient());

  // undefined until hydrated; null when this browser holds no token for the order.
  const isClient = useIsClient();
  const token = useMemo(
    () => (isClient ? getPaymentToken(workspaceId, orderId) : undefined),
    [isClient, workspaceId, orderId]
  );
  const [status, setStatus] = useState<ShopperPaymentStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  // The store wants the phone verified before cash on delivery: the code sent to the order's phone.
  const [codChallenge, setCodChallenge] = useState<CheckoutOtpChallenge | null>(null);
  const [codCode, setCodCode] = useState("");
  const startedAt = useRef<number | null>(null);
  // Answers so far, a failed one too: each schedules the next check.
  const [checks, setChecks] = useState(0);
  // Two minutes without an answer: the page stops asking, the shopper may ask again.
  const [stalled, setStalled] = useState(false);
  const preview = usePreviewToken(workspaceId);

  const load = useCallback(
    async (refresh: boolean) => {
      if (!token) return;
      try {
        setStatus(await client.getOrderPayment(workspaceId, orderId, token, { refresh, previewToken: preview }));
        setError(null);
      } catch (err) {
        setError(orderErrorMessage(err, t.form.errors));
      } finally {
        setChecks((n) => n + 1);
      }
    },
    [client, workspaceId, orderId, token, preview, t]
  );

  // First load: hand the gateway's redirect to the server (it verifies the
  // signature), then drop it from the address bar.
  useEffect(() => {
    if (!token) return;
    startedAt.current = Date.now();
    const query = gatewayQuery(new URLSearchParams(search.toString()));
    (async () => {
      if (query) {
        try {
          setStatus(await client.returnFromPayment(workspaceId, orderId, token, query, preview));
        } catch (err) {
          setError(orderErrorMessage(err, t.form.errors));
        }
        router.replace(storeHref(basePath, `/pay/${orderId}`));
      } else {
        await load(true);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // Cancelled unpaid: the funnel it was placed in takes a new order.
  const gone = status?.status === "expired" || status?.status === "cancelled";
  useEffect(() => {
    if (gone) forgetPlacedOrder(orderId);
  }, [gone, orderId]);

  // Keep asking while the latest attempt is still open.
  const open = status?.status === "awaiting_payment" && status.attempt?.status === "initialized";
  useEffect(() => {
    if (!open || stalled || startedAt.current === null) return;
    const since = startedAt.current;
    const timer = window.setTimeout(() => {
      if (Date.now() - since > POLL_FOR_MS) setStalled(true);
      else void load(true);
    }, POLL_MS);
    return () => window.clearTimeout(timer);
  }, [open, stalled, status, checks, load]);

  /** The shopper asks: one check now, and the page goes on asking from here. */
  async function checkAgain() {
    startedAt.current = Date.now();
    setBusy("check");
    await load(true);
    setStalled(false);
    setBusy(null);
  }
  // Back from the gateway: the buttons answer again, and the payment may have gone through meanwhile.
  usePageRestored(() => void checkAgain());

  // An order placed in a funnel goes on there once it is settled: its next offer and its thank-you
  // page are the funnel's, and the funnel counts the sale (FunnelStep).
  const settled = status?.status === "paid" || status?.status === "cod" ? status : null;
  const over = Boolean(settled || gone);
  useEffect(() => {
    if (over) forgetUnpaidOrder(workspaceId, orderId);
  }, [over, workspaceId, orderId]);
  const back = isClient && over ? getPaymentReturn(workspaceId, orderId) : null;
  useEffect(() => {
    if (!settled) return;
    const saved = getOrderSnapshot(workspaceId, orderId);
    // Paid at the door after all: the saved copy says so too.
    if (saved && settled.status === "cod") saveOrderSnapshot(workspaceId, { ...saved, paymentMethod: "cod" });
    // Here as well as on the thank-you page, which not every shopper opens; it is sent once per order.
    if (!settled.testMode) {
      trackPurchaseOnce(orderId, saved ? purchaseOf(saved) : { valueMinor: settled.totalAmount, currency: settled.currency });
    }
    if (back) router.replace(storeHref(basePath, back));
  }, [settled, back, workspaceId, orderId, basePath, router]);

  async function act(key: string, fn: () => Promise<ShopperPaymentStatus>) {
    setBusy(key);
    setError(null);
    try {
      const next = await fn();
      setStatus(next);
      return next;
    } catch (err) {
      setError(orderErrorMessage(err, t.form.errors));
      return null;
    } finally {
      setBusy(null);
    }
  }

  async function retry(method: StorefrontPaymentMethod) {
    if (!token) return;
    const next = await act(method.id, () =>
      client.retryOrderPayment(
        workspaceId,
        orderId,
        token,
        {
          paymentMethod: method.method === "wallet" ? "wallet" : "card",
          ...(method.provider ? { paymentProvider: method.provider } : {}),
          returnUrl: paymentPageUrl(basePath, orderId),
        },
        preview
      )
    );
    const url = next?.attempt?.redirectUrl;
    if (url) {
      setBusy("redirect");
      window.location.assign(url);
    }
  }

  /**
   * Cash on delivery instead. A store that verifies phones answers 428 OTP_REQUIRED and sends a code to
   * the order's phone; the code goes back in the same switch (the shopper may not have the number here).
   */
  async function switchToCod(otpCode?: string) {
    if (!token) return;
    setBusy("cod");
    setError(null);
    try {
      setStatus(await client.switchOrderToCod(workspaceId, orderId, token, preview, otpCode));
      setCodChallenge(null);
    } catch (err) {
      const challenge = otpChallengeOf(err);
      if (challenge) {
        setCodChallenge(challenge);
        setCodCode("");
      } else if (isApiErrorCode(err, "INVALID_CODE")) setError(t.payment.codCodeInvalid);
      else if (isApiErrorCode(err, "EXPIRED")) setError(t.payment.codCodeExpired);
      else if (isApiErrorCode(err, "TOO_MANY_ATTEMPTS")) setError(t.payment.codCodeTooMany);
      else setError(orderErrorMessage(err, t.form.errors));
    } finally {
      setBusy(null);
    }
  }

  const methodName = (m: StorefrontPaymentMethod) => (m.method === "wallet" ? t.payment.wallet : t.payment.card);
  const thankYou = storeHref(basePath, `/orders/${orderId}?number=${encodeURIComponent(status?.orderNumber ?? "")}`);
  const expiresAt =
    status?.expiresAt &&
    new Intl.DateTimeFormat(intlLocale, { timeStyle: "short" }).format(new Date(status.expiresAt));

  return (
    <main className={`${container} flex-1 py-10 sm:py-14`}>
      <div className="mx-auto max-w-xl">
        <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">{t.payment.title}</h1>
        {status && (
          <p className="mt-1 text-sm text-ink-soft">
            {t.payment.orderNumber(status.orderNumber)} · {money(status.totalAmount, status.currency)}
          </p>
        )}

        <section className={`${card} mt-6 p-5 sm:p-6`} aria-live="polite">
          {token === null ? (
            <p className="text-sm text-ink-soft">{t.payment.noToken}</p>
          ) : !status ? (
            <div className="space-y-4">
              <p className="text-sm text-ink-soft">{error ?? t.payment.checking}</p>
              {error && (
                <button type="button" disabled={busy !== null} aria-busy={busy === "check"} onClick={() => void checkAgain()} className={btnPrimary}>
                  {busy === "check" ? t.payment.checking : t.payment.checkAgain}
                </button>
              )}
            </div>
          ) : status.status === "paid" ? (
            <div className="space-y-4">
              <p className="flex items-center gap-2 text-lg font-semibold text-success">
                <CheckIcon /> {t.payment.paid}
              </p>
              <p className="text-sm text-ink-soft">{t.payment.paidHint}</p>
              <StoreLink href={back ?? `/orders/${orderId}?number=${encodeURIComponent(status.orderNumber)}`} className={btnPrimary}>
                {back ? t.funnel.continue : t.payment.viewOrder}
              </StoreLink>
            </div>
          ) : status.status === "cod" ? (
            <div className="space-y-4">
              <p className="flex items-center gap-2 text-lg font-semibold text-ink">
                <CheckIcon /> {t.payment.codDone}
              </p>
              <p className="text-sm text-ink-soft">{t.payment.codDoneHint}</p>
              <a href={back ? storeHref(basePath, back) : thankYou} className={btnPrimary}>
                {back ? t.funnel.continue : t.payment.viewOrder}
              </a>
            </div>
          ) : status.status === "expired" || status.status === "cancelled" ? (
            <div className="space-y-4">
              <p className="text-lg font-semibold text-ink">
                {status.status === "expired" ? t.payment.expired : t.payment.cancelled}
              </p>
              {status.status === "expired" && <p className="text-sm text-ink-soft">{t.payment.expiredHint}</p>}
              <StoreLink href={back ?? "/"} className={btnSecondary}>
                {t.payment.backToStore}
              </StoreLink>
            </div>
          ) : (
            <div className="space-y-4">
              {status.attempt?.status === "initialized" ? (
                <p className="text-sm text-ink">{stalled ? t.payment.stillWaiting : t.payment.waiting}</p>
              ) : (
                <div>
                  <p className="text-lg font-semibold text-danger">{t.payment.failed}</p>
                  {status.attempt?.failureReason && (
                    <p className="mt-1 text-sm text-ink-soft">{t.payment.failedReason(status.attempt.failureReason)}</p>
                  )}
                </div>
              )}
              {expiresAt && <p className="text-xs text-ink-soft">{t.payment.expiresAt(expiresAt)}</p>}

              <div className="grid gap-3">
                {open && stalled && (
                  <button type="button" disabled={busy !== null} aria-busy={busy === "check"} onClick={() => void checkAgain()} className={btnSecondary}>
                    {busy === "check" ? t.payment.checking : t.payment.checkAgain}
                  </button>
                )}
                {status.attempt?.redirectUrl && (
                  <a href={status.attempt.redirectUrl} className={btnPrimary}>
                    {t.payment.resume}
                  </a>
                )}
                {status.canRetry &&
                  status.methods.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      disabled={busy !== null}
                      onClick={() => void retry(m)}
                      className={status.attempt?.redirectUrl ? btnSecondary : btnPrimary}
                    >
                      {busy === m.id || busy === "redirect" ? t.payment.redirecting : t.payment.retryWith(methodName(m))}
                    </button>
                  ))}
                {status.canSwitchToCod && token && !codChallenge && (
                  <button type="button" disabled={busy !== null} onClick={() => void switchToCod()} className={btnSecondary}>
                    {busy === "cod" ? t.payment.switching : t.payment.switchToCod}
                  </button>
                )}
                {status.canSwitchToCod && token && codChallenge && (
                  <form
                    className="space-y-3 rounded-xl border border-line p-4"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (codCode.trim()) void switchToCod(codCode.trim());
                    }}
                  >
                    <p className="font-semibold text-ink">{t.payment.codCodeTitle}</p>
                    <p className="text-sm text-ink-soft">{t.payment.codCodeHint(codChallenge.phoneHint)}</p>
                    <label className="block space-y-1.5 text-sm">
                      <span className="text-ink-soft">{t.payment.codCodeLabel}</span>
                      <input
                        value={codCode}
                        onChange={(e) => setCodCode(toLatinDigits(e.target.value).replace(/\D/g, "").slice(0, codChallenge.codeLength))}
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        dir="ltr"
                        maxLength={codChallenge.codeLength}
                        className="h-12 w-full rounded-xl border border-line bg-paper px-3 text-center text-lg tracking-[0.4em] tabular-nums"
                      />
                    </label>
                    <button type="submit" disabled={busy !== null || codCode.length !== codChallenge.codeLength} className={btnPrimary}>
                      {busy === "cod" ? t.payment.switching : t.payment.codCodeConfirm}
                    </button>
                    <button type="button" disabled={busy !== null} onClick={() => void switchToCod()} className={btnSecondary}>
                      {t.payment.codCodeResend}
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}
          {error && status && (
            <p role="alert" className="mt-4 rounded-xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
              {error}
            </p>
          )}
        </section>
      </div>
    </main>
  );
}

export default function PayPage() {
  return (
    <Suspense fallback={<StorePageLoader />}>
      <PaymentPage />
    </Suspense>
  );
}
