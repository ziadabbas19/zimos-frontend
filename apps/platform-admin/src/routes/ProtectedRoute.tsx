import { useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button, ZLoader } from "@store-builder/ui";
import { PageLoader } from "@/components/DataState";
import { useT, type Messages } from "@/i18n/LocaleContext";

const STRINGS = {
  en: {
    title: "We couldn't load your account",
    body: "You're still signed in. The connection to Zimos dropped or the server is busy. Try again in a moment.",
    retry: "Try again",
  },
  ar: {
    title: "تعذر تحميل حسابك",
    body: "ما زلت مسجل الدخول. انقطع الاتصال بزيموس أو الخادم مشغول. حاول مرة أخرى بعد قليل.",
    retry: "حاول مرة أخرى",
  },
} satisfies Messages;

export function ProtectedRoute() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === "loading") {
    return (
      <div className="min-h-screen">
        <PageLoader />
      </div>
    );
  }

  if (status === "guest") {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  // Signed in, but the account couldn't be read (429, a 5xx, offline): the
  // session stays, and the page offers to try again.
  if (status === "unavailable") return <AccountUnavailable />;

  return <Outlet />;
}

function AccountUnavailable() {
  const tx = useT(STRINGS);
  const { retry } = useAuth();
  const [busy, setBusy] = useState(false);

  async function tryAgain() {
    setBusy(true);
    try {
      await retry();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div role="alert" className="w-full max-w-sm rounded-[var(--radius-card)] border border-line bg-paper-raised p-6 text-center shadow-sm">
        <h1 className="font-display text-lg font-medium text-ink">{tx.title}</h1>
        <p className="mt-2 text-sm text-ink-soft">
          {tx.body}
        </p>
        <Button onClick={tryAgain} disabled={busy} className="mt-5 w-full">
          {busy ? <ZLoader size="sm" /> : null}
          {tx.retry}
        </Button>
      </div>
    </div>
  );
}
