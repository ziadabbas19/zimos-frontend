import { useState } from "react";
import { ApiError, assistantsServer, developersListApiKeys, developersRevokeApiKey, type ApiKeyDto } from "@store-builder/api-client";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { IconCheck, IconCopy, IconLinkOff, IconSparkle } from "@/components/icons";
import { IconButton } from "@/components/IconButton";
import { BrandMark } from "@/components/BrandMark";
import { DataState } from "@/components/DataState";
import { HelpMark } from "@/components/HelpMark";
import { PlanFeatureNotice } from "@/components/PlanFeatureNotice";
import { useToast } from "@/components/Toast";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { apiClient } from "@/lib/apiClient";
import { useErrorMessage } from "@/lib/errorMessages";
import { useAsync } from "@/lib/useAsync";
import { usePlanFeatures } from "@/lib/usePlanFeatures";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { formatDateTime } from "@/lib/dates";
import { copyOrThrow } from "@/lib/clipboard";

const STRINGS = {
  en: {
    title: "AI assistants",
    hint: "Connect Claude or ChatGPT to your store, then ask it to add products, edit your pages or read your numbers. It works with your own role and never sees customers' details.",
    address: "Your connection address",
    copy: "Copy",
    copied: "Copied",
    how: "Add the address to your assistant, press Connect, then choose what it may do.",
    none: "No assistant is connected yet.",
    lastUsed: "Last used {when}",
    neverUsed: "Never used",
    by: "connected by {name}",
    mayPublish: "may publish",
    disconnect: "Disconnect",
    disconnecting: "Disconnecting…",
    cancel: "Cancel",
    confirmTitle: "Disconnect this assistant?",
    confirmBody: "“{name}” stops reaching your store at once. What it already did stays.",
    disconnected: "Assistant disconnected",
  },
  ar: {
    title: "مساعدات الذكاء الاصطناعي",
    hint: "اربط Claude أو ChatGPT بمتجرك، ثم اطلب منه إضافة منتجات أو تعديل صفحاتك أو قراءة أرقامك. يعمل بصلاحياتك أنت ولا يرى بيانات العملاء.",
    address: "رابط الاتصال",
    copy: "نسخ",
    copied: "تم النسخ",
    how: "أضف الرابط إلى المساعد، واضغط ربط، ثم اختر المسموح له.",
    none: "لا يوجد مساعد مرتبط بعد.",
    lastUsed: "آخر استخدام {when}",
    neverUsed: "لم يُستخدم",
    by: "ربطه {name}",
    mayPublish: "يمكنه النشر",
    disconnect: "فصل",
    disconnecting: "جارٍ الفصل…",
    cancel: "إلغاء",
    confirmTitle: "فصل هذا المساعد؟",
    confirmBody: "يتوقف وصول «{name}» إلى متجرك فورًا. ويبقى ما أنجزه كما هو.",
    disconnected: "تم فصل المساعد",
  },
} satisfies Messages;

// Their own screens are in English whatever the dashboard's language.
const WHERE = [
  ["Claude", "Settings → Connectors → Add custom connector"],
  ["ChatGPT", "Settings → Apps → Advanced → Developer mode → Create app"],
] as const;

export const isAssistantKey = (key: ApiKeyDto) => key.scopes.includes("mcp");

/**
 * Settings → Developers: the assistants connected to the store and the address
 * another one is given (VITE_MCP_ENABLED). Each is an API key marked `mcp`,
 * shown here instead of among the others; connecting happens on
 * pages/ConnectAssistantPage, started from the assistant.
 */
