import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { useEffect, useState, type FormEvent } from "react";
import { Ban, Pencil, Plus, Trash2 } from "lucide-react";
import { Alert, Button, TableBody, TableHeader, TableRow } from "@store-builder/ui";
import type {
  AdminBlocklistEntry as Entry,
  AdminBlockPayload,
  AdminBlockResult,
  AdminRiskIdentifierType as IdentifierType,
} from "@store-builder/api-client";
import { PageHeader } from "@/components/PageHeader";
import { DataState, EmptyBlock, ListSkeleton } from "@/components/DataState";
import { Modal } from "@/components/Modal";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { FilterChips, SearchInput, SelectField, TextAreaField, TextField } from "@/components/forms";
import { Mono, Panel, Table, Td, Th } from "@/components/Panel";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/Toast";
import { useAuth } from "@/context/AuthContext";
import { P } from "@/lib/permissions";
import { useAsync } from "@/lib/useAsync";
import { getErrorMessage } from "@/lib/errors";
import * as adminApi from "@/lib/adminApi";
import { formatDateTime, formatRelative, toDateTimeInput } from "@/lib/format";

const STRINGS = {
  en: {
    all: "All",
    phones: "Phones",
    emails: "Emails",
    addresses: "Addresses",
    anyStatus: "Any status",
    active: "Active",
    expired: "Expired",
    title: "Blocklist",
    description: "Phones, emails and addresses blocked from ordering in every workspace.",
    blockNew: "Block identifier",
    note:
      "A match works exactly like a store's own blocklist: the order is flagged as a blocked customer, and stores whose fraud rules refuse blocked customers refuse it. Nothing is changed in the store's own customer list.",
    search: "Search phone, email, address or reason",
    noMatch: "No entries match these filters.",
    empty: "Nothing is blocked platform-wide.",
    identifier: "Identifier",
    reason: "Reason",
    expires: "Expires",
    added: "Added",
    status: "Status",
    actions: "Actions",
    never: "Never",
    deletedUser: "Deleted user",
    blocking: "Blocking",
    editNamed: "Edit {name}",
    unblockNamed: "Unblock {name}",
    blocked: "Identifier blocked.",
    already: "Already blocked. Reason and expiry updated.",
    updated: "Blocklist entry updated.",
    unblockTitle: "Unblock {name}?",
    unblockHelp: "New orders with this identifier will no longer be flagged or refused. Orders already flagged keep their flag.",
    unblock: "Unblock",
    unblocked: "Identifier unblocked.",
    blockTitle: "Block an identifier",
    blockHelp: "Applies to new orders in every workspace.",
    cancel: "Cancel",
    busyBlock: "Blocking…",
    block: "Block",
    type: "Type",
    phoneNumber: "Phone number",
    emailAddress: "Email address",
    shipping: "Shipping address",
    phone: "Phone",
    phoneHint: "Any format. It is matched on the normalized number, like the stores' own blocklists.",
    email: "Email",
    address: "Address",
    country: "Country code",
    province: "Province",
    city: "City",
    street: "Street address",
    streetHint: "Matched on country, city and street, ignoring spacing, punctuation and common Arabic spelling variants.",
    reasonHint: "Recorded in the audit log. Never shown to the buyer or the store.",
    expiresHint: "Leave empty to block until someone unblocks it.",
    editTitle: "Edit blocklist entry",
    saving: "Saving…",
    save: "Save",
    expiresEditHint: "Leave empty to block until someone unblocks it. An expired entry is reactivated by setting a future date.",
  },
  ar: {
    all: "الكل",
    phones: "الهواتف",
    emails: "البريد الإلكتروني",
    addresses: "العناوين",
    anyStatus: "أي حالة",
    active: "نشط",
    expired: "منتهٍ",
    title: "قائمة الحظر",
    description: "هواتف وعناوين بريد وعناوين شحن محظورة من الطلب في جميع المتاجر.",
    blockNew: "حظر جديد",
    note:
      "المطابقة تعمل تمامًا كقائمة حظر المتجر نفسه: يُعلَّم الطلب كعميل محظور، وترفضه المتاجر التي ترفض قواعدها العملاء المحظورين. لا يتغير شيء في قائمة عملاء المتجر.",
    search: "ابحث بالهاتف أو البريد أو العنوان أو السبب",
    noMatch: "لا توجد نتائج تطابق هذه التصفية.",
    empty: "لا يوجد حظر على مستوى المنصة.",
    identifier: "المحظور",
    reason: "السبب",
    expires: "ينتهي",
    added: "أُضيف",
    status: "الحالة",
    actions: "الإجراءات",
    never: "أبدًا",
    deletedUser: "مستخدم محذوف",
    blocking: "محظور",
    editNamed: "تعديل {name}",
    unblockNamed: "إلغاء حظر {name}",
    blocked: "تم الحظر.",
    already: "محظور من قبل. تم تحديث السبب وتاريخ الانتهاء.",
    updated: "تم تحديث الحظر.",
    unblockTitle: "إلغاء حظر {name}؟",
    unblockHelp: "لن تُعلَّم الطلبات الجديدة بهذه البيانات ولن تُرفض. الطلبات المعلَّمة من قبل تبقى كما هي.",
    unblock: "إلغاء الحظر",
    unblocked: "تم إلغاء الحظر.",
    blockTitle: "حظر هاتف أو بريد أو عنوان",
    blockHelp: "يسري على الطلبات الجديدة في جميع المتاجر.",
    cancel: "إلغاء",
    busyBlock: "جارٍ الحظر…",
    block: "حظر",
    type: "النوع",
    phoneNumber: "رقم هاتف",
    emailAddress: "بريد إلكتروني",
    shipping: "عنوان شحن",
    phone: "هاتف",
    phoneHint: "بأي صيغة. تتم المطابقة على الرقم الموحّد، مثل قوائم حظر المتاجر.",
    email: "بريد إلكتروني",
    address: "عنوان",
    country: "رمز الدولة",
    province: "المحافظة",
    city: "المدينة",
    street: "عنوان الشارع",
    streetHint: "تتم المطابقة على الدولة والمدينة والشارع، مع تجاهل المسافات وعلامات الترقيم واختلافات الإملاء العربية الشائعة.",
    reasonHint: "يُسجَّل في سجل التدقيق. لا يظهر للمشتري ولا للمتجر أبدًا.",
    expiresHint: "اتركه فارغًا ليستمر الحظر حتى يُلغيه أحد.",
    editTitle: "تعديل الحظر",
    saving: "جارٍ الحفظ…",
    save: "حفظ",
    expiresEditHint: "اتركه فارغًا ليستمر الحظر حتى يُلغيه أحد. الحظر المنتهي يعود للعمل بتحديد تاريخ قادم.",
  },
} satisfies Messages;

