import { useState, type ReactNode } from "react";
import { Activity, RefreshCw } from "lucide-react";
import { Alert, Button, TableBody, TableHeader, TableRow } from "@store-builder/ui";
import type {
  AdminCarrier,
  AdminCredentialsKeyState,
  AdminPaymentGateway,
  AdminProviderCheck,
} from "@store-builder/api-client";
import { ComingLater } from "@/components/ComingLater";
import { PageHeader } from "@/components/PageHeader";
import { DataState, EmptyBlock } from "@/components/DataState";
import { Mono, Panel, Table, Td, Th } from "@/components/Panel";
import { StatusBadge, type Tone } from "@/components/StatusBadge";
import { useToast } from "@/components/Toast";
import { useAsync } from "@/lib/useAsync";
import { getErrorMessage } from "@/lib/errors";
import * as adminApi from "@/lib/adminApi";
import { formatRelative } from "@/lib/format";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { getActiveLocale } from "@/i18n/activeLocale";

const STRINGS = {
  en: {
    waTitle: "WhatsApp numbers",
    waHelp: "Sending numbers used for order confirmation.",
    waLater: "Managing WhatsApp sender numbers from this console is planned for a later release.",
    present: "Present",
    missing: "Not set",
    invalidKey: "Set, but invalid",
    stores: "stores",
    active: "active",
    invalid: "invalid",
    live: "live",
    test: "test",
    needsMerchant: "Not checkable without a merchant’s credentials.",
    operational: "Operational",
    degraded: "Degraded",
    down: "Down",
    not_checkable: "Not checkable",
    reaches: "Reaches",
    checking: "Checking…",
    check: "Check",
    readOnly:
      "Read-only. Availability comes from the server's environment variables and can only be changed there, followed by a redeploy.",
    cancelApi: "Cancel via API",
    cancelManual: "Manual cancel",
    label: "Carrier label",
    hookShipment: "Webhook per shipment",
    hookAccount: "Account webhook",
    pollBulk: "Status polling (bulk)",
    poll: "Status polling",
    sandbox: "Sandbox for test stores",
    addressLevels: "Address: {levels}",
    enabled: "Enabled",
    beta: "Beta",
    off: "Off",
    connectOnly: "Connect only",
    on: "On",
    carriers: "Carriers",
    carriersHelp: "Courier integrations registered in this backend, and how many stores use them.",
    refresh: "Refresh",
    noCarrier: "No courier adapter is registered in this backend.",
    carrier: "Carrier",
    rollout: "Rollout",
    environment: "Environment",
    capabilities: "Capabilities",
    connections: "Connections",
    health: "Health",
    notRegistered: "Not registered",
    refunds: "Refunds",
    inquiry: "Status inquiry",
    hookAuto: "Webhook set automatically",
    hookPasted: "Webhook pasted by merchant",
    gateways: "Payment gateways",
    gatewaysHelp: "Online payment gateways merchants connect with their own accounts.",
    allAlike:
      "There is no per-gateway switch: every registered gateway is offered alike, so the availability below is the same for all of them.",
    noGateway: "No payment gateway is registered in this backend.",
    gateway: "Gateway",
    availability: "Availability",
  },
  ar: {
    waTitle: "أرقام واتساب",
    waHelp: "أرقام الإرسال المستخدمة لتأكيد الطلبات.",
    waLater: "إدارة أرقام إرسال واتساب من لوحة الإدارة مخطط لها في إصدار لاحق.",
    present: "موجود",
    missing: "غير مُعدّ",
    invalidKey: "مُعدّ لكنه غير صالح",
    stores: "من المتاجر",
    active: "نشط",
    invalid: "غير صالح",
    live: "فعلي",
    test: "تجريبي",
    needsMerchant: "لا يمكن فحصه بلا بيانات تاجر.",
    operational: "يعمل",
    degraded: "أداء متراجع",
    down: "متوقف",
    not_checkable: "لا يمكن فحصه",
    reaches: "يصل إلى",
    checking: "جارٍ الفحص…",
    check: "فحص",
    readOnly: "للعرض فقط. الإتاحة تأتي من متغيرات بيئة الخادم ولا تتغير إلا منها ثم بإعادة النشر.",
    cancelApi: "إلغاء عبر API",
    cancelManual: "إلغاء يدوي",
    label: "بوليصة شركة الشحن",
    hookShipment: "ويب هوك لكل شحنة",
    hookAccount: "ويب هوك للحساب",
    pollBulk: "متابعة الحالة (بالجملة)",
    poll: "متابعة الحالة",
    sandbox: "بيئة تجريبية لمتاجر الاختبار",
    addressLevels: "العنوان: {levels}",
    enabled: "مفعّل",
    beta: "تجريبي",
    off: "مغلق",
    connectOnly: "ربط فقط",
    on: "مفعّل",
    carriers: "شركات الشحن",
    carriersHelp: "تكاملات الشحن المسجّلة في هذا الخادم، وعدد المتاجر التي تستخدمها.",
    refresh: "تحديث",
    noCarrier: "لا توجد شركة شحن مسجّلة في هذا الخادم.",
    carrier: "شركة الشحن",
    rollout: "الإطلاق",
    environment: "إعداد الخادم",
    capabilities: "الإمكانات",
    connections: "الربط",
    health: "الحالة",
    notRegistered: "غير مسجّل",
    refunds: "استرداد",
    inquiry: "استعلام عن الحالة",
    hookAuto: "ويب هوك يُضبط تلقائيًا",
    hookPasted: "ويب هوك يلصقه التاجر",
    gateways: "بوابات الدفع",
    gatewaysHelp: "بوابات الدفع الإلكتروني التي يربطها التجار بحساباتهم.",
    allAlike: "لا يوجد مفتاح لكل بوابة: كل البوابات المسجّلة تُعرض بالتساوي، لذلك الإتاحة أدناه واحدة لها جميعًا.",
    noGateway: "لا توجد بوابة دفع مسجّلة في هذا الخادم.",
    gateway: "البوابة",
    availability: "الإتاحة",
  },
} satisfies Messages;

