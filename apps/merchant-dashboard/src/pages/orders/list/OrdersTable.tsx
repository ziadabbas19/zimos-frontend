import { cn } from "@store-builder/ui";
import { ContextMenu, type ContextMenuItem } from "@/components/ContextMenu";
import { useQuickLookRow } from "@/components/QuickLook";
import { StatusBadge } from "@/components/StatusBadge";
import { ViewLink } from "@/components/ViewLink";
import { fmt, getIntlLocale, useT, type Messages } from "@/i18n/LocaleContext";
import { formatDateTime } from "@/lib/format";
import { formatRelative } from "@/lib/orderTimeline";
import { markViewSource } from "@/lib/viewTransition";
import { useNow } from "@/pages/confirmation/confirmationRoles";
import { OrderColumnCell } from "../components/OrderColumnCell";
import { useColumnLabel, type OrderColumn } from "../components/OrderListFilters";
import { STAGE_TONE } from "../orderLabels";
import { OrderFlag, type OrderRowView } from "./orderRow";
import { TABLE_HEAD } from "@/components/tableHead";
import { DELIVERY_ODDS_ENABLED } from "@/lib/features";
import { ColumnMenu, type ColumnMenuState } from "./ColumnMenu";
import { DeliveryOddsPill } from "./DeliveryOddsPill";
import type { MenuColumn } from "./useColumnMenus";
import type { RowExtras } from "./useRowExtras";

const STRINGS = {
  en: {
    caption: "Orders",
    colCustomer: "Customer",
    colPlace: "Place",
    colProducts: "Products",
    colOdds: "Delivery chance",
    colAmount: "Amount",
    colStatus: "Status",
    colDate: "Date",
    selectAll: "Select all orders shown",
    selectOrder: "Select order {number}",
    unseen: "Not opened yet",
    phone: "Phone",
    openOrder: "Open order {number}",
    menuLabel: "Actions for order {number}",
    none: "—",
    moreItems: "+{n} more",
  },
  ar: {
    caption: "الطلبات",
    colCustomer: "العميل",
    colPlace: "المكان",
    colProducts: "المنتجات",
    colOdds: "فرصة التوصيل",
    colAmount: "المبلغ",
    colStatus: "الحالة",
    colDate: "التاريخ",
    selectAll: "تحديد كل الطلبات المعروضة",
    selectOrder: "تحديد الطلب {number}",
    unseen: "لم يُفتح بعد",
    phone: "الهاتف",
    openOrder: "فتح الطلب {number}",
    menuLabel: "إجراءات الطلب {number}",
    none: "—",
    moreItems: "+{n} أخرى",
  },
} satisfies Messages;

type Strings = (typeof STRINGS)["en"];

export interface OrdersTableProps {
  rows: readonly OrderRowView[];
  /** The merchant's optional columns, after the fixed ones. */
  columns: readonly OrderColumn[];
  selected: ReadonlySet<string>;
  onToggle: (orderId: string) => void;
  allSelected: boolean;
  onToggleAll: () => void;
  menuFor: (view: OrderRowView) => ContextMenuItem[];
  /** Quick Look. */
  onPeek: (view: OrderRowView) => void;
  /** The order's own page. */
  onOpen: (view: OrderRowView) => void;
  /** Each order's delivery odds and each product's picture, as they arrive (useRowExtras). */
  extras: RowExtras;
  /** What each heading sorts and filters by. */
  menus: Record<MenuColumn, ColumnMenuState>;
}

/** Things in a row that are pressed for themselves: a press on one is not a press on the row. */
const ROW_CONTROLS = "a, button, input, label, select, textarea, [role='button'], [role='menuitem']";

/** Whether a click that reached the row was meant for the row: inside it, not on one of its controls, not the end of a text selection. */
function isRowPress(target: EventTarget, row: HTMLElement): boolean {
  if (!(target instanceof Element) || !row.contains(target)) return false;
  const control = target.closest(ROW_CONTROLS);
  if (control && control !== row && row.contains(control)) return false;
  return (window.getSelection()?.toString() ?? "") === "";
}