export function AssistantsPanel({ onForbidden }: { onForbidden: () => void }) {
  const t = useT(STRINGS);
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const minting = !usePlanFeatures().gated("api_access");
  const data = useAsync(async () => {
    try {
      const [server, { apiKeys }] = await Promise.all([assistantsServer(apiClient, workspaceId), developersListApiKeys(apiClient, workspaceId)]);
      return { url: server.url, assistants: apiKeys.filter((key) => isAssistantKey(key) && !key.revokedAt) };
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) onForbidden();
      throw err;
    }
  }, [workspaceId]);
  const [leaving, setLeaving] = useState<ApiKeyDto | null>(null);
  const [copied, setCopied] = useState(false);

  const url = data.data?.url ?? "";
  const assistants = data.data?.assistants ?? [];

  async function copy() {
    try {
      await copyOrThrow(url);
      setCopied(true);
    } catch {
      // No clipboard permission: the text is selectable, so it can still be copied by hand.
    }
  }

  return (
    <div data-search-anchor="ai-assistants">
      <div className="flex items-center gap-1.5">
        <h3 className="font-medium text-ink">{t.title}</h3>
        <BrandMark code="claude" />
        <BrandMark code="chatgpt" />
        <HelpMark>
          {t.hint} {t.how}
        </HelpMark>
      </div>

      {!minting && <PlanFeatureNotice feature="api_access" className="mt-3" />}

      <div className="mt-3">
        <DataState loading={data.loading} error={data.error} empty={false} onRetry={() => void data.refresh()}>
          {minting && (
            <div className="space-y-3 rounded-md border border-line p-3">
              <div>
                <p className="mb-1 text-xs font-medium text-ink-soft">{t.address}</p>
                <div className="flex items-center gap-2 rounded-md border border-line bg-paper p-2">
                  <code dir="ltr" className="min-w-0 flex-1 select-all break-all font-mono text-xs text-ink">
                    {url}
                  </code>
                  <IconButton icon={copied ? IconCheck : IconCopy} label={copied ? t.copied : t.copy} onClick={() => void copy()} />
                </div>
              </div>
              <dl className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2.5 text-xs text-ink-soft">
                {WHERE.map(([name, path]) => (
                  <div key={name} className="contents">
                    <dt className="flex">
                      <BrandMark code={name} />
                    </dt>
                    <dd>
                      <bdi dir="ltr">{path}</bdi>
                    </dd>
                  </div>
                ))}
                <dt className="flex">
                  <BrandMark code="claude" label="Claude Code" />
                </dt>
                <dd>
                  <code dir="ltr" className="select-all break-all font-mono">
                    claude mcp add --transport http zimos {url}
                  </code>
                </dd>
              </dl>
            </div>
          )}

          {assistants.length === 0 ? (
            <p className="mt-3 text-sm text-ink-soft">{t.none}</p>
          ) : (
            <ul className="mt-3 divide-y divide-line rounded-md border border-line">
              {assistants.map((key) => (
                <li key={key.id} className="flex flex-wrap items-center gap-3 p-3">
                  <BrandMark code={key.name} fallback={<IconSparkle className="size-5 shrink-0 text-ink-soft" aria-hidden />} />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-ink">{key.name}</p>
                    <p className="text-xs text-ink-soft">
                      {[
                        key.lastUsedAt ? fmt(t.lastUsed, { when: formatDateTime(key.lastUsedAt) }) : t.neverUsed,
                        key.createdBy.fullName ? fmt(t.by, { name: key.createdBy.fullName }) : "",
                        key.scopes.includes("store:publish") ? t.mayPublish : "",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <IconButton icon={IconLinkOff} label={t.disconnect} className="text-danger hover:bg-danger-soft" onClick={() => setLeaving(key)} />
                </li>
              ))}
            </ul>
          )}
        </DataState>
      </div>

      <ConfirmDialog
        open={leaving !== null}
        title={t.confirmTitle}
        description={leaving ? fmt(t.confirmBody, { name: leaving.name }) : undefined}
        confirmLabel={t.disconnect}
        cancelLabel={t.cancel}
        busyLabel={t.disconnecting}
        destructive
        onCancel={() => setLeaving(null)}
        onConfirm={async () => {
          if (!leaving) return;
          try {
            await developersRevokeApiKey(apiClient, workspaceId, leaving.id);
          } catch (err) {
            throw new Error(errorMessage(err));
          }
          setLeaving(null);
          toast.success(t.disconnected);
          void data.refresh({ silent: true });
        }}
      />
    </div>
  );
}
