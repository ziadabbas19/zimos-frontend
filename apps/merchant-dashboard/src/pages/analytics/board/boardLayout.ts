import type { ReportsBoardCardSize } from "@store-builder/api-client";
import { IconChart, IconHeading } from "@/components/icons";
import { hasPermission } from "@/lib/permissions";
import type { RowEntry } from "@/pages/home/shortcutCatalog";
import { EXPLORE_BY, METRICS_BY, exploreLink, type BoardMetric, type ExploreBy } from "./boardMetrics";
import { exploreTitle } from "./boardWords";
import { BOARD_CATALOG, BOARD_ENTRIES, cardsOf, isNumber, type BoardCardDef } from "./cardCatalog";
import { LIST_PATH, LIST_REPORTS, listReport, type ListReportDef } from "./listReports";

/**
 * What a stored board says beyond the catalogue's cards (backend:
 * analytics/board/boardCards.js): a report kept as a card, and the headings
 * that gather the cards after them. No drawing in this file.
 */
export const isSectionId = (id: string) => id.startsWith("section:");
export const newSectionId = () => `section:${Math.random().toString(36).slice(2, 10) || "a"}`;

export interface SavedCardDef extends BoardCardDef {
  report?: { metric: BoardMetric; by: ExploreBy };
  list?: ListReportDef;
}

/** The card of an explorer report: the catalogue's own where it has one. */
export const reportCardId = (metric: BoardMetric, by: ExploreBy) =>
  BOARD_CATALOG.find((def) => !isNumber(def) && def.to === exploreLink(metric, by))?.id ?? `report:${metric}:${by}`;
export const listCardId = (name: string) => `list:${name}`;

type Permissions = readonly string[] | null | undefined;

/** A saved report's card; null for a report this build does not know or this member may not open. */
function savedCard(id: string, permissions: Permissions): SavedCardDef | null {
  const [kind, name, split] = id.split(":");
  if (kind === "list") {
    const list = listReport(name);
    if (!list || (list.needs && !hasPermission(permissions, list.needs))) return null;
    return { id, category: "reports", icon: list.icon, title: list.title, to: `${LIST_PATH}/${list.id}`, list };
  }
  if (kind !== "report") return null;
  const [metric, by] = [name as BoardMetric, split as ExploreBy];
  if (!EXPLORE_BY.includes(by) || !METRICS_BY[by].includes(metric)) return null;
  const title = { en: exploreTitle("en", metric, by), ar: exploreTitle("ar", metric, by) };
  return { id, category: "reports", icon: IconChart, title, to: exploreLink(metric, by), report: { metric, by } };
}

export interface BoardPart {
  /** Null: the cards before the first heading. */
  id: string | null;
  name: string;
  numbers: BoardCardDef[];
  cards: SavedCardDef[];
}

/** The board as it is drawn: one part per heading. A heading keeps its place with nothing under it. */
export function boardParts(ids: readonly string[], names: Record<string, string>, permissions?: Permissions): BoardPart[] {
  const parts: BoardPart[] = [{ id: null, name: "", numbers: [], cards: [] }];
  for (const id of new Set(ids)) {
    if (isSectionId(id)) {
      parts.push({ id, name: names[id] ?? "", numbers: [], cards: [] });
      continue;
    }
    const def: SavedCardDef | null = cardsOf([id])[0] ?? savedCard(id, permissions);
    if (!def) continue;
    const part = parts[parts.length - 1];
    (isNumber(def) ? part.numbers : part.cards).push(def);
  }
  return parts.filter((part) => part.id !== null || part.numbers.length + part.cards.length > 0);
}

export const sizeOf = (def: BoardCardDef, sizes: Record<string, ReportsBoardCardSize>): ReportsBoardCardSize => sizes[def.id] ?? (def.wide ? "wide" : "small");

const asEntry = ({ id, icon, title, category }: BoardCardDef): RowEntry => ({ id, icon, title, category, search: { titles: [title.en, title.ar] } });

/** Every report that has no card of the catalogue, as one: each number split each way, and the list reports. */
export function savedEntries(permissions: Permissions): RowEntry[] {
  const ids = [
    ...LIST_REPORTS.map((def) => listCardId(def.id)),
    ...EXPLORE_BY.flatMap((by) => METRICS_BY[by].map((metric) => reportCardId(metric, by))).filter((id) => id.startsWith("report:")),
  ];
  return ids.flatMap((id) => {
    const def = savedCard(id, permissions);
    return def ? [asEntry(def)] : [];
  });
}

/** What the arranging editor may put on the board; a heading is there only once it was made. */
export function boardEntries(sections: Record<string, string>, permissions: Permissions): RowEntry[] {
  return [
    ...BOARD_ENTRIES,
    ...savedEntries(permissions),
    ...Object.entries(sections).map(([id, name]) => ({ id, icon: IconHeading, title: { en: name, ar: name }, category: "section", search: { titles: [name] } })),
  ];
}
