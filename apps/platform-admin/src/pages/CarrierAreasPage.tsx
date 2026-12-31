import { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { Button, TableBody, TableHeader, TableRow } from "@store-builder/ui";
import {
  adminCarrierAreaReset,
  adminCarrierAreaSet,
  adminCarrierAreas,
  type AdminCarrierArea,
  type AdminCarrierPathNode,
} from "@store-builder/api-client";
import { PageHeader } from "@/components/PageHeader";
import { DataState, EmptyBlock } from "@/components/DataState";
import { Mono, Panel, Table, Td, Th } from "@/components/Panel";
import { StatusBadge } from "@/components/StatusBadge";
import { FilterChips, SearchInput } from "@/components/forms";
import { useToast } from "@/components/Toast";
import { useAuth } from "@/context/AuthContext";
import { apiClient } from "@/lib/apiClient";
import { getErrorMessage } from "@/lib/errors";
import { formatNumber } from "@/lib/format";
import { P } from "@/lib/permissions";
import { useAsync } from "@/lib/useAsync";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { getActiveLocale } from "@/i18n/activeLocale";

const STRINGS = {
  en: {
    didUse: "{city} now uses this area for every store.",
    didReset: "{city} is back to name matching.",
    titleOf: "Areas map — {carrier}",
    title: "Areas map",
    description:
      "Where each city of the platform's list sits on this courier's own list, for every store. A store's own choice still wins for that store.",
    carriers: "Carriers",
    cities: "Cities",
    byName: "Matched by name",
    platform: "Platform's choice",
    missing: "Not on the map",
    otherwise: "Stores picked otherwise",
    all: "All",
    search: "Search cities",
    empty: "No city matches.",
    city: "City",
    onList: "On the courier's list",
    picked: "What stores picked",
    back: "Back to name matching",
    stores: "Stores: {n}",
    useAll: "Use for every store",
    showing: "Showing {shown} of {total}. Search or filter to narrow it down.",
  },
  ar: {
    didUse: "أصبحت {city} تستخدم هذه المنطقة لكل المتاجر.",
    didReset: "عادت {city} إلى المطابقة بالاسم.",
    titleOf: "خريطة المناطق: {carrier}",
    title: "خريطة المناطق",
    description: "موضع كل مدينة من قائمة المنصة في قائمة شركة الشحن نفسها، لكل المتاجر. اختيار المتجر نفسه يبقى هو المعتمد له.",
    carriers: "شركات الشحن",
    cities: "المدن",
    byName: "مطابقة بالاسم",
    platform: "اختيار المنصة",
    missing: "ليست على الخريطة",
    otherwise: "متاجر اختارت غيرها",
    all: "الكل",
    search: "ابحث عن مدينة",
    empty: "لا توجد مدينة مطابقة.",
    city: "المدينة",
    onList: "في قائمة شركة الشحن",
    picked: "ما اختارته المتاجر",
    back: "العودة إلى المطابقة بالاسم",
    stores: "المتاجر: {n}",
    useAll: "استخدامها لكل المتاجر",
    showing: "يظهر {shown} من {total}. ابحث أو صفِّ لتضييق القائمة.",
  },
} satisfies Messages;

type Show = "all" | "missing" | "overridden" | "platform";
const SHOWN = 200;

const pathText = (path: AdminCarrierPathNode[]) => path.map((n) => n.name).join(" › ");
const cityName = (area: AdminCarrierArea) => (getActiveLocale() === "ar" ? area.nameAr : "") || area.nameEn;
const samePath = (a: string[], b: string[]) => a.length === b.length && a.every((id, i) => id === b[i]);

/**
 * A courier's areas map for every store (SPEC §17.5 "shipping carriers and
 * city mapping"): where each place of the platform's list sits on the
 * courier's own list. Name matching fills it; where stores keep picking
 * something else, the console can make their pick the default for everyone.
 */
export function CarrierAreasPage() {
  const tx = useT(STRINGS);
  const { code = "" } = useParams();
  const { can } = useAuth();
  const toast = useToast();
  const [country, setCountry] = useState("EG");
  const [show, setShow] = useState<Show>("all");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const { data, loading, error, refresh, setData } = useAsync(() => adminCarrierAreas(apiClient, code, country), [code, country]);
  const canManage = can(P.PROVIDERS_MANAGE);

  const names = useMemo(() => new Map((data?.regions ?? []).map((r) => [r.code, r.nameEn])), [data]);
  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return (data?.regions ?? []).filter((r) => {
      if (r.level !== "city") return false;
      if (show === "missing" && r.shared) return false;
      if (show === "overridden" && r.overriddenBy === 0) return false;
      if (show === "platform" && r.shared?.source !== "manual") return false;
      return !needle || r.nameEn.toLowerCase().includes(needle) || r.nameAr.includes(needle) || r.code.includes(needle);
    });
  }, [data, show, query]);

  function replace(next: AdminCarrierArea) {
    if (data) setData({ ...data, regions: data.regions.map((r) => (r.code === next.code ? next : r)) });
    void refresh({ silent: true });
  }

  async function choose(area: AdminCarrierArea, carrierPath: string[]) {
    setBusy(area.code);
    try {
      const { shared } = await adminCarrierAreaSet(apiClient, code, area.code, carrierPath);
      replace({ ...area, shared });
      toast.success(fmt(tx.didUse, { city: cityName(area) }));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  async function reset(area: AdminCarrierArea) {
    setBusy(area.code);
    try {
      await adminCarrierAreaReset(apiClient, code, area.code);
      replace({ ...area, shared: null });
      toast.success(fmt(tx.didReset, { city: cityName(area) }));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  const counts = data?.counts;
  return (
    <div>
      <PageHeader
        title={data ? fmt(tx.titleOf, { carrier: data.carrier.name }) : tx.title}
        description={tx.description}
        back={{ to: "/carriers", label: tx.carriers }}
      />
      <DataState loading={loading && !data} error={error} onRetry={() => void refresh()}>
        {data && counts && (
          <div className="space-y-4">
            {data.carrier.countries.length > 1 && (
              <FilterChips options={data.carrier.countries.map((c) => ({ value: c, label: c }))} value={country} onChange={setCountry} />
            )}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {[
                [tx.cities, counts.cities],
                [tx.byName, counts.auto],
                [tx.platform, counts.platform],
                [tx.missing, counts.missing],
                [tx.otherwise, counts.overridden],
              ].map(([label, value]) => (
                <div key={label} className="rounded-[var(--radius-card)] bg-paper-raised shadow-[var(--shadow-card)] ring-1 ring-line p-3">
                  <p className="text-xs text-ink-soft">{label}</p>
                  <p className="tabular text-xl font-semibold text-ink">{formatNumber(Number(value))}</p>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <FilterChips<Show>
                options={[
                  { value: "all", label: tx.all, count: counts.cities },
                  { value: "missing", label: tx.missing, count: counts.missing },
                  { value: "overridden", label: tx.otherwise, count: counts.overridden },
                  { value: "platform", label: tx.platform, count: counts.platform },
                ]}
                value={show}
                onChange={setShow}
              />
              <SearchInput value={query} onChange={setQuery} placeholder={tx.search} />
            </div>
            <Panel flush>
              {rows.length === 0 ? (
                <EmptyBlock message={tx.empty} />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <Th>{tx.city}</Th>
                      <Th>{tx.onList}</Th>
                      <Th>{tx.picked}</Th>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.slice(0, SHOWN).map((r) => (
                      <TableRow key={r.code} className="align-top">
                        <Td>
                          <span className="font-medium">{r.nameEn}</span> <span dir="rtl" className="text-ink-soft">{r.nameAr}</span>
                          <p className="text-xs text-ink-soft">{r.parentCode ? names.get(r.parentCode) : ""}</p>
                          <Mono className="mt-1 block w-fit">{r.code}</Mono>
                        </Td>
                        <Td>
                          {r.shared ? (
                            <>
                              <p>{pathText(r.shared.path)}</p>
                              <StatusBadge tone={r.shared.source === "manual" ? "primary" : "neutral"} className="mt-1">
                                {r.shared.source === "manual" ? tx.platform : tx.byName}
                              </StatusBadge>
                              {canManage && r.shared.source === "manual" && (
                                <Button size="sm" variant="ghost" className="ms-2" disabled={busy === r.code} onClick={() => void reset(r)}>
                                  {tx.back}
                                </Button>
                              )}
                            </>
                          ) : (
                            <StatusBadge tone="warning">{tx.missing}</StatusBadge>
                          )}
                        </Td>
                        <Td>
                          {r.storeChoices.length === 0 ? (
                            <span className="text-xs text-ink-soft">—</span>
                          ) : (
                            <ul className="space-y-1.5">
                              {r.storeChoices.map((c) => (
                                <li key={c.carrierPath.join("/")} className="flex flex-wrap items-center gap-2">
                                  <span>{pathText(c.path)}</span>
                                  <span className="text-xs text-ink-soft">
                                    {fmt(tx.stores, { n: c.stores })}
                                  </span>
                                  {canManage && !(r.shared && samePath(r.shared.carrierPath, c.carrierPath)) && (
                                    <Button size="sm" variant="outline" disabled={busy === r.code} onClick={() => void choose(r, c.carrierPath)}>
                                      {tx.useAll}
                                    </Button>
                                  )}
                                </li>
                              ))}
                            </ul>
                          )}
                        </Td>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
              {rows.length > SHOWN && (
                <p className="border-t border-line px-4 py-2 text-xs text-ink-soft">
                  {fmt(tx.showing, { shown: SHOWN, total: formatNumber(rows.length) })}
                </p>
              )}
            </Panel>
          </div>
        )}
      </DataState>
    </div>
  );
}
