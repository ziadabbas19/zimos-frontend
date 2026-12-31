import { useEffect, useId, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Alert, Button, Label, ZLoader } from "@store-builder/ui";
import { assistantsAllow, assistantsDescribeClient, assistantsServer } from "@store-builder/api-client";
import { IconLinkOff, IconVerified } from "@/components/icons";
import { brandOf } from "@/components/brandIcons";
import { BrandLogo } from "@/components/BrandMark";
import { Select } from "@/components/Select";
import { useAuth } from "@/context/AuthContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import { apiClient } from "@/lib/apiClient";
import { FIRST_ACCESS, scopesOf } from "@/lib/assistantAccess";
import { useErrorMessage } from "@/lib/errorMessages";
import { clearPendingAssistant } from "@/lib/pendingAssistant";
import { hasPermission } from "@/lib/permissions";
import { useAsync } from "@/lib/useAsync";
import { APPS_ENABLED } from "@/lib/features";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { StoresUnavailable } from "@/routes/RequireWorkspace";
import { AssistantAccessPicker } from "./settings/AssistantAccessPicker";
import { AUTH_SUBMIT, AuthBusy, AuthHeading, AuthShell } from "./AuthShell";

const STRINGS = {
  en: {
    loading: "Opening the connection…",
    title: "Connect {name} to your store",
    asks: "It asks to work on your store for you. You'll go back to {site} after this.",
    asksLocal: "It asks to work on your store for you. The request came from a program on this device.",
    notYou: "Didn't start this yourself? Press Cancel.",
    signedInAs: "Signed in as {email}",
    store: "Store",
    may: "What it may do",
    allow: "Allow",
    allowing: "Connecting…",
    cancel: "Cancel",
    revoke: APPS_ENABLED ? "You can change this or disconnect it at any time from its page in Apps." : "You can change this or disconnect it at any time from Settings → API keys and webhooks.",
    doneTitle: "Connected",
    done: "Go back to {name}. You can close this page.",
    badTitle: "This connection link isn't valid",
    bad: "Go back to your assistant and press Connect again.",
    noStoreTitle: "No store to connect",
    noStore: "Only a store's owner or manager can connect an assistant to it.",
  },
  ar: {
    loading: "جارٍ فتح الربط…",
    title: "ربط {name} بمتجرك",
    asks: "يطلب العمل على متجرك نيابةً عنك. ستعود إلى {site} بعد هذه الخطوة.",
    asksLocal: "يطلب العمل على متجرك نيابةً عنك. جاء الطلب من برنامج على هذا الجهاز.",
    notYou: "لم تبدأ هذا بنفسك؟ اضغط إلغاء.",
    signedInAs: "مسجّل الدخول باسم {email}",
    store: "المتجر",
    may: "ما المسموح له",
    allow: "سماح",
    allowing: "جارٍ الربط…",
    cancel: "إلغاء",
    revoke: APPS_ENABLED ? "يمكنك تغيير هذا أو فصله في أي وقت من صفحته في التطبيقات." : "يمكنك تغيير هذا أو فصله في أي وقت من الإعدادات ← مفاتيح API وروابط الربط.",
    doneTitle: "تم الربط",
    done: "ارجع إلى {name}. يمكنك إغلاق هذه الصفحة.",
    badTitle: "رابط الربط غير صالح",
    bad: "ارجع إلى المساعد واضغط ربط مرة أخرى.",
    noStoreTitle: "لا يوجد متجر للربط",
    noStore: "صاحب المتجر أو مديره فقط يمكنه ربط مساعد به.",
  },
} satisfies Messages;

const TRUSTED_SITES = ["claude.ai", "claude.com", "chatgpt.com"];

/**
 * /connect/assistant: where Claude, ChatGPT or another assistant sends the
 * merchant to be let into a store (the authorization_endpoint of the backend's
 * modules/mcp). They pick the store and what it may do; Allow makes a one-time
 * code and sends the browser back with it. Publishing starts off.
 */
