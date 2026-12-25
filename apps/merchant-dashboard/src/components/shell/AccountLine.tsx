import { Avatar } from "@/components/shell/Avatar";
import type { SavedAccount } from "@/lib/savedAccounts";

/** One account of the list: its letter, its name and the email that tells two of them apart. */
export function AccountLine({ account }: { account: Pick<SavedAccount, "name" | "email"> }) {
  const name = account.name || account.email;
  return (
    <>
      <Avatar letter={(Array.from(name.trim())[0] ?? "?").toLocaleUpperCase()} className="size-8 text-[13px]" />
      <span className="min-w-0 flex-1 text-start">
        <span className="block truncate text-sm leading-5 font-medium text-ink ltr:text-left rtl:text-right" dir="auto">
          {name}
        </span>
        {account.name && (
          <span className="block truncate text-xs leading-4 text-ink-soft ltr:text-left rtl:text-right" dir="ltr">
            {account.email}
          </span>
        )}
      </span>
    </>
  );
}
