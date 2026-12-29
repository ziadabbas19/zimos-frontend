import { useState } from "react";
import { IconClose } from "@/components/icons";
import { AccountLine } from "@/components/shell/AccountLine";
import { useAuth } from "@/context/AuthContext";
import { useT, fmt, type Messages } from "@/i18n/LocaleContext";
import { useSavedAccounts } from "@/lib/savedAccounts";
import { openAfresh, signOutWaiting, switchAccount } from "@/lib/switchAccount";
import { AuthDivider } from "../AuthShell";

const STRINGS = {
  en: { list: "Accounts signed in on this device", remove: "Sign {name} out on this device", other: "or sign in with another account" },
  ar: { list: "الحسابات المسجّلة على هذا الجهاز", remove: "تسجيل خروج {name} من هذا الجهاز", other: "أو سجّل الدخول بحساب آخر" },
} satisfies Messages;

const ROW = "flex min-h-14 min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-xl px-3 transition-colors hover:bg-paper-sunken focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-progress motion-reduce:transition-none";

/**
 * On the sign-in page, the accounts already signed in on this device
 * (lib/savedAccounts), each by its store: one press opens one, with no password. The open account
 * is listed too, as the way back for whoever came to add another. Nothing is
 * drawn when there is none.
 */
export function AccountChooser({ to }: { to: string }) {
  const t = useT(STRINGS);
  const { user } = useAuth();
  const saved = useSavedAccounts();
  const waiting = saved.filter((account) => account.tokens);
  const [busy, setBusy] = useState(false);
  if (!user && waiting.length === 0) return null;

  async function open(id: string) {
    setBusy(true);
    try {
      await switchAccount(id, to);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-6">
      <ul aria-label={t.list} className="divide-y divide-line rounded-2xl border border-line p-1">
        {user && (
          <li className="flex items-center">
            <button type="button" className={ROW} onClick={() => openAfresh(to)}>
              <AccountLine account={{ name: user.fullName ?? "", email: user.email ?? "", store: saved.find((account) => account.id === user.id)?.store }} />
            </button>
          </li>
        )}
        {waiting.map((account) => (
          <li key={account.id} className="flex items-center gap-1">
            <button type="button" className={ROW} disabled={busy} onClick={() => void open(account.id)}>
              <AccountLine account={account} />
            </button>
            <button
              type="button"
              aria-label={fmt(t.remove, { name: account.email })}
              title={fmt(t.remove, { name: account.email })}
              onClick={() => void signOutWaiting(account.id)}
              className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-ink-soft transition-colors hover:bg-danger-soft hover:text-danger focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none"
            >
              <IconClose className="size-4" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <AuthDivider>{t.other}</AuthDivider>
    </div>
  );
}