export type ProviderKind = "carrier" | "payment" | "whatsapp";

export function ProvidersPage({ kind }: { kind: ProviderKind }) {
  const tx = useT(STRINGS);
  if (kind === "carrier") return <CarriersView />;
  if (kind === "payment") return <GatewaysView />;
  return (
    <ComingLater
      title={tx.waTitle}
      description={tx.waHelp}
      summary={tx.waLater}
    />
  );
}

// ---------------------------------------------------------------- shared bits

const KEY_TONE: Record<AdminCredentialsKeyState, Tone> = { present: "success", missing: "danger", invalid: "danger" };
function keyLabels(): Record<AdminCredentialsKeyState, string> {
  const tx = STRINGS[getActiveLocale()];
  return {
    present: tx.present,
    missing: tx.missing,
    invalid: tx.invalidKey,
  };
}

const CHECK_TONE: Record<AdminProviderCheck["status"], Tone> = {
  operational: "success",
  degraded: "warning",
  down: "danger",
  not_checkable: "neutral",
};

function Chips({ items }: { items: string[] }) {
  if (items.length === 0) return <span className="text-ink-soft">—</span>;
  return (
    <div className="flex flex-wrap gap-1">
      {items.map((item) => (
        <StatusBadge key={item} tone="neutral">
          {item}
        </StatusBadge>
      ))}
    </div>
  );
}

function Connections({ c, extra }: { c: { workspaces: number; active: number; invalid: number }; extra?: ReactNode }) {
  const tx = useT(STRINGS);
  return (
    <div className="text-sm">
      <span className="tabular font-semibold">{c.workspaces}</span>{" "}
      <span className="text-ink-soft">{tx.stores}</span>
      <span className="block text-xs text-ink-soft">
        <span className="tabular">{c.active}</span> {tx.active} ·{" "}
        <span className={c.invalid > 0 ? "tabular font-medium text-danger" : "tabular"}>{c.invalid}</span> {tx.invalid}
        {extra}
      </span>
    </div>
  );
}

/** The health-check cell: the last reading taken on this page, and the button. */
function HealthCell({
  checkable,
  target,
  check,
  busy,
  onCheck,
}: {
  checkable: boolean;
  target: string | null;
  check: AdminProviderCheck | undefined;
  busy: boolean;
  onCheck: () => void;
}) {
  const tx = useT(STRINGS);
  if (!checkable) {
    return <span className="text-xs text-ink-soft">{tx.needsMerchant}</span>;
  }
  return (
    <div className="flex flex-col items-start gap-1.5">
      {check ? (
        <>
          <StatusBadge tone={CHECK_TONE[check.status]} dot>
            {tx[check.status]}
            {check.latencyMs !== null && check.status !== "down" ? ` · ${check.latencyMs} ms` : ""}
          </StatusBadge>
          <span className="max-w-64 text-xs text-ink-soft" title={check.detail}>
            {check.detail} <span className="whitespace-nowrap">({formatRelative(check.checkedAt)})</span>
          </span>
        </>
      ) : (
        <span className="text-xs text-ink-soft">
          {tx.reaches} <Mono>{target}</Mono>
        </span>
      )}
      <Button size="xs" variant="outline" disabled={busy} onClick={onCheck}>
        <Activity /> {busy ? tx.checking : tx.check}
      </Button>
    </div>
  );
}