type TypeFilter = "all" | IdentifierType;
type StatusFilter = "all" | "active" | "expired";

/** Waits for typing to pause before the search hits the server. */
function useDebounced<T>(value: T, ms = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return debounced;
}

/** datetime-local (local time) -> ISO, or null for "never". */
function fromDateTimeInput(value: string): string | null {
  return value ? new Date(value).toISOString() : null;
}

export function BlocklistPage() {
  const tx = useT(STRINGS);
  const toast = useToast();
  const { can } = useAuth();
  const canManage = can(P.RISK_MANAGE);
  const typeOptions: Array<{ value: TypeFilter; label: string }> = [
    { value: "all", label: tx.all },
    { value: "phone", label: tx.phones },
    { value: "email", label: tx.emails },
    { value: "address", label: tx.addresses },
  ];
  const statusOptions: Array<{ value: StatusFilter; label: string }> = [
    { value: "all", label: tx.anyStatus },
    { value: "active", label: tx.active },
    { value: "expired", label: tx.expired },
  ];
  const [type, setType] = useState<TypeFilter>("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [query, setQuery] = useState("");
  const q = useDebounced(query.trim());
  // The page belongs to the filters it was chosen under: any filter change
  // starts again from the first page.
  const filterKey = [type, status, q].join("|");
  const [page, setPage] = useState({ key: filterKey, offset: 0 });
  const offset = page.key === filterKey ? page.offset : 0;
  const setOffset = (next: number) => setPage({ key: filterKey, offset: next });

  const { data, loading, error, refresh } = useAsync(
    () =>
      adminApi.listBlocklist({
        type: type === "all" ? undefined : type,
        status,
        q: q || undefined,
        offset,
      }),
    [type, status, q, offset]
  );

  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Entry | null>(null);
  const [deleting, setDeleting] = useState<Entry | null>(null);

  const entries = data?.entries ?? [];
  const total = data?.total ?? 0;
  const limit = data?.limit ?? adminApi.RISK_PAGE_SIZE;
  const filtered = type !== "all" || status !== "all" || q !== "";

  return (
    <div>
      <PageHeader
        title={tx.title}
        description={tx.description}
        actions={
          canManage && (
            <Button onClick={() => setCreating(true)}>
              <Plus /> {tx.blockNew}
            </Button>
          )
        }
      />

      <Alert className="mb-4">
        {tx.note}
      </Alert>

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <FilterChips options={typeOptions} value={type} onChange={setType} />
          <FilterChips options={statusOptions} value={status} onChange={setStatus} />
        </div>
        <SearchInput value={query} onChange={setQuery} placeholder={tx.search} />
      </div>

      <DataState skeleton={<ListSkeleton variant="table" />} loading={loading && !data} error={error} onRetry={() => void refresh()}>
        {entries.length === 0 ? (
          <EmptyBlock message={filtered ? tx.noMatch : tx.empty} />
        ) : (
          <Panel flush>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <Th>{tx.identifier}</Th>
                  <Th>{tx.reason}</Th>
                  <Th>{tx.expires}</Th>
                  <Th>{tx.added}</Th>
                  <Th>{tx.status}</Th>
                  {canManage && (
                    <Th className="text-end">
                      <span className="sr-only">{tx.actions}</span>
                    </Th>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((entry) => (
                  <TableRow key={entry.id}>
                    <Td className="max-w-80">
                      <div className="flex items-center gap-2">
                        <StatusBadge tone="neutral">{tx[entry.type]}</StatusBadge>
                        <span className="truncate font-medium" title={entry.label}>
                          {entry.label}
                        </span>
                      </div>
                      {entry.type === "phone" && entry.value !== entry.label && (
                        <Mono className="mt-1 inline-block">{entry.value}</Mono>
                      )}
                    </Td>
                    <Td className="max-w-72">
                      <span className="line-clamp-2 text-sm">{entry.reason}</span>
                    </Td>
                    <Td className="whitespace-nowrap text-sm">
                      {entry.expiresAt ? formatDateTime(entry.expiresAt) : <span className="text-ink-soft">{tx.never}</span>}
                    </Td>
                    <Td className="whitespace-nowrap text-sm">
                      <span title={formatDateTime(entry.createdAt)}>{formatRelative(entry.createdAt)}</span>
                      <span className="block text-xs text-ink-soft">{entry.createdBy ?? tx.deletedUser}</span>
                    </Td>
                    <Td>
                      <StatusBadge tone={entry.status === "active" ? "danger" : "neutral"} dot>
                        {entry.status === "active" ? tx.blocking : tx.expired}
                      </StatusBadge>
                    </Td>
                    {canManage && (
                      <Td className="text-end whitespace-nowrap">
                        <Button size="icon-sm" variant="ghost" aria-label={fmt(tx.editNamed, { name: entry.label })} onClick={() => setEditing(entry)}>
                          <Pencil />
                        </Button>
                        <Button size="icon-sm" variant="ghost" aria-label={fmt(tx.unblockNamed, { name: entry.label })} onClick={() => setDeleting(entry)}>
                          <Trash2 className="text-danger" />
                        </Button>
                      </Td>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Panel>
        )}
        <Pager total={total} limit={limit} offset={offset} onOffset={setOffset} />
      </DataState>

      {creating && (
        <BlockModal
          onClose={() => setCreating(false)}
          onSaved={(result) => {
            toast.success(result.created ? tx.blocked : tx.already);
            setCreating(false);
            void refresh({ silent: true });
          }}
        />
      )}
      {editing && (
        <EditModal
          entry={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            toast.success(tx.updated);
            setEditing(null);
            void refresh({ silent: true });
          }}
        />
      )}
      <ConfirmDialog
        open={!!deleting}
        title={fmt(tx.unblockTitle, { name: deleting?.label ?? "" })}
        description={tx.unblockHelp}
        confirmLabel={tx.unblock}
        destructive
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          await adminApi.deleteBlocklistEntry(deleting.id);
          toast.success(tx.unblocked);
          setDeleting(null);
          void refresh({ silent: true });
        }}
      />
    </div>
  );
}

/** Previous / next over a server-paged list, with "1–50 of 120". */
const PAGER_STRINGS = {
  en: { range: "{first}–{last} of {total}", previous: "Previous", next: "Next" },
  ar: { range: "{first}–{last} من {total}", previous: "السابق", next: "التالي" },
};

export function Pager({
  total,
  limit,
  offset,
  onOffset,
}: {
  total: number;
  limit: number;
  offset: number;
  onOffset: (offset: number) => void;
}) {
  const t = useT(PAGER_STRINGS);
  // The last row of the last page was dealt with: that page is gone, so show the one that is now last.
  const lastOffset = total > 0 ? Math.floor((total - 1) / limit) * limit : 0;
  useEffect(() => {
    if (offset > lastOffset) onOffset(lastOffset);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offset, lastOffset]);
  if (total <= limit && offset === 0) return null;
  const first = total === 0 ? 0 : offset + 1;
  const last = Math.min(offset + limit, total);
  return (
    <div className="mt-3 flex items-center justify-between gap-3 text-sm text-ink-soft">
      <span className="tabular">
        {fmt(t.range, { first, last, total })}
      </span>
      <div className="flex gap-2">
        <Button size="sm" variant="outline" disabled={offset === 0} onClick={() => onOffset(Math.max(0, offset - limit))}>
          {t.previous}
        </Button>
        <Button size="sm" variant="outline" disabled={offset + limit >= total} onClick={() => onOffset(offset + limit)}>
          {t.next}
        </Button>
      </div>
    </div>
  );
}

function BlockModal({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: (result: AdminBlockResult) => void;
}) {
  const tx = useT(STRINGS);
  const [type, setType] = useState<IdentifierType>("phone");
  const [value, setValue] = useState("");
  const [address, setAddress] = useState({ country: "EG", province: "", city: "", addressLine: "" });
  const [reason, setReason] = useState("");
  const [expires, setExpires] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const payload: AdminBlockPayload = {
      type,
      reason: reason.trim(),
      expiresAt: fromDateTimeInput(expires),
      ...(type === "address" ? { address } : { value: value.trim() }),
    };
    try {
      onSaved(await adminApi.blockIdentifier(payload));
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      onClose={() => !busy && onClose()}
      title={tx.blockTitle}
      description={tx.blockHelp}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            {tx.cancel}
          </Button>
          <Button type="submit" form="block-form" disabled={busy}>
            <Ban /> {busy ? tx.busyBlock : tx.block}
          </Button>
        </>
      }
    >
      <form id="block-form" onSubmit={submit} className="space-y-4">
        {error && <Alert variant="danger">{error}</Alert>}
        <SelectField label={tx.type} value={type} onChange={(e) => setType(e.target.value as IdentifierType)}>
          <option value="phone">{tx.phoneNumber}</option>
          <option value="email">{tx.emailAddress}</option>
          <option value="address">{tx.shipping}</option>
        </SelectField>
        {type === "phone" && (
          <TextField
            label={tx.phone}
            required
            inputMode="tel"
            placeholder="01012345678"
            hint={tx.phoneHint}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        )}
        {type === "email" && (
          <TextField label={tx.email} required type="email" value={value} onChange={(e) => setValue(e.target.value)} />
        )}
        {type === "address" && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <TextField
                label={tx.country}
                required
                maxLength={2}
                value={address.country}
                onChange={(e) => setAddress({ ...address, country: e.target.value.toUpperCase() })}
              />
              <TextField label={tx.province} value={address.province} onChange={(e) => setAddress({ ...address, province: e.target.value })} />
            </div>
            <TextField label={tx.city} required value={address.city} onChange={(e) => setAddress({ ...address, city: e.target.value })} />
            <TextField
              label={tx.street}
              required
              hint={tx.streetHint}
              value={address.addressLine}
              onChange={(e) => setAddress({ ...address, addressLine: e.target.value })}
            />
          </div>
        )}
        <TextAreaField
          label={tx.reason}
          required
          maxLength={300}
          rows={2}
          hint={tx.reasonHint}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        <TextField
          label={tx.expires}
          type="datetime-local"
          hint={tx.expiresHint}
          value={expires}
          onChange={(e) => setExpires(e.target.value)}
        />
      </form>
    </Modal>
  );
}

function EditModal({ entry, onClose, onSaved }: { entry: Entry; onClose: () => void; onSaved: () => void }) {
  const tx = useT(STRINGS);
  const [reason, setReason] = useState(entry.reason);
  const [expires, setExpires] = useState(toDateTimeInput(entry.expiresAt));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await adminApi.updateBlocklistEntry(entry.id, { reason: reason.trim(), expiresAt: fromDateTimeInput(expires) });
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      onClose={() => !busy && onClose()}
      title={tx.editTitle}
      description={`${tx[entry.type]}: ${entry.label}`}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            {tx.cancel}
          </Button>
          <Button type="submit" form="edit-block-form" disabled={busy}>
            {busy ? tx.saving : tx.save}
          </Button>
        </>
      }
    >
      <form id="edit-block-form" onSubmit={submit} className="space-y-4">
        {error && <Alert variant="danger">{error}</Alert>}
        <TextAreaField label={tx.reason} required maxLength={300} rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
        <TextField
          label={tx.expires}
          type="datetime-local"
          hint={tx.expiresEditHint}
          value={expires}
          onChange={(e) => setExpires(e.target.value)}
        />
      </form>
    </Modal>
  );
}
