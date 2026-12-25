import { Card } from "@store-builder/ui";
import { developersListApiKeys } from "@store-builder/api-client";
import { BrandMark } from "@/components/BrandMark";
import { IconCheck, IconChart, IconPage, IconTheme, IconProducts, IconTag } from "@/components/icons";
import { ViewLink } from "@/components/ViewLink";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { apiClient } from "@/lib/apiClient";
import { isAssistantKey } from "@/lib/assistantKeys";
import { MCP_ENABLED } from "@/lib/features";
import { hasPermission } from "@/lib/permissions";
import { revealSearchTarget } from "@/lib/search/reveal";
import { useAsync } from "@/lib/useAsync";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import "./assistantsCard.css";

const STRINGS = {
  en: {
    title: "AI that edits your store for you",
    text: "Write what you want to Claude or ChatGPT, and it does it in your store.",
    products: "Adds products with prices and sizes",
    prices: "Changes prices, stock and descriptions",
    pages: "Builds pages and arranges them",
    look: "Changes your colours and logo",
    numbers: "Answers about your sales and profit",
    connect: "Connect it to your store",
    manage: "Connected: manage it",
  },
  ar: {
    title: "ذكاء اصطناعي يعدّل متجرك بنفسه",
    text: "اكتب ما تريده لـ Claude أو ChatGPT، فينفّذه في متجرك.",
    products: "يضيف المنتجات بصورها وأسعارها ومقاساتها",
    prices: "يعدّل الأسعار والمخزون والأوصاف",
    pages: "ينشئ الصفحات ويرتّب أقسامها",
    look: "يغيّر ألوان المتجر وشعاره",
    numbers: "يجيبك عن مبيعاتك وأرباحك",
    connect: "اربطه بمتجرك",
    manage: "متصل: إدارة الربط",
  },
} satisfies Messages;

/** What it can do here, what changes the store first. Each has its tools in the API (backend modules/mcp/tools): nothing is promised that it has none for. */
const DOES = [
  ["products", IconProducts],
  ["prices", IconTag],
  ["pages", IconPage],
  ["look", IconTheme],
  ["numbers", IconChart],
] as const;

/** Whether Home offers it: the feature is on, and this member may connect an assistant (the API asks the same). */
export function useAssistantsCard(): boolean {
  const { currentWorkspace } = useWorkspace();
  return MCP_ENABLED && hasPermission(currentWorkspace?.permissions, "api_keys.manage");
}

/**
 * Claude or ChatGPT working on the store (VITE_MCP_ENABLED), beside the chart
 * where it is seen without looking for it: it used to be named only under
 * Settings → Developers. The button goes to that very block; once an assistant
 * is connected it manages it. The one pane of real glass on the page
 * (assistantsCard.css).
 */
export function AssistantsCard() {
  const t = useT(STRINGS);
  const workspaceId = useWorkspaceId();
  // A list that can't be read is no reason to hide the way in.
  const connected = useAsync(
    () =>
      developersListApiKeys(apiClient, workspaceId)
        .then(({ apiKeys }) => apiKeys.some((key) => isAssistantKey(key) && !key.revokedAt))
        .catch(() => false),
    [workspaceId]
  );
  return (
    <Card data-slot="assistants-card" className="assistants-card relative min-w-0 gap-0 overflow-hidden p-5 max-sm:p-4">
      {/* What the glass lies over: without colour behind it, it is only white. */}
      <span aria-hidden className="assistants-ball end-[-2.5rem] top-[-3.5rem] size-52" />
      <span aria-hidden className="assistants-ball start-[-4rem] bottom-[-5rem] size-56" />
      <span aria-hidden className="assistants-glass" />
      <div className="relative flex h-full flex-col">
        <div className="flex items-center gap-2.5">
          {["claude", "chatgpt"].map((code) => (
            <span key={code} className="assistants-tile grid size-12 place-items-center rounded-2xl">
              <BrandMark code={code} className="size-7" />
            </span>
          ))}
        </div>
        <h2 className="mt-3.5 text-lg leading-7 font-bold text-ink">{t.title}</h2>
        <p className="mt-1 text-sm leading-6 text-ink">{t.text}</p>
        <ul className="my-4 grid gap-x-6 gap-y-2.5 text-sm leading-5 font-medium text-ink sm:grid-cols-2 xl:grid-cols-1">
          {DOES.map(([key, Glyph]) => (
            <li key={key} className="flex items-start gap-2.5">
              <Glyph aria-hidden className="home-calm size-5 shrink-0" strokeWidth={1.75} />
              {t[key]}
            </li>
          ))}
        </ul>
        <ViewLink
          to="/settings?tab=developers"
          onClick={() => revealSearchTarget("ai-assistants")}
          className="home-main mt-auto inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none sm:max-xl:self-start"
        >
          {connected.data && <IconCheck aria-hidden className="size-4" />}
          {connected.data ? t.manage : t.connect}
        </ViewLink>
      </div>
    </Card>
  );
}