export function ConnectAssistantPage() {
  const t = useT(STRINGS);
  const errorMessage = useErrorMessage();
  const storeId = useId();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const { workspaces, currentWorkspace, loading, error: storesError } = useWorkspace();

  useEffect(clearPendingAssistant, []);

  const clientId = params.get("client_id") ?? "";
  const redirectUri = params.get("redirect_uri") ?? "";
  const codeChallenge = params.get("code_challenge") ?? "";
  const state = params.get("state") ?? "";
  const complete = Boolean(clientId && redirectUri && codeChallenge) && params.get("response_type") === "code" && params.get("code_challenge_method") === "S256";

  const stores = workspaces.filter((w) => hasPermission(w.permissions, "api_keys.manage"));
  const [picked, setPicked] = useState<string | null>(null);
  const store = stores.find((w) => w.id === (picked ?? currentWorkspace?.id)) ?? stores[0];
  const anyStoreId = stores[0]?.id;

  // Who is asking and what it can be allowed are the same for every store of theirs.
  const client = useAsync(
    async () => {
      if (!complete || !anyStoreId) return null;
      const [asking, { scopes: offered }] = await Promise.all([assistantsDescribeClient(apiClient, anyStoreId, { clientId, redirectUri }), assistantsServer(apiClient, anyStoreId)]);
      return { ...asking, offered };
    },
    [complete, anyStoreId, clientId, redirectUri]
  );

  const [access, setAccess] = useState(FIRST_ACCESS);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  if (!complete) return <Problem title={t.badTitle} body={t.bad} />;
  if (loading || (anyStoreId && client.loading)) {
    return (
      <AuthShell side>
        <AuthBusy>{t.loading}</AuthBusy>
      </AuthShell>
    );
  }
  if (storesError && workspaces.length === 0) return <StoresUnavailable />;
  if (!store) return <Problem title={t.noStoreTitle} body={t.noStore} />;
  if (client.error || !client.data) return <Problem title={t.badTitle} body={t.bad} />;

  const { name, returnsTo, local, offered } = client.data;
  // By the address it goes back to, never by the name it gives itself: a logo says "this is really them".
  const site = local ? undefined : TRUSTED_SITES.find((host) => returnsTo === host || returnsTo.endsWith(`.${host}`));
  const known = site ? brandOf(site) : undefined;
  const scopes = scopesOf(access, offered);

  async function allow() {
    setBusy(true);
    setError(null);
    try {
      const { redirectTo } = await assistantsAllow(apiClient, store.id, { clientId, redirectUri, codeChallenge, state, scopes });
      setDone(true);
      window.location.assign(redirectTo);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  // The address was checked with the client above, so going back to it is safe.
  function cancel() {
    const back = new URL(redirectUri);
    back.searchParams.set("error", "access_denied");
    if (state) back.searchParams.set("state", state);
    window.location.assign(back.toString());
  }

  if (done) {
    return (
      <AuthShell side>
        <AuthHeading title={t.doneTitle} icon={<IconVerified aria-hidden />} tone="success">
          {fmt(t.done, { name })}
        </AuthHeading>
      </AuthShell>
    );
  }

  return (
    <AuthShell side>
      <AuthHeading title={fmt(t.title, { name })} icon={known && <BrandLogo brand={known} />}>{local ? t.asksLocal : fmt(t.asks, { site: returnsTo })}</AuthHeading>
      <p className="mt-2 text-sm text-ink-soft">{t.notYou}</p>

      <div className="mt-6 space-y-5">
        <div className="space-y-1.5">
          <Label htmlFor={storeId}>{t.store}</Label>
          <Select id={storeId} value={store.id} onChange={(e) => setPicked(e.target.value)}>
            {stores.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </Select>
          {user?.email && <p className="text-xs text-ink-soft">{fmt(t.signedInAs, { email: user.email })}</p>}
        </div>

        <AssistantAccessPicker label={t.may} value={access} onChange={setAccess} offered={offered} />

        {error && <Alert variant="danger">{error}</Alert>}

        <div className="flex flex-col gap-3">
          <Button className={AUTH_SUBMIT} onClick={() => void allow()} disabled={busy || scopes.length === 0}>
            {busy ? <ZLoader size="sm" /> : null}
            {busy ? t.allowing : t.allow}
          </Button>
          <Button variant="secondary" className={AUTH_SUBMIT} onClick={cancel} disabled={busy}>
            {t.cancel}
          </Button>
        </div>
        <p className="text-xs text-ink-soft">{t.revoke}</p>
      </div>
    </AuthShell>
  );
}

function Problem({ title, body }: { title: string; body: string }) {
  return (
    <AuthShell side>
      <AuthHeading title={title} icon={<IconLinkOff aria-hidden />} tone="danger">
        <span role="alert">{body}</span>
      </AuthHeading>
    </AuthShell>
  );
}
