import { useState } from "react";
import { Alert, Button, Card, buttonVariants, cn } from "@store-builder/ui";
import { merchantReferralsGet, merchantReferralsMakeCode, type MerchantReferrals, type ReferredStore } from "@store-builder/api-client";
import { CopyButton } from "@/components/CopyButton";
import { DataState } from "@/components/DataState";
import { DataTable, type Column } from "@/components/DataTable";
import { EmptyState } from "@/components/EmptyState";
import { GiftMark } from "@/components/GiftMark";
import { IconGift, IconHourglass, IconStore, IconWallet, IconWhatsApp } from "@/components/icons";
import { KpiCard } from "@/components/KpiCard";
import { LoadMore } from "@/components/LoadMore";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/Toast";
import { ViewLink } from "@/components/ViewLink";
import { fmt, useT } from "@/i18n/LocaleContext";
import { apiClient } from "@/lib/apiClient";
import { useErrorMessage } from "@/lib/errorMessages";
import { formatDate, formatMinorMoney, formatPercent } from "@/lib/format";
import { formatNumber } from "@/lib/numbers";
import { referralLink } from "@/lib/referralInvite";
import { useAsync } from "@/lib/useAsync";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { REFER_AND_EARN_STRINGS } from "./referAndEarnStrings";

type Strings = Record<keyof (typeof REFER_AND_EARN_STRINGS)["en"], string>;

const STATE_TONE = { joined: "neutral", trial: "info", subscribed: "success", stopped: "warning" } as const;

/** Before the first commission there is no currency to go by: the one the plans are priced in. */
const NOTHING_YET = [{ currency: "EGP", pending: 0, paid: 0 }];

/** One amount a currency, never added together. */
function Amounts({ of }: { of: { currency: string; amount: number }[] }) {
  if (of.length === 1) return <bdi>{formatMinorMoney(of[0].amount, of[0].currency)}</bdi>;
  return (
    <span className="flex flex-col">
      {of.map((line) => (
        <bdi key={line.currency}>{formatMinorMoney(line.amount, line.currency)}</bdi>
      ))}
    </span>
  );
}

/**
 * The present: closed until the owner opens it, which is what makes their
 * code; then the code itself, with the ways to send it.
 */
