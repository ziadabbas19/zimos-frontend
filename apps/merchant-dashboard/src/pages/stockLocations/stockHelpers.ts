import { hasPermission } from "@/lib/permissions";
import { formatOptions } from "@/lib/format";
import { formatCount } from "@/lib/analytics";
import { countOf } from "@/lib/plural";
import { useErrorMessage } from "@/lib/errorMessages";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useT } from "@/i18n/LocaleContext";
import { STOCK_LOCATION_STRINGS, stockErrorOverrides } from "./stockLocationStrings";

/** Whether the signed-in member may change stock (inventory.manage); reading needs inventory.view. */
export function useCanManageStock(): boolean {
  const { currentWorkspace } = useWorkspace();
  return hasPermission(currentWorkspace?.permissions, "inventory.manage");
}

/** The 409s of locations and transfers as plain sentences, every other error as the dashboard says it. */
export function useStockError() {
  const t = useT(STOCK_LOCATION_STRINGS);
  const errorMessage = useErrorMessage();
  return (err: unknown) => errorMessage(err, stockErrorOverrides(t));
}

/** "Linen shirt · Size: M" — a variant as one line, its SKU when it has no options. */
export function lineName(line: { productName: string; optionValues: Record<string, string> | null; sku: string | null }): string {
  const options = formatOptions(line.optionValues);
  return [line.productName, options || line.sku].filter(Boolean).join(" · ");
}

export const units = (n: number) => formatCount(n);

/** "12 pieces" as the screens say it, in the language's plural. */
export const unitsText = (n: number) => countOf("piece", n);
