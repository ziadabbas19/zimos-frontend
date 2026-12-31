import { useCallback, useMemo, useRef, useState } from "react";
import { Info, RefreshCw } from "lucide-react";
import { Alert, Button, ZLoader } from "@store-builder/ui";
import { PageHeader } from "@/components/PageHeader";
import { DataState } from "@/components/DataState";
import { Mono, Panel } from "@/components/Panel";
import { Status } from "@/components/StatusBadge";
import { useAsync } from "@/lib/useAsync";
import * as adminApi from "@/lib/adminApi";
import type { SystemHealthReport, SystemService, SystemServiceStatus } from "@/lib/adminApi";
import { formatDateTime, formatNumber, formatRelative } from "@/lib/format";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { getActiveLocale } from "@/i18n/activeLocale";

const STRINGS = {
  en: {
    response: "Response time",
    ms: "{n} ms",
    checked: "Checked",
    uptime: "30-day uptime",
    incident: "Last incident",
    dDefault: "Service checks for the platform's dependencies.",
    dProbe: "Checked from your browser just now. Nothing here is cached or recorded.",
    dCached: "Probed on the server. These readings came from its cache — Re-check forces a fresh probe.",
    dFresh: "Probed on the server, just now. Re-check probes again.",
    title: "System health",
    checking: "Checking…",
    recheck: "Re-check",
    direct: "Per-service reporting isn’t available, so direct probes are shown.",
    answered: "answered:",
    fallback:
      "Falling back to the two health endpoints the backend serves at its root, checked from your browser. They cover the API process and its database, and nothing else.",
    notChecked: "Not checked",
    notCheckedHelp: "Dependencies this console currently has no way to observe.",
    partial:
      "These are reachable only from the server, so their state is unknown here. Treat the tiles above as a partial view, not an all-clear.",
    notConfigured:
      "“Not configured” means the integration is switched off in this environment, so nothing was probed. It is a statement about the deployment, not a fault. Read the tile’s detail line for which setting turned it off.",
    unknownHelp:
      "A check that gets no answer is reported as “Unknown” rather than “Down”: from the browser, an outage and a request blocked before it ever left (CORS, network, an ad-blocker) look identical. Confirm from the server before acting on it.",
  },
  ar: {
    response: "زمن الاستجابة",
    ms: "{n} مللي ثانية",
    checked: "وقت الفحص",
    uptime: "التشغيل خلال 30 يومًا",
    incident: "آخر عطل",
    dDefault: "فحوصات الخدمات التي تعتمد عليها المنصة.",
    dProbe: "فُحصت من متصفحك الآن. لا شيء هنا محفوظ أو مسجّل.",
    dCached: "فُحصت على الخادم. هذه القراءات محفوظة لديه، وزر إعادة الفحص يجري فحصًا جديدًا.",
    dFresh: "فُحصت على الخادم الآن. زر إعادة الفحص يفحص من جديد.",
    title: "حالة النظام",
    checking: "جارٍ الفحص…",
    recheck: "إعادة الفحص",
    direct: "تقرير كل خدمة غير متاح، لذلك تظهر فحوصات مباشرة.",
    answered: "أجاب:",
    fallback: "نعتمد بدلًا منه على نقطتي الفحص في الخادم، من متصفحك. تغطيان خدمة API وقاعدة بياناتها فقط.",
    notChecked: "لم تُفحص",
    notCheckedHelp: "خدمات لا تستطيع لوحة الإدارة متابعتها حاليًا.",
    partial:
      "لا يمكن الوصول إليها إلا من الخادم، لذلك حالتها غير معروفة هنا. اعتبر البطاقات أعلاه صورة جزئية، لا تأكيدًا بأن كل شيء سليم.",
    notConfigured:
      "\"غير مُعدّ\" تعني أن التكامل مغلق في هذه البيئة فلم يُفحص شيء. هذا وصف للنشر لا عطل. اقرأ سطر التفاصيل في البطاقة لمعرفة الإعداد الذي أغلقه.",
    unknownHelp:
      "الفحص الذي لا يصله رد يظهر \"غير معروف\" لا \"متوقف\": من المتصفح يبدو العطل والطلب المحجوب قبل خروجه (CORS أو الشبكة أو مانع الإعلانات) متطابقين. تأكد من الخادم قبل أن تتصرف.",
  },
} satisfies Messages;

/**
 * Worst reading wins, so a single bad service can't be averaged away.
 *
 * `not_configured` services are set aside first rather than ranked: a switched
 * off integration is not a fault, so it must not drag the headline down — and
 * it must not prop it up either. A board whose every tile is switched off has
 * measured nothing, and says so instead of reporting "Operational".
 */
function overallStatus(services: SystemService[]): SystemServiceStatus {
  const probed = services.filter((svc) => svc.status !== "not_configured");
  if (probed.length === 0) return "not_configured";
  for (const s of ["down", "degraded", "unknown"] as const) {
    if (probed.some((svc) => svc.status === s)) return s;
  }
  return "operational";
}