/** Per-row health checks, kept for as long as the page is open. */
function useChecks(run: (code: string) => Promise<AdminProviderCheck>) {
  const toast = useToast();
  const [checks, setChecks] = useState<Record<string, AdminProviderCheck>>({});
  const [busy, setBusy] = useState<Set<string>>(new Set());

  async function check(code: string) {
    setBusy((b) => new Set(b).add(code));
    try {
      const result = await run(code);
      setChecks((c) => ({ ...c, [code]: result }));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy((b) => {
        const next = new Set(b);
        next.delete(code);
        return next;
      });
    }
  }

  return { checks, busy, check };
}


// -------------------------------------------------------------------- carriers

function carrierCapabilities(c: AdminCarrier): string[] {
  const tx = STRINGS[getActiveLocale()];
  const caps = c.capabilities;
  if (!caps) return [];
  const out = [caps.cancel === "api" ? tx.cancelApi : tx.cancelManual];
  if (caps.label) out.push(tx.label);
  if (caps.webhook !== "none") out.push(caps.webhook === "per_shipment" ? tx.hookShipment : tx.hookAccount);
  if (caps.polling) out.push(caps.bulkStatus ? tx.pollBulk : tx.poll);
  if (caps.sandbox) out.push(tx.sandbox);
  out.push(fmt(tx.addressLevels, { levels: caps.addressLevels.join(" › ") }));
  return out;
}

const ROLLOUT_TONE: Record<AdminCarrier["rollout"], Tone> = { enabled: "success", beta: "info", off: "neutral" };
function rolloutLabels(): Record<AdminCarrier["rollout"], string> {
  const tx = STRINGS[getActiveLocale()];
  return { enabled: tx.enabled, beta: tx.beta, off: tx.off };
}

