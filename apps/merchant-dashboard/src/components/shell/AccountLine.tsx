import { StoreTile } from "@/components/shell/StoreTile";
import type { SavedAccount } from "@/lib/savedAccounts";

/**
 * One account of the list: the logo and name of the store it was last on, as
 * the store switcher draws them, and the email that tells two of them apart. An
 * account no store was opened in here goes by its person's name.
 */
export function AccountLine({ account }: { account: Pick<SavedAccount, "name" | "email" | "store"> }) {
  const name = account.store?.name || account.name || account.email;
  return (
    <>
      <StoreTile name={name} logo={account.store?.logo ?? null} className="size-9 rounded-[0.625rem] text-sm" />
      <span className="min-w-0 flex-1 text-start">
        <span className="block truncate text-sm leading-5 font-medium text-ink ltr:text-left rtl:text-right" dir="auto">
          {name}
        </span>
        {name !== account.email && (
          <span className="block truncate text-xs leading-4 text-ink-soft ltr:text-left rtl:text-right" dir="ltr">
            {account.email}
          </span>
        )}
      </span>
    </>
  );
}