function ServiceTile({ service }: { service: SystemService }) {
  const tx = useT(STRINGS);
  return (
    <Panel
      title={service.name}
      actions={<Status value={service.status} />}
      // Only the browser-side probes know which check they ran. The server
      // reports outcomes, so its tiles carry no line here rather than a
      // plausible-looking one this console invented.
      description={service.description ? <Mono>{service.description}</Mono> : undefined}
    >
      <p className="text-sm text-ink">{service.detail}</p>
      <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-xs text-ink-soft">
        <div className="flex gap-1.5">
          <dt>{tx.response}</dt>
          <dd className="tabular font-medium text-ink">
            {service.latencyMs === null ? "—" : fmt(tx.ms, { n: formatNumber(service.latencyMs) })}
          </dd>
        </div>
        <div className="flex gap-1.5">
          <dt>{tx.checked}</dt>
          <dd className="font-medium text-ink" title={formatDateTime(service.checkedAt)}>
            {formatRelative(service.checkedAt)}
          </dd>
        </div>
        {/* Uptime and incident history only ever render when the server sends
            them. The fallback has no history to draw on, and an invented
            "100%" would be read as a measurement. */}
        {service.uptime30d !== null && (
          <div className="flex gap-1.5">
            <dt>{tx.uptime}</dt>
            <dd className="tabular font-medium text-ink">
              {(service.uptime30d * 100).toFixed(2)}%
            </dd>
          </div>
        )}
        {service.lastIncidentAt !== null && (
          <div className="flex gap-1.5">
            <dt>{tx.incident}</dt>
            <dd className="font-medium text-ink" title={service.lastIncidentSummary ?? undefined}>
              {formatRelative(service.lastIncidentAt)}
            </dd>
          </div>
        )}
      </dl>
    </Panel>
  );
}

/**
 * What the readings on screen actually are — which is not one fixed sentence.
 *
 * A page load takes whatever the server has, which may be a reading it cached
 * moments ago; Re-check forces a fresh probe; and when the endpoint can't be
 * reached at all the numbers come from this browser instead. Stating any one
 * of those unconditionally would be wrong two thirds of the time.
 */
function sourceDescription(report: SystemHealthReport | null): string {
  const tx = STRINGS[getActiveLocale()];
  if (!report) return tx.dDefault;
  if (report.source === "probe") {
    return tx.dProbe;
  }
  return report.cached
    ? tx.dCached
    : tx.dFresh;
}

export function SystemHealthPage() {
  const tx = useT(STRINGS);
  // `useAsync` re-runs one loader, so the re-check switches which call that
  // loader makes rather than opening a second request path — the stale-call
  // guard and the 401/403 handling stay in one place.
  const forceFresh = useRef(false);
  const { data, loading, error, refresh } = useAsync(() => {
    const fresh = forceFresh.current;
    forceFresh.current = false;
    return fresh ? adminApi.recheckSystemHealth() : adminApi.loadSystemHealth();
  }, []);
  const [rechecking, setRechecking] = useState(false);

  const services = useMemo(() => data?.services ?? [], [data]);
  const overall = useMemo(() => overallStatus(services), [services]);
  const busy = loading || rechecking;

  // A re-check refreshes silently so the current readings stay on screen
  // instead of collapsing to the Z loader — but `useAsync` leaves `loading`
  // false throughout a silent refresh, so the button needs its own busy
  // state. Without it the control looks inert, and an admin who clicks
  // again fires a second round of real third-party probes.
  const recheck = useCallback(async () => {
    forceFresh.current = true;
    setRechecking(true);
    try {
      await refresh({ silent: true });
    } finally {
      setRechecking(false);
    }
  }, [refresh]);

  return (
    <div>
      <PageHeader
        title={tx.title}
        titleBadge={services.length > 0 ? <Status value={overall} /> : undefined}
        description={sourceDescription(data)}
        actions={
          <Button variant="outline" size="sm" onClick={() => void recheck()} disabled={busy}>
            {busy ? <ZLoader size="sm" /> : <RefreshCw />} {busy ? tx.checking : tx.recheck}
          </Button>
        }
      />
      <DataState loading={loading} error={error} onRetry={() => void refresh()}>
        {data && (
          <div className="space-y-4">
            {data.source === "probe" && (
              <Alert variant="info">
                <Info aria-hidden />
                <span className="font-medium">
                  {tx.direct}
                </span>
                <span className="text-ink-soft">
                  <Mono>GET /admin/system/services</Mono> {tx.answered}{" "}
                  <span className="text-ink">{data.endpointError}</span> {tx.fallback}
                </span>
              </Alert>
            )}

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {services.map((s) => (
                <ServiceTile key={s.id} service={s} />
              ))}
            </div>

            {data.source === "probe" && (
              <Panel
                title={tx.notChecked}
                description={tx.notCheckedHelp}
              >
                <ul className="flex flex-wrap gap-2">
                  {adminApi.UNPROBED_DEPENDENCIES.map((d) => (
                    <li
                      key={d}
                      className="rounded-full border border-line bg-paper px-2.5 py-1 text-xs text-ink-soft"
                    >
                      {d}
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs text-ink-soft">
                  {tx.partial}
                </p>
              </Panel>
            )}

            {services.some((s) => s.status === "not_configured") && (
              <p className="text-xs text-ink-soft">
                {tx.notConfigured}
              </p>
            )}

            {overall === "unknown" && (
              <p className="text-xs text-ink-soft">
                {tx.unknownHelp}
              </p>
            )}
          </div>
        )}
      </DataState>
    </div>
  );
}
