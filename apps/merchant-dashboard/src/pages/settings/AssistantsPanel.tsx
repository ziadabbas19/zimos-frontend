import { useState } from "react";
import { ApiError, assistantsServer, developersListApiKeys, developersRevokeApiKey, type ApiKeyDto } from "@store-builder/api-client";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { IconCheck, IconCopy, IconLinkOff, IconSparkle } from "@/components/icons";
import { IconButton } from "@/components/IconButton";
import { BrandMark } from "@/components/BrandMark";
import { DataState } from "@/components/DataState";
import { HelpMark } from "@/components/HelpMark";
import { PlanFeatureNotice } from "@/components/PlanFeatureNotice";
import { Segmented } from "@/components/Segmented";
import { useToast } from "@/components/Toast";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { apiClient } from "@/lib/apiClient";
import { isAssistantKey } from "@/lib/assistantKeys";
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
    howTitle: "How to connect it",
    copyIt: "Copy the connection address above.",
    openPage: "Open its connectors page:",
    openPlugins: "Open its plugins page:",
    press: "Press",
    pasteThen: "Paste the address, then press",
    signIn: "For how it signs in choose, then press Add:",
    named: "Name it Zimos and paste the address under",
    auth: "For authentication choose",
    agree: "Read the notice and accept, then press",
    allow: "A Zimos page opens: choose your store and what it may do, then press Allow.",
    useClaude: "In a chat, ask it for anything once Zimos is turned on in",
    useChatgpt: "In a new chat, type @ and choose Zimos, then ask it for anything.",
    chatgptNote: "ChatGPT opens this on its website, for Business, Enterprise and Edu plans.",
    terminal: "Terminal",
    run: "Run this in the terminal:",
    signInCode: "Inside Claude Code, choose zimos and sign in from",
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
    howTitle: "طريقة الربط",
    copyIt: "انسخ رابط الاتصال من الأعلى.",
    openPage: "افتح صفحة الربط فيه:",
    openPlugins: "افتح صفحة الإضافات فيه:",
    press: "اضغط",
    pasteThen: "الصق الرابط، ثم اضغط",
    signIn: "في طريقة الدخول اختر التالي، ثم اضغط Add:",
    named: "سمِّه Zimos، والصق الرابط تحت",
    auth: "في المصادقة اختر",
    agree: "اقرأ التنبيه ووافق عليه، ثم اضغط",
    allow: "تفتح لك صفحة من زيموس: اختر متجرك والمسموح له، ثم اضغط «سماح».",
    useClaude: "في المحادثة، اطلب منه ما تريد بعد تشغيل Zimos من",
    useChatgpt: "في محادثة جديدة، اكتب @ واختر Zimos، ثم اطلب منه ما تريد.",
    chatgptNote: "يتيح ChatGPT هذا من موقعه، لخطط Business وEnterprise وEdu.",
    terminal: "الطرفية",
    run: "نفّذ هذا الأمر في الطرفية:",
    signInCode: "داخل Claude Code، اختر zimos وسجّل الدخول من",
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

export type Assistant = "claude" | "chatgpt" | "code";
/** What to do, in the reader's language, and what is written on the assistant's own screen, in English whatever the dashboard's language. */
type Step = { say: keyof (typeof STRINGS)["en"]; screen?: string; link?: string };

// Each assistant's own screens (support.claude.com, help.openai.com), read on 2026-12-25.
const STEPS: Record<Exclude<Assistant, "code">, Step[]> = {
  claude: [
    { say: "copyIt" },
    { say: "openPage", screen: "claude.ai → Customize → Connectors", link: "https://claude.ai/customize/connectors" },
    { say: "press", screen: "+ Add → Add custom connector" },
    { say: "pasteThen", screen: "Continue" },
    // Our server registers whoever asks (POST /mcp/oauth/register): there is no client id to type.
    { say: "signIn", screen: "OAuth → Automatic registration (DCR)" },
    { say: "allow" },
    { say: "useClaude", screen: "+ → Connectors" },
  ],
  chatgpt: [
    { say: "copyIt" },
    { say: "openPlugins", screen: "chatgpt.com/plugins", link: "https://chatgpt.com/plugins" },
    { say: "press", screen: "+ → Add custom MCP server" },
    { say: "named", screen: "Connection" },
    { say: "auth", screen: "OAuth" },
    { say: "agree", screen: "Create as a plugin" },
    { say: "allow" },
    { say: "useChatgpt" },
  ],
};
const codeSteps = (url: string): Step[] => [{ say: "run", screen: `claude mcp add --transport http zimos ${url}` }, { say: "signInCode", screen: "/mcp" }, { say: "allow" }];

/**
 * Settings → Developers: the assistants connected to the store and the address
 * another one is given (VITE_MCP_ENABLED). Each is an API key marked `mcp`,
 * shown here instead of among the others; connecting happens on
 * pages/ConnectAssistantPage, started from the assistant.
 */
export function AssistantsPanel({ onForbidden, onChanged, start = "claude" }: { onForbidden: () => void; /** An assistant was disconnected. */ onChanged?: () => void; /** Whose steps are open first. */ start?: Assistant }) {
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
  const [assistant, setAssistant] = useState<Assistant>(start);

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
        <HelpMark>{t.hint}</HelpMark>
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
              <div className="border-t border-line pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 id="connect-steps" className="text-sm font-medium text-ink">
                    {t.howTitle}
                  </h4>
                  <Segmented
                    label={t.howTitle}
                    value={assistant}
                    onChange={setAssistant}
                    options={[
                      { value: "claude", label: "Claude" },
                      { value: "chatgpt", label: "ChatGPT" },
                      { value: "code", label: t.terminal },
                    ]}
                  />
                </div>
                <ol aria-labelledby="connect-steps" className="mt-3 space-y-2.5">
                  {(assistant === "code" ? codeSteps(url) : STEPS[assistant]).map(({ say, screen, link }, index) => (
                    <li key={say} className="flex gap-2.5 text-sm leading-6 text-ink">
                      <span aria-hidden className="tabular mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-semibold text-primary">
                        {index + 1}
                      </span>
                      <span className="min-w-0">
                        {t[say]}{" "}
                        {link ? (
                          <a href={link} target="_blank" rel="noreferrer" className="font-medium text-primary hover:underline">
                            <bdi dir="ltr">{screen}</bdi>
                          </a>
                        ) : (
                          screen && (
                            <code dir="ltr" className="inline-block max-w-full select-all rounded-md bg-paper-sunken px-1.5 font-mono text-xs leading-6 break-words text-ink">
                              {screen}
                            </code>
                          )
                        )}
                      </span>
                    </li>
                  ))}
                </ol>
                {assistant === "chatgpt" && <p className="mt-3 text-xs text-ink-soft">{t.chatgptNote}</p>}
              </div>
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
          onChanged?.();
          void data.refresh({ silent: true });
        }}
      />
    </div>
  );
}
