import { useAuth } from "@/context/AuthContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useLocale } from "@/i18n/LocaleContext";
import { roleName } from "@/lib/roleName";

/** What the shell says about whoever is signed in: their name, its letter, and their role in the open store. */
export function useAccountCard(): { name: string; letter: string; role: string | undefined } {
  const { user } = useAuth();
  const { currentWorkspace } = useWorkspace();
  const { locale } = useLocale();
  const role = currentWorkspace?.role;
  const name = user?.fullName ?? user?.email ?? "";
  return {
    name,
    letter: (Array.from(name.trim())[0] ?? "?").toLocaleUpperCase(),
    role: role ? roleName({ key: role, name: role }, locale) : undefined,
  };
}