function CarriersView() {
  const tx = useT(STRINGS);
  const { data, loading, error, refresh } = useAsync(() => adminApi.listCarriers(), []);
  const { checks, busy, check } = useChecks(adminApi.checkCarrier);
  const env = data?.environment;

  return (
    <div>
      <PageHeader
        title={tx.carriers}
        description={tx.carriersHelp}
        actions={
          <Button variant="outline" size="sm" onClick={() => void refresh()} disabled={loading}>
            <RefreshCw /> {tx.refresh}
          </Button>
        }
      />
      <DataState loading={loading && !data} error={error} onRetry={() => void refresh()}>
        {env && (
          <Panel title={tx.environment} description={tx.readOnly} className="mb-4">
            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
              <EnvItem label="CARRIERS_ENABLED">
                <Chips items={env.enabled} />
              </EnvItem>
              <EnvItem label="CARRIERS_BETA">
                <Chips items={env.beta} />
              </EnvItem>
              <EnvItem label="CARRIERS_BETA_WORKSPACES">
                <Chips items={env.betaWorkspaces} />
              </EnvItem>
              <EnvItem label="CARRIER_CREDENTIALS_KEY">
                <StatusBadge tone={KEY_TONE[env.credentialsKey]} dot>
                  {keyLabels()[env.credentialsKey]}
                </StatusBadge>
              </EnvItem>
            </dl>
            {env.warnings.length > 0 && (
              <Alert variant="danger" className="mt-3">
                <ul className="list-disc ps-4">
                  {env.warnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </Alert>
            )}
          </Panel>
        )}
        {!data || data.carriers.length === 0 ? (
          <EmptyBlock message={tx.noCarrier} />
        ) : (
          <Panel flush>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <Th>{tx.carrier}</Th>
                  <Th>{tx.rollout}</Th>
                  <Th>{tx.capabilities}</Th>
                  <Th>{tx.connections}</Th>
                  <Th>{tx.health}</Th>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.carriers.map((c) => (
                  <TableRow key={c.code} className="align-top">
                    <Td>
                      <span className="font-medium">{c.name}</span>
                      <Mono className="mt-1 block w-fit">{c.code}</Mono>
                      {!c.registered && (
                        <StatusBadge tone="warning" className="mt-1">
                          {tx.notRegistered}
                        </StatusBadge>
                      )}
                    </Td>
                    <Td className="max-w-60">
                      <StatusBadge tone={ROLLOUT_TONE[c.rollout]} dot>
                        {rolloutLabels()[c.rollout]}
                      </StatusBadge>
                      <p className="mt-1 text-xs text-ink-soft">{c.rolloutDetail}</p>
                    </Td>
                    <Td className="max-w-72">
                      <Chips items={carrierCapabilities(c)} />
                    </Td>
                    <Td>
                      <Connections c={c.connections} />
                    </Td>
                    <Td>
                      <HealthCell
                        checkable={c.healthCheck.checkable}
                        target={c.healthCheck.target}
                        check={checks[c.code]}
                        busy={busy.has(c.code)}
                        onCheck={() => void check(c.code)}
                      />
                    </Td>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Panel>
        )}
      </DataState>
    </div>
  );
}

function EnvItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 space-y-1">
      <dt className="font-mono text-[11px] tracking-wide text-ink-soft">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

// -------------------------------------------------------------------- gateways

const AVAILABILITY_TONE: Record<AdminPaymentGateway["availability"], Tone> = {
  enabled: "success",
  connect_only: "warning",
  off: "neutral",
};
function availabilityLabels(): Record<AdminPaymentGateway["availability"], string> {
  const tx = STRINGS[getActiveLocale()];
  return {
    enabled: tx.enabled,
    connect_only: tx.connectOnly,
    off: tx.off,
  };
}

function gatewayCapabilities(g: AdminPaymentGateway): string[] {
  const tx = STRINGS[getActiveLocale()];
  const caps = g.capabilities;
  if (!caps) return [];
  const out = [...caps.methods.map((m) => m.charAt(0).toUpperCase() + m.slice(1)), ...caps.currencies];
  if (caps.refunds) out.push(tx.refunds);
  if (caps.statusInquiry) out.push(tx.inquiry);
  if (caps.webhook) out.push(caps.webhook.automatic ? tx.hookAuto : tx.hookPasted);
  return out;
}

function GatewaysView() {
  const tx = useT(STRINGS);
  const { data, loading, error, refresh } = useAsync(() => adminApi.listPaymentGateways(), []);
  const { checks, busy, check } = useChecks(adminApi.checkPaymentGateway);
  const env = data?.environment;

  return (
    <div>
      <PageHeader
        title={tx.gateways}
        description={tx.gatewaysHelp}
        actions={
          <Button variant="outline" size="sm" onClick={() => void refresh()} disabled={loading}>
            <RefreshCw /> {tx.refresh}
          </Button>
        }
      />
      <DataState loading={loading && !data} error={error} onRetry={() => void refresh()}>
        {env && (
          <Panel title={tx.environment} description={tx.readOnly} className="mb-4">
            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <EnvItem label="PAYMENTS_ONLINE_ENABLED">
                <StatusBadge tone={env.onlineEnabled ? "success" : "neutral"} dot>
                  {env.onlineEnabled ? tx.on : tx.off}
                </StatusBadge>
              </EnvItem>
              <EnvItem label="GATEWAY_CREDENTIALS_KEY">
                <StatusBadge tone={KEY_TONE[env.credentialsKey]} dot>
                  {keyLabels()[env.credentialsKey]}
                </StatusBadge>
              </EnvItem>
            </dl>
            <p className="mt-3 text-xs text-ink-soft">
              {tx.allAlike}
            </p>
          </Panel>
        )}
        {!data || data.gateways.length === 0 ? (
          <EmptyBlock message={tx.noGateway} />
        ) : (
          <Panel flush>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <Th>{tx.gateway}</Th>
                  <Th>{tx.availability}</Th>
                  <Th>{tx.capabilities}</Th>
                  <Th>{tx.connections}</Th>
                  <Th>{tx.health}</Th>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.gateways.map((g) => (
                  <TableRow key={g.code} className="align-top">
                    <Td>
                      <span className="font-medium">{g.name}</span>
                      <Mono className="mt-1 block w-fit">{g.code}</Mono>
                      {!g.registered && (
                        <StatusBadge tone="warning" className="mt-1">
                          {tx.notRegistered}
                        </StatusBadge>
                      )}
                    </Td>
                    <Td className="max-w-60">
                      <StatusBadge tone={AVAILABILITY_TONE[g.availability]} dot>
                        {availabilityLabels()[g.availability]}
                      </StatusBadge>
                      <p className="mt-1 text-xs text-ink-soft">{g.availabilityDetail}</p>
                    </Td>
                    <Td className="max-w-72">
                      <Chips items={gatewayCapabilities(g)} />
                    </Td>
                    <Td>
                      <Connections
                        c={g.connections}
                        extra={
                          <>
                            <br />
                            <span className="tabular">{g.connections.live}</span> {tx.live} ·{" "}
                            <span className="tabular">{g.connections.test}</span> {tx.test}
                          </>
                        }
                      />
                    </Td>
                    <Td>
                      <HealthCell
                        checkable={g.healthCheck.checkable}
                        target={g.healthCheck.target}
                        check={checks[g.code]}
                        busy={busy.has(g.code)}
                        onCheck={() => void check(g.code)}
                      />
                    </Td>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Panel>
        )}
      </DataState>
    </div>
  );
}
