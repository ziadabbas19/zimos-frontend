import { useState, type FormEvent } from "react";
import { useParams } from "react-router-dom";
import { Send } from "lucide-react";
import { Alert, Button, cn } from "@store-builder/ui";
import type {
  AdminSupportTicketThread as Thread,
  SupportTicketPriority,
  SupportTicketStatus,
} from "@store-builder/api-client";
import { CanLink } from "@/components/Can";
import { PageHeader } from "@/components/PageHeader";
import { DataState } from "@/components/DataState";
import { SelectField, TextAreaField } from "@/components/forms";
import { Panel } from "@/components/Panel";
import { Status, StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/Toast";
import { useAuth } from "@/context/AuthContext";
import { P } from "@/lib/permissions";
import { useAsync } from "@/lib/useAsync";
import { getErrorMessage } from "@/lib/errors";
import * as adminApi from "@/lib/adminApi";
import { formatDateTime, formatRelative } from "@/lib/format";
import { TICKET_PRIORITIES, TICKET_STATUSES, priorityBadge, ticketPriorityLabel, ticketStatusLabel } from "@/lib/tickets";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";

const STRINGS = {
  en: {
    replySent: "Reply sent.",
    updated: "Ticket updated.",
    tickets: "Support tickets",
    opened: "{store} · {category} · opened {when} by {who}",
    deletedWorkspace: "Deleted workspace",
    aDeletedUser: "a deleted user",
    deletedUser: "Deleted user",
    conversation: "Conversation",
    platformTeam: "· platform team",
    merchant: "· merchant",
    closed: "This ticket is closed. Re-open it from its Status box to reply.",
    reply: "Reply",
    replyHelp: "The merchant sees replies signed “Zimos support”.",
    message: "Message",
    thenSet: "Then set the ticket to",
    sending: "Sending…",
    send: "Send reply",
    ticket: "Ticket",
    status: "Status",
    priority: "Priority",
    workspace: "Workspace",
    openedBy: "Opened by",
    lastMessage: "Last message",
  },
  ar: {
    replySent: "أُرسل الرد.",
    updated: "تم تحديث التذكرة.",
    tickets: "تذاكر الدعم",
    opened: "{store} · {category} · فُتحت {when} بواسطة {who}",
    deletedWorkspace: "متجر محذوف",
    aDeletedUser: "مستخدم محذوف",
    deletedUser: "مستخدم محذوف",
    conversation: "المحادثة",
    platformTeam: "· فريق المنصة",
    merchant: "· التاجر",
    closed: "هذه التذكرة مغلقة. أعد فتحها من خانة الحالة للرد.",
    reply: "الرد",
    replyHelp: "يرى التاجر الردود بتوقيع \"Zimos support\".",
    message: "الرسالة",
    thenSet: "ثم اجعل التذكرة",
    sending: "جارٍ الإرسال…",
    send: "إرسال الرد",
    ticket: "التذكرة",
    status: "الحالة",
    priority: "الأولوية",
    workspace: "المتجر",
    openedBy: "فتحها",
    lastMessage: "آخر رسالة",
  },
} satisfies Messages;

type ReplyStatus = Exclude<SupportTicketStatus, "closed">;

export function TicketDetailPage() {
  const tx = useT(STRINGS);
  const { id = "" } = useParams();
  const toast = useToast();
  const { can } = useAuth();
  const canManage = can(P.SUPPORT_MANAGE);
  const { data, loading, error, refresh, setData } = useAsync(() => adminApi.getTicket(id), [id]);
  const [reply, setReply] = useState("");
  const [after, setAfter] = useState<ReplyStatus>("pending");
  const [sending, setSending] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const ticket = data?.ticket;
  const raised = ticket ? priorityBadge(ticket.priority) : null;

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!reply.trim()) return;
    setSending(true);
    setReplyError(null);
    try {
      const res = await adminApi.replyTicket(id, { body: reply.trim(), status: after });
      setData((prev: Thread | null) => {
        if (!prev) throw new Error("Ticket not loaded.");
        return { ticket: res.ticket, messages: [...prev.messages, res.message] };
      });
      setReply("");
      setAfter("pending");
      toast.success(tx.replySent);
    } catch (err) {
      setReplyError(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  }

  async function update(patch: { status?: SupportTicketStatus; priority?: SupportTicketPriority }) {
    setSaving(true);
    try {
      const updated = await adminApi.updateTicket(id, patch);
      setData((prev: Thread | null) => {
        if (!prev) throw new Error("Ticket not loaded.");
        return { ...prev, ticket: updated };
      });
      toast.success(tx.updated);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        title={ticket?.subject ?? tx.ticket}
        titleBadge={
          ticket ? (
            <>
              <Status value={ticket.status} label={ticketStatusLabel(ticket.status)} />
              {raised && <StatusBadge tone={raised.tone}>{raised.label}</StatusBadge>}
            </>
          ) : undefined
        }
        description={
          ticket
            ? fmt(tx.opened, {
                store: ticket.workspaceName ?? tx.deletedWorkspace,
                category: ticket.category,
                when: formatRelative(ticket.createdAt),
                who: ticket.createdBy ?? tx.aDeletedUser,
              })
            : undefined
        }
        back={{ to: "/tickets", label: tx.tickets }}
      />
      <DataState loading={loading && !data} error={error} onRetry={() => void refresh()}>
        {data && ticket && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
            <div className="space-y-4">
              <Panel title={tx.conversation} flush>
                <ol className="divide-y divide-line">
                  {data.messages.map((m) => (
                    <li key={m.id} className={cn("px-4 py-4", m.authorType === "admin" && "bg-primary-soft/40")}>
                      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2 text-xs text-ink-soft">
                        <span>
                          <span className="font-semibold text-ink">{m.authorName ?? tx.deletedUser}</span>{" "}
                          {m.authorType === "admin" ? tx.platformTeam : tx.merchant}
                          {m.authorEmail ? ` · ${m.authorEmail}` : ""}
                        </span>
                        <span title={formatDateTime(m.createdAt)}>{formatRelative(m.createdAt)}</span>
                      </div>
                      <p className="whitespace-pre-wrap wrap-break-word text-sm text-ink">{m.body}</p>
                    </li>
                  ))}
                </ol>
              </Panel>

              {!canManage ? null : ticket.status === "closed" ? (
                <Alert>{tx.closed}</Alert>
              ) : (
                <Panel title={tx.reply} description={tx.replyHelp}>
                  <form onSubmit={send} className="space-y-3">
                    {replyError && <Alert variant="danger">{replyError}</Alert>}
                    <TextAreaField
                      label={tx.message}
                      required
                      rows={5}
                      maxLength={5000}
                      value={reply}
                      onChange={(e) => setReply(e.target.value)}
                    />
                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <SelectField
                        label={tx.thenSet}
                        className="w-60"
                        value={after}
                        onChange={(e) => setAfter(e.target.value as ReplyStatus)}
                      >
                        <option value="pending">{ticketStatusLabel("pending")}</option>
                        <option value="resolved">{ticketStatusLabel("resolved")}</option>
                        <option value="open">{ticketStatusLabel("open")}</option>
                      </SelectField>
                      <Button type="submit" disabled={sending || !reply.trim()}>
                        <Send /> {sending ? tx.sending : tx.send}
                      </Button>
                    </div>
                  </form>
                </Panel>
              )}
            </div>

            <Panel title={tx.ticket} className="h-fit">
              <div className="space-y-4">
                {canManage && (
                  <>
                    <SelectField
                      label={tx.status}
                      value={ticket.status}
                      disabled={saving}
                      onChange={(e) => void update({ status: e.target.value as SupportTicketStatus })}
                    >
                      {TICKET_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {ticketStatusLabel(s)}
                        </option>
                      ))}
                    </SelectField>
                    <SelectField
                      label={tx.priority}
                      value={ticket.priority}
                      disabled={saving}
                      onChange={(e) => void update({ priority: e.target.value as SupportTicketPriority })}
                    >
                      {TICKET_PRIORITIES.map((p) => (
                        <option key={p} value={p}>
                          {ticketPriorityLabel(p)}
                        </option>
                      ))}
                    </SelectField>
                  </>
                )}
                <dl className={cn("space-y-2 text-sm", canManage && "border-t border-line pt-3")}>
                  {!canManage && (
                    <div className="flex justify-between gap-2">
                      <dt className="text-ink-soft">{tx.priority}</dt>
                      <dd>{ticketPriorityLabel(ticket.priority)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-soft">{tx.workspace}</dt>
                    <dd>
                      <CanLink permission={P.WORKSPACES_VIEW} to={`/workspaces/${ticket.workspaceId}`} className="hover:text-primary">
                        {ticket.workspaceName ?? tx.deletedWorkspace}
                      </CanLink>
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-soft">{tx.openedBy}</dt>
                    <dd className="truncate" title={ticket.createdByEmail}>
                      {ticket.createdBy ?? tx.deletedUser}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-soft">{tx.lastMessage}</dt>
                    <dd>{formatRelative(ticket.lastMessageAt)}</dd>
                  </div>
                </dl>
              </div>
            </Panel>
          </div>
        )}
      </DataState>
    </div>
  );
}
