import { useState, type FormEvent, type ReactNode } from "react";
import { Alert, Button, Card } from "@store-builder/ui";
import { developersCreateWebhook, developersDeleteWebhook, developersTestWebhook } from "@store-builder/api-client";
import { CopyButton } from "@/components/CopyButton";
import { TextField } from "@/components/Field";
import { useToast } from "@/components/Toast";
import { useLocale, useT, type Messages } from "@/i18n/LocaleContext";
import { apiClient } from "@/lib/apiClient";
import { useErrorMessage } from "@/lib/errorMessages";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { SHEET_EVENTS, SHEET_STRINGS, isWebAppUrl, newSheetToken, sheetScript } from "./googleSheetsScript";

const STRINGS = {
  en: {
    title: "Connect your sheet",
    lead: "Takes about three minutes, once. No code to write.",
    open: "Open your sheet, then press",
    paste: "Delete what is there, paste this script, and save.",
    copy: "Copy the script",
    see: "See the script",
    deploy: "Press",
    deployAs: "then choose these two, and press Deploy:",
    allow: "Google asks for your permission and may say the app is not verified: it is your own script, on your own sheet. Press",
    url: "Copy the web app URL and paste it here",
    urlHint: "It starts with https://script.google.com and ends with /exec",
    urlBad: "This is not a web app address. Copy the one that ends with /exec, from Deploy → Manage deployments.",
    connect: "Connect the sheet",
    connecting: "Connecting…",
    done: "Your sheet is connected. Open it: the orders page is there now. If it is not, paste the script again and deploy it once more.",
    refused: "Google refused the address. Make sure “Who has access” is Anyone, then deploy again and paste the new address.",
    fromNow: "Orders from now on are added. Older ones are exported from the Orders page.",
  },
  ar: {
    title: "اربط جدولك",
    lead: "حوالي ثلاث دقائق، مرة واحدة. دون كتابة أي كود.",
    open: "افتح جدولك، ثم اضغط",
    paste: "امسح الموجود، والصق هذا السكربت، ثم احفظ.",
    copy: "نسخ السكربت",
    see: "عرض السكربت",
    deploy: "اضغط",
    deployAs: "ثم اختر هذين الخيارين، واضغط Deploy:",
    allow: "يطلب Google إذنك وقد يقول إن التطبيق غير موثّق: هو سكربتك أنت على جدولك أنت. اضغط",
    url: "انسخ رابط Web app والصقه هنا",
    urlHint: "يبدأ بـ https://script.google.com وينتهي بـ \u2066/exec\u2069",
    urlBad: "هذا ليس رابط Web app. انسخ الرابط الذي ينتهي بـ \u2066/exec\u2069 من Deploy ← Manage deployments.",
    connect: "ربط الجدول",
    connecting: "جارٍ الربط…",
    done: "تم ربط جدولك. افتحه: ستجد صفحة الطلبات. إن لم تجدها، فالصق السكربت من جديد وانشره مرة أخرى.",
    refused: "رفض Google الرابط. تأكد أن Who has access هو Anyone، ثم انشر من جديد والصق الرابط الجديد.",
    fromNow: "تُضاف الطلبات من الآن فصاعدًا. القديمة تُصدَّر من صفحة الطلبات.",
  },
} satisfies Messages;

/**
 * The token of a connection not finished yet. Kept on this device: the script
 * is pasted on Google's page, and a dashboard reloaded meanwhile must come
 * back with the token that script already holds.
 */
const draftKey = (workspaceId: string) => `zimos.sheetToken.${workspaceId}`;

function draftToken(workspaceId: string): string {
  const fresh = newSheetToken();
  try {
    const kept = localStorage.getItem(draftKey(workspaceId));
    if (kept && /^[0-9a-f]{48}$/.test(kept)) return kept;
    localStorage.setItem(draftKey(workspaceId), fresh);
  } catch {
    // Private mode: the token lasts as long as the page is open.
  }
  return fresh;
}

