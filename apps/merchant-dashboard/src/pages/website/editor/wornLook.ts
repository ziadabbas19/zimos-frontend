import { createContext, useContext } from "react";
import { useWorkspace } from "@/context/WorkspaceContext";

/**
 * The imported template ("xs" look) of the look being edited, null for none.
 * The editor gives it: a site that is not published yet wears its own, which
 * the live store may not (gallery/TemplateSheet.tsx keeps a new template's
 * header and footer with the new site). Outside the editor it is the live store's.
 */
export const WornLookContext = createContext<string | null | undefined>(undefined);

export function useWornLook(): string | null {
  const edited = useContext(WornLookContext);
  const { currentWorkspace } = useWorkspace();
  if (edited !== undefined) return edited;
  const live = currentWorkspace?.themeSettings?.xsLook;
  return typeof live === "string" && live !== "" ? live : null;
}