/**
 * The orders as one table on a sheet of glass, from md up, in the Sharks
 * panel's order: the customer (the name, which opens the order, and under it
 * the order's number and the phone), where it goes, what was ordered as it looks,
 * how likely it is to be delivered (with DELIVERY_ODDS_ENABLED), how much and
 * where it stands — then the merchant's own columns, and when it was placed at
 * the row's end. A heading opens its own sort and filters. Call and WhatsApp
 * are in Quick Look and the row's menu.
 *
 * A row opens Quick Look (a click anywhere on it, or Space while it has
 * focus); Enter on it, or the customer's name, opens the order's page, the name,
 * amount and status travelling into that page's header. Right-click gives the
 * row's menu. The tick box selects it for the bulk bar; a selected row tints.
 *
 * Material (the row under the pointer, the selected tint, the small chips) is
 * in glass/orders.css; without the glass layer it is a solid raised sheet.
 */
export function OrdersTable({ rows, columns, selected, onToggle, allSelected, onToggleAll, menuFor, onPeek, onOpen, extras, menus }: OrdersTableProps) {
  const t = useT(STRINGS);
  const columnLabel = useColumnLabel();
  // One clock for the whole list, so every row's "3 hours ago" moves together.
  const now = useNow(60_000);
  const someSelected = rows.some((row) => selected.has(row.order.id));
  const head = "px-2 py-3 text-start font-medium whitespace-nowrap";

  return (
    <div
      data-slot="orders-table"
      className="zimos-orders-table overflow-x-auto rounded-[var(--radius-card)] bg-paper-raised shadow-[var(--shadow-card)] ring-1 ring-line"
    >
      <table className="zimos-orders-grid w-full min-w-[46rem] text-sm [&>tbody>tr>td]:py-2">
        <caption className="sr-only">{t.caption}</caption>
        <thead>
          <tr className={TABLE_HEAD}>
            <th scope="col" className="w-11 py-1 ps-2 pe-0">
              <label className="flex size-11 cursor-pointer items-center justify-center">
                <input
                  type="checkbox"
                  className="size-4 cursor-pointer accent-primary"
                  checked={allSelected}
                  ref={(box) => {
                    // Some but not all: the box says so with a dash.
                    if (box) box.indeterminate = someSelected && !allSelected;
                  }}
                  onChange={onToggleAll}
                  aria-label={t.selectAll}
                />
              </label>
            </th>
            <th scope="col" className={head}>
              <ColumnMenu label={t.colCustomer} menu={menus.customer} />
            </th>
            <th scope="col" className={head}>
              {menus.place.groups.length > 0 ? <ColumnMenu label={t.colPlace} menu={menus.place} /> : t.colPlace}
            </th>
            <th scope="col" className={head}>
              <ColumnMenu label={t.colProducts} menu={menus.products} />
            </th>
            {DELIVERY_ODDS_ENABLED && (
              <th scope="col" className={head}>
                {t.colOdds}
              </th>
            )}
            <th scope="col" className={head} aria-sort={menus.amount.sorted}>
              <ColumnMenu label={t.colAmount} menu={menus.amount} />
            </th>
            <th scope="col" className={head}>
              <ColumnMenu label={t.colStatus} menu={menus.status} />
            </th>
            {columns.map((column) => (
              <th key={column} scope="col" className="px-4 py-3 text-start font-medium whitespace-nowrap">
                {columnLabel(column)}
              </th>
            ))}
            <th scope="col" className={head} aria-sort={menus.date.sorted}>
              <ColumnMenu label={t.colDate} menu={menus.date} />
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((view) => (
            <OrderTableRow
              key={view.order.id}
              view={view}
              columns={columns}
              selected={selected.has(view.order.id)}
              onToggle={onToggle}
              menu={menuFor(view)}
              onPeek={onPeek}
              onOpen={onOpen}
              now={now}
              t={t}
              extras={extras}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function OrderTableRow({
  view,
  columns,
  selected,
  onToggle,
  menu,
  onPeek,
  onOpen,
  now,
  t,
  extras,
}: {
  view: OrderRowView;
  columns: readonly OrderColumn[];
  selected: boolean;
  onToggle: (orderId: string) => void;
  menu: ContextMenuItem[];
  onPeek: (view: OrderRowView) => void;
  onOpen: (view: OrderRowView) => void;
  now: number;
  t: Strings;
  extras: RowExtras;
}) {
  const { order, to, name, rawPhone, place, money, stageLabel, meta, flags } = view;
  // Space on the focused row peeks; a key pressed on one of its controls is that control's.
  const peekProps = useQuickLookRow(() => onPeek(view));
  const odds = extras.odds.get(order.id);
  // A delivered, returned or cancelled order: its odds are history.
  const closed = order.stage === "delivered" || order.stage === "returned" || order.stage === "cancelled";
  // An open order unlikely to arrive: the row the merchant should call first, marked on its edge.
  const atRisk = !closed && odds?.level === "low";
  const items = order.items ?? [];
  const shownItems = items.slice(0, 2);

  return (
    <ContextMenu items={menu} label={fmt(t.menuLabel, { number: order.orderNumber })}>
      <tr
        data-order-row={order.id}
        data-selected={selected ? "" : undefined}
        data-at-risk={atRisk ? "" : undefined}
        tabIndex={peekProps.tabIndex}
        onKeyDown={(e) => {
          peekProps.onKeyDown(e);
          // Enter, on the row itself, opens the order's page.
          if (e.key !== "Enter" || e.target !== e.currentTarget || e.defaultPrevented || e.repeat) return;
          e.preventDefault();
          onOpen(view);
        }}
        onClick={(e) => {
          if (!isRowPress(e.target, e.currentTarget)) return;
          // Ctrl / ⌘ + click is "in a new tab", as on a link.
          if (e.metaKey || e.ctrlKey) {
            window.open(to, "_blank", "noopener");
            return;
          }
          onPeek(view);
        }}
        className={cn(
          "zimos-orders-row group/row cursor-pointer border-b border-line outline-none last:border-b-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary",
          selected ? "bg-primary-soft/50" : atRisk && "bg-danger-soft/30"
        )}
      >
        {/* The start edge of a selected row carries the brand colour, of an open order with a low chance the danger colour;
            the edge is always there, so nothing shifts when it lights. */}
        <td className={cn("w-11 border-s-[3px] ps-1.5 pe-0 group-data-[selected]/row:border-s-primary", atRisk ? "border-s-danger" : "border-s-transparent")}>
          <label className="flex size-11 cursor-pointer items-center justify-center">
            <input
              type="checkbox"
              className="size-4 cursor-pointer accent-primary"
              checked={selected}
              onChange={() => onToggle(order.id)}
              aria-label={fmt(t.selectOrder, { number: order.orderNumber })}
            />
          </label>
        </td>

        {/* Who, and under the name what the order is called and reached by. */}
        <td className="px-2">
          <div className="flex items-center gap-1.5">
            {!meta.isSeen && (
              <span className="zimos-row-dot size-2 shrink-0 rounded-full bg-primary" role="img" aria-label={t.unseen} title={t.unseen} />
            )}
            <ViewLink
              to={to}
              aria-label={fmt(t.openOrder, { number: order.orderNumber })}
              // The row is the source of the journey into the order's page.
              onClick={(e) => markViewSource(e.currentTarget.closest("tr"))}
              className={cn(
                "zimos-order-name relative min-w-0 rounded-sm text-sm leading-6 text-ink underline-offset-2 hover:text-primary-dark hover:underline dark:hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary pointer-coarse:before:absolute pointer-coarse:before:-inset-x-2 pointer-coarse:before:-inset-y-3",
                meta.isSeen ? "font-medium" : "font-semibold"
              )}
            >
              <span data-vt-part="title" className="block max-w-56 truncate">
                <bdi>{name}</bdi>
              </span>
            </ViewLink>
            {flags.map((flag) => (
              <OrderFlag key={flag.id} flag={flag} />
            ))}
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 text-xs leading-5 whitespace-nowrap text-ink-soft">
            <bdi dir="ltr" className="tabular-nums">
              {order.orderNumber}
            </bdi>
            {rawPhone && (
              <>
                <span aria-hidden>·</span>
                <span className="tabular-nums">
                  <span className="sr-only">{t.phone}: </span>
                  <bdi dir="ltr">{rawPhone}</bdi>
                </span>
              </>
            )}
          </div>
        </td>

        <td className="max-w-44 px-2 text-[13px] leading-5 text-ink-soft">{place ? <bdi className="line-clamp-2">{place}</bdi> : t.none}</td>

        <td className="max-w-64 px-2">
          {items.length === 0 ? (
            <span className="text-ink-soft">{t.none}</span>
          ) : (
            <ul className="flex flex-col gap-1">
              {shownItems.map((item) => {
                const picture = item.productId ? extras.pictures.get(item.productId) : undefined;
                const variant = Object.values(item.variantOptionsSnapshot ?? {}).join(" / ");
                return (
                  <li key={item.id} className="flex min-w-32 items-center gap-2">
                    {/* The frame stays when a picture is missing or will not load: the names keep one line-up. */}
                    <span aria-hidden className="size-9 shrink-0 overflow-hidden rounded-md bg-paper-sunken ring-1 ring-line">
                      {picture && (
                        <img
                          src={picture}
                          alt=""
                          width={36}
                          height={36}
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.hidden = true;
                          }}
                          className="size-full object-cover"
                        />
                      )}
                    </span>
                    {/* The page's side, not the name's: an Arabic name in an English table starts where its column does. */}
                    <span className="min-w-0 text-left text-xs leading-4 rtl:text-right">
                      <bdi className="line-clamp-2 text-ink" title={item.productNameSnapshot}>
                        {item.productNameSnapshot}
                      </bdi>
                      <span className="text-ink-soft">
                        <b dir="ltr" className="font-medium tabular-nums">
                          ×{item.quantity}
                        </b>
                        {variant && (
                          <>
                            {" · "}
                            <bdi>{variant}</bdi>
                          </>
                        )}
                      </span>
                    </span>
                  </li>
                );
              })}
              {items.length > shownItems.length && <li className="text-xs text-ink-soft">{fmt(t.moreItems, { n: items.length - shownItems.length })}</li>}
            </ul>
          )}
        </td>

        {DELIVERY_ODDS_ENABLED && <td className="px-2">{odds ? <DeliveryOddsPill odds={odds} muted={closed} /> : null}</td>}

        <td className="px-2 whitespace-nowrap">
          <span data-vt-part="amount" className="inline-block text-sm font-medium text-ink tabular-nums">
            <bdi>{money}</bdi>
          </span>
        </td>

        <td className="px-2">
          {order.stage && stageLabel ? (
            <span data-vt-part="status" className="inline-flex">
              <StatusBadge value={order.stage} tone={STAGE_TONE[order.stage]} text={stageLabel} className="rounded-full border-transparent px-2.5" />
            </span>
          ) : (
            <span className="text-ink-soft">{t.none}</span>
          )}
        </td>

        {columns.map((column) => (
          <OrderColumnCell key={column} column={column} row={view} paymentLabel={view.paymentLabel} now={now} />
        ))}

        <td className="px-2 text-[13px] leading-5 whitespace-nowrap text-ink-soft tabular-nums">
          <time dateTime={order.createdAt} title={formatRelative(order.createdAt, now, getIntlLocale())}>
            {formatDateTime(order.createdAt)}
          </time>
        </td>
      </tr>
    </ContextMenu>
  );
}