/** Google Sheets: the steps on Google's side, then the address back here. It is an ordinary webhook address (SHEET_EVENTS). */
export function GoogleSheetsSetup({ onConnected }: { onConnected: () => void }) {
  const t = useT(STRINGS);
  const words = useT(SHEET_STRINGS);
  const { dir } = useLocale();
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const [token, setToken] = useState(() => draftToken(workspaceId));
  const [url, setUrl] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const script = sheetScript(token, words, dir === "rtl");

  async function connect(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!isWebAppUrl(url)) {
      setProblem(t.urlBad);
      return;
    }
    setBusy(true);
    try {
      const { endpoint } = await developersCreateWebhook(apiClient, workspaceId, { url: `${url.trim()}?token=${token}`, events: SHEET_EVENTS });
      const test = await developersTestWebhook(apiClient, workspaceId, endpoint.id).catch(() => null);
      if (test?.status !== "delivered") {
        // An address that does not work is not left behind to fail on every order.
        await developersDeleteWebhook(apiClient, workspaceId, endpoint.id).catch(() => undefined);
        setError(t.refused);
        return;
      }
      try {
        localStorage.removeItem(draftKey(workspaceId));
      } catch {
        // Nothing was kept.
      }
      // Another sheet gets a token of its own.
      setToken(draftToken(workspaceId));
      setUrl("");
      toast.success(t.done);
      onConnected();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="gap-0 p-4 sm:p-5">
      <h2 className="text-base font-semibold text-ink">{t.title}</h2>
      <p className="mt-1 text-sm text-ink-soft">{t.lead}</p>
      <ol className="mt-5 space-y-5">
        <Step n={1}>
          {t.open} <Screen>Extensions → Apps Script</Screen>
        </Step>
        <Step n={2}>
          {t.paste}
          <div className="mt-2.5">
            <CopyButton value={script} label={t.copy} />
          </div>
          <details className="mt-2.5">
            <summary className="w-fit cursor-pointer text-[13px] font-medium text-primary">{t.see}</summary>
            <pre dir="ltr" className="mt-2 max-h-72 overflow-auto rounded-lg border border-line bg-paper p-3 font-mono text-xs leading-5 text-ink select-all">
              {script}
            </pre>
          </details>
        </Step>
        <Step n={3}>
          {t.deploy} <Screen>Deploy → New deployment → Web app</Screen> {t.deployAs}
          <span className="mt-2 flex flex-wrap gap-2">
            <Screen>Execute as: Me</Screen>
            <Screen>Who has access: Anyone</Screen>
          </span>
        </Step>
        <Step n={4}>
          {t.allow} <Screen>Advanced → Go to … → Allow</Screen>
        </Step>
        <Step n={5}>
          <form onSubmit={connect} noValidate className="space-y-3">
            <TextField
              label={t.url}
              note={t.urlHint}
              type="url"
              dir="ltr"
              placeholder="https://script.google.com/macros/s/…/exec"
              value={url}
              error={problem ?? undefined}
              onChange={(e) => {
                setUrl(e.target.value);
                setProblem(null);
              }}
            />
            {error && <Alert variant="danger">{error}</Alert>}
            <Button type="submit" disabled={busy || url.trim() === ""}>
              {busy ? t.connecting : t.connect}
            </Button>
          </form>
        </Step>
      </ol>
      <p className="mt-5 border-t border-line pt-4 text-[13px] leading-5 text-ink-soft">{t.fromNow}</p>
    </Card>
  );
}

export function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <li className="flex gap-3 text-sm leading-6 text-ink">
      <span aria-hidden className="tabular mt-0.5 grid size-5.5 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-semibold text-primary">
        {n}
      </span>
      <div className="min-w-0 flex-1">{children}</div>
    </li>
  );
}

/** What is written on the other service's own screen, in English whatever the dashboard's language. */
export function Screen({ children }: { children: ReactNode }) {
  return (
    <code dir="ltr" className="inline-block max-w-full rounded-md bg-paper-sunken px-1.5 font-mono text-xs leading-6 break-words text-ink">
      {children}
    </code>
  );
}