function Gift({ data, onOpened, t }: { data: MerchantReferrals; onOpened: (next: MerchantReferrals) => void; t: Strings }) {
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const [opening, setOpening] = useState(false);
  const share = formatPercent(data.share.rateBp);
  const count = data.share.payments === null ? "" : formatNumber(data.share.payments);
  const { code } = data;

  async function open() {
    setOpening(true);
    try {
      onOpened(await merchantReferralsMakeCode(apiClient, workspaceId));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setOpening(false);
    }
  }

  return (
    <section
      aria-labelledby="refer-gift"
      data-slot="referral-gift"
      className="grid items-center gap-x-10 gap-y-6 rounded-[var(--radius-card)] bg-primary-soft p-5 sm:p-8 md:grid-cols-[minmax(0,1fr)_auto]"
    >
      <GiftMark open={Boolean(code)} share={share} className={cn("mx-auto size-28 md:order-last md:me-8 md:size-40", code && "mt-7 md:mt-10")} />
      <div className="min-w-0 max-md:text-center">
        <h2 id="refer-gift" className="font-display text-2xl leading-9 font-semibold text-balance text-ink sm:text-[1.75rem] sm:leading-10">
          {code ? fmt(t.shareTitle, { share }) : fmt(count ? t.giftTitleSome : t.giftTitle, { share, count })}
        </h2>
        <p className="mt-2 max-w-prose text-[15px] leading-7 text-ink-soft max-md:mx-auto">{fmt(count ? t.giftBodySome : t.giftBody, { share, count })}</p>

        {!code ? (
          <Button type="button" size="lg" className="mt-6 min-h-12 px-7 text-base max-sm:w-full" disabled={opening} onClick={() => void open()}>
            {opening ? t.opening : t.open}
          </Button>
        ) : (
          <div aria-live="polite" className="mt-6 space-y-3">
            {/* The code on its slip: a dashed edge, as a voucher is torn along. */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border-2 border-dashed border-primary/45 bg-paper-raised px-4 py-3 max-sm:flex-col md:w-fit">
              <span className="text-[13px] text-ink-soft">{t.codeLabel}</span>
              <bdi dir="ltr" data-slot="referral-code" className="text-xl font-semibold tracking-wide break-all text-ink select-all sm:text-2xl">
                {code}
              </bdi>
              <CopyButton value={code} label={t.copyCode} className="min-h-11 px-3 text-sm text-primary" />
            </div>
            {data.active ? (
              <div className="flex flex-wrap gap-2.5 max-sm:flex-col">
                <CopyButton
                  value={referralLink(code)}
                  label={t.copyLink}
                  className="min-h-11 justify-center rounded-xl bg-primary px-5 text-sm text-primary-foreground hover:bg-primary-dark hover:text-primary-foreground [&_svg]:text-current"
                />
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(fmt(t.whatsappText, { link: referralLink(code), code }))}`}
                  target="_blank"
                  rel="noreferrer"
                  className={cn(buttonVariants({ variant: "outline" }), "min-h-11")}
                >
                  <IconWhatsApp className="size-5" aria-hidden />
                  {t.whatsapp}
                </a>
              </div>
            ) : (
              <Alert variant="danger" className="text-start">
                {t.offTitle}{" "}
                <ViewLink to="/support" className="font-medium underline">
                  {t.offAction}
                </ViewLink>
              </Alert>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

function HowItWorks({ share, t }: { share: string; t: Strings }) {
  return (
    <Card className="gap-0 p-5 sm:p-6">
      <h2 className="text-base font-semibold text-ink">{t.howTitle}</h2>
      <ol className="mt-4 grid gap-4 md:grid-cols-3 md:gap-6">
        {[t.how1, t.how2, fmt(t.how3, { share })].map((step, index) => (
          <li key={step} className="flex gap-3 text-sm leading-6 text-ink">
            <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-primary-soft text-[13px] font-semibold text-primary tabular-nums">
              {formatNumber(index + 1)}
            </span>
            <span className="min-w-0 pt-0.5">{step}</span>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-[13px] leading-5 text-ink-soft">{t.ownStores}</p>
    </Card>
  );
}

/**
 * "Refer & earn" (lib/features MERCHANT_REFERRALS_ENABLED): the owner's code
 * wrapped as a present, what it has earned, and the stores that joined with
 * it. The numbers and the list come once there is a code to have earned them.
 */
export function ReferAndEarnPage() {
  const t = useT(REFER_AND_EARN_STRINGS);
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const { data, error, loading, refresh, setData } = useAsync(() => merchantReferralsGet(apiClient, workspaceId), [workspaceId]);
  const [loadingMore, setLoadingMore] = useState(false);

  async function loadMore() {
    if (!data) return;
    setLoadingMore(true);
    try {
      const next = await merchantReferralsGet(apiClient, workspaceId, data.stores.length);
      // A store that joined meanwhile pushes one already here onto this page.
      setData((prev) => ({ ...next, stores: [...(prev?.stores ?? []), ...next.stores.filter((row) => !prev?.stores.some((other) => other.id === row.id))] }));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setLoadingMore(false);
    }
  }

  const columns: Column<ReferredStore>[] = [
    { key: "store", header: t.colStore, cell: (row) => <bdi className="font-medium text-ink">{row.name}</bdi> },
    { key: "joined", header: t.colJoined, cell: (row) => <span className="text-ink-soft">{formatDate(row.joinedAt)}</span> },
    { key: "state", header: t.colState, cell: (row) => <StatusBadge value={row.state} tone={STATE_TONE[row.state]} text={t[`state_${row.state}`]} /> },
    { key: "earned", header: t.colEarned, align: "end", cell: (row) => (row.earned.length ? <Amounts of={row.earned} /> : "—") },
  ];
  const totals = data?.totals.length ? data.totals : NOTHING_YET;

  return (
    <div>
      <PageHeader title={t.title} description={t.description} />
      <DataState loading={loading && !data} error={data ? null : error} onRetry={() => void refresh()}>
        {data && (
          <div className="space-y-[var(--bento-gap)]">
            <Gift data={data} onOpened={setData} t={t} />
            {data.code && (
              <div className="grid grid-cols-2 gap-[var(--bento-gap)] lg:grid-cols-3">
                <KpiCard
                  className="max-lg:col-span-2"
                  label={t.waiting}
                  hint={t.waitingHint}
                  value={<Amounts of={totals.map((line) => ({ currency: line.currency, amount: line.pending }))} />}
                  icon={<IconHourglass />}
                />
                <KpiCard label={t.paid} value={<Amounts of={totals.map((line) => ({ currency: line.currency, amount: line.paid }))} />} icon={<IconWallet />} />
                <KpiCard label={t.joined} value={formatNumber(data.total)} icon={<IconStore />} />
              </div>
            )}
            <HowItWorks share={formatPercent(data.share.rateBp)} t={t} />
            {data.code && (
              <section aria-labelledby="refer-stores" className="pt-3">
                <h2 id="refer-stores" className="mb-3 px-1 text-base font-semibold text-ink">
                  {t.storesTitle}
                </h2>
                <DataTable
                  columns={columns}
                  rows={data.stores}
                  rowKey={(row) => row.id}
                  minWidth="32rem"
                  empty={<EmptyState icon={<IconGift aria-hidden />} title={t.emptyTitle} description={t.emptyHint} />}
                />
                <LoadMore hasMore={data.stores.length < data.total} loading={loadingMore} onClick={() => void loadMore()} />
              </section>
            )}
          </div>
        )}
      </DataState>
    </div>
  );
}
