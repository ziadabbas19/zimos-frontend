import { useId, useMemo, useRef, useState } from "react";
import { Alert, Button } from "@store-builder/ui";
import { ApiError } from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useErrorMessage } from "@/lib/errorMessages";
import { useWorkspace } from "@/context/WorkspaceContext";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { Textarea } from "@/components/Textarea";
import { useToast } from "@/components/Toast";
import {
  DEFAULT_WHATSAPP_TEMPLATE,
  ENGLISH_WHATSAPP_TEMPLATE,
  WHATSAPP_PLACEHOLDERS,
  WHATSAPP_TEMPLATE_MAX,
  fillWhatsAppTemplate,
  type WhatsAppPlaceholder,
} from "@/lib/whatsapp";

/**
 * Role keys that can change the message: PATCH /workspaces/:id needs
 * website.edit, and this key orders.manage on top — only the owner and a
 * workspace manager hold both (SYSTEM_ROLES in the backend). Anyone else sees
 * it read-only; a 403 on save turns the card read-only too.
 */
const EDITOR_ROLES: ReadonlySet<string> = new Set(["owner", "workspace_manager"]);

const STRINGS = {
  en: {
    language: "Your customer reads this message, so it is in their language, not the dashboard's.",
    toEnglish: "Write it in English",
    toArabic: "Write it in Arabic",
    placeholders: "Insert a detail:",
    placeholder_store: "Store name",
    placeholder_orderNumber: "Order number",
    placeholder_items: "Items",
    placeholder_total: "Total",
    placeholder_customerName: "Customer name",
    message: "Message",
    count: "{n} / {max} characters",
    preview: "What your customer reads (a sample order)",
    usingDefault: "This store uses the default message.",
    readOnlyTitle: "View only",
    readOnly: "Only the store owner or a workspace manager can change this message.",
    save: "Save message",
    saving: "Saving…",
    restore: "Use the default message",
    saved: "WhatsApp message saved.",
    restored: "The default message is back.",
  },
  ar: {
    language: "يقرأ عميلك هذه الرسالة، فهي بلغته هو لا بلغة لوحة التحكم.",
    toEnglish: "اكتبها بالإنجليزية",
    toArabic: "اكتبها بالعربية",
    placeholders: "أدرج بيانًا:",
    placeholder_store: "اسم المتجر",
    placeholder_orderNumber: "رقم الطلب",
    placeholder_items: "المنتجات",
    placeholder_total: "الإجمالي",
    placeholder_customerName: "اسم العميل",
    message: "الرسالة",
    count: "{n} / {max} حرفًا",
    preview: "ما يقرأه عميلك (طلب تجريبي)",
    usingDefault: "يستخدم هذا المتجر الرسالة الافتراضية.",
    readOnlyTitle: "عرض فقط",
    readOnly: "يمكن لمالك المتجر أو مدير مساحة العمل فقط تغيير هذه الرسالة.",
    save: "حفظ الرسالة",
    saving: "جارٍ الحفظ…",
    restore: "استخدام الرسالة الافتراضية",
    saved: "تم حفظ رسالة واتساب.",
    restored: "عادت الرسالة الافتراضية.",
  },
} satisfies Messages;

/** The sample order, in the language of the message rather than the dashboard's. */
const SAMPLES = {
  ar: { items: "2 × قميص كتان (أزرق، L)", total: "850 ج.م.", customerName: "منى علي" },
  en: { items: "2 × Linen shirt (Blue, L)", total: "EGP 850", customerName: "Mona Ali" },
};

export function WhatsAppMessageSection() {
  const t = useT(STRINGS);
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const { currentWorkspace, applySavedWorkspace } = useWorkspace();
  const textareaId = useId();
  const countId = useId();
  const textarea = useRef<HTMLTextAreaElement>(null);

  const stored = currentWorkspace?.settings?.confirmation_whatsapp_template ?? null;
  const [saved, setSaved] = useState<string | null>(stored);
  const [draft, setDraft] = useState<string>(stored ?? DEFAULT_WHATSAPP_TEMPLATE);
  const [forbidden, setForbidden] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const editable = EDITOR_ROLES.has(currentWorkspace?.role ?? "") && !forbidden;
  const current = saved ?? DEFAULT_WHATSAPP_TEMPLATE;
  const dirty = draft.trim() !== current.trim();
  // One direction for the whole message: a line that is only "{items}" does not jump to the other side.
  const language = /[\u0600-\u06FF]/.test(draft) ? "ar" : "en";
  const dir = language === "ar" ? "rtl" : "ltr";
  const preview = useMemo(
    () => fillWhatsAppTemplate(draft, { store: currentWorkspace?.name ?? "", orderNumber: "ORD-1042", ...SAMPLES[language] }),
    [draft, currentWorkspace?.name, language]
  );
  // The other language's ready message is offered while the box holds a ready one, so nobody's own words are replaced.
  const isReady = [DEFAULT_WHATSAPP_TEMPLATE, ENGLISH_WHATSAPP_TEMPLATE].some((ready) => ready === draft.trim());

  function insert(key: WhatsAppPlaceholder) {
    const el = textarea.current;
    const token = `{${key}}`;
    if (!el) {
      setDraft((prev) => prev + token);
      return;
    }
    const start = el.selectionStart ?? draft.length;
    const end = el.selectionEnd ?? draft.length;
    const next = draft.slice(0, start) + token + draft.slice(end);
    if (next.length > WHATSAPP_TEMPLATE_MAX) return;
    setDraft(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + token.length, start + token.length);
    });
  }

  async function save(template: string | null) {
    setSaving(true);
    setError(null);
    try {
      // The default is stored as "nothing", so a later change to it reaches this store too.
      const value = template === null || template.trim() === DEFAULT_WHATSAPP_TEMPLATE.trim() ? null : template.trim();
      const workspace = await apiClient.updateWorkspace(workspaceId, {
        settings: { confirmation_whatsapp_template: value },
      });
      const next = workspace.settings?.confirmation_whatsapp_template ?? null;
      setSaved(next);
      setDraft(next ?? DEFAULT_WHATSAPP_TEMPLATE);
      applySavedWorkspace(workspace);
      toast.success(template === null ? t.restored : t.saved);
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setForbidden(true);
        setDraft(current);
      } else {
        setError(errorMessage(err));
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-[var(--radius-card)] border border-line p-5">
      <div className="space-y-4">
        {!editable && (
          <Alert>
            <p className="font-medium">{t.readOnlyTitle}</p>
            <p>{t.readOnly}</p>
          </Alert>
        )}

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <p className="min-w-0 text-sm text-ink-soft">{t.language}</p>
          {editable && isReady && (
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              disabled={saving}
              onClick={() => setDraft(language === "ar" ? ENGLISH_WHATSAPP_TEMPLATE : DEFAULT_WHATSAPP_TEMPLATE)}
            >
              {language === "ar" ? t.toEnglish : t.toArabic}
            </Button>
          )}
        </div>

        {/* The message and what the customer reads, side by side where there is room. */}
        <div className="grid gap-5 @3xl:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-1.5">
            <label htmlFor={textareaId} className="text-sm font-medium text-ink">
              {t.message}
            </label>
            <Textarea
              ref={textarea}
              id={textareaId}
              dir={dir}
              rows={7}
              value={draft}
              maxLength={WHATSAPP_TEMPLATE_MAX}
              readOnly={!editable}
              aria-describedby={countId}
              onChange={(e) => setDraft(e.target.value)}
            />
            <p id={countId} className="text-xs text-ink-soft">
              {fmt(t.count, { n: draft.length, max: WHATSAPP_TEMPLATE_MAX })}
              {saved === null && !dirty && <> · {t.usingDefault}</>}
            </p>
            {editable && (
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span className="text-sm text-ink-soft">{t.placeholders}</span>
                {WHATSAPP_PLACEHOLDERS.map((key) => (
                  <Button key={key} type="button" variant="outline" size="sm" className="min-h-11" onClick={() => insert(key)} disabled={saving}>
                    {t[`placeholder_${key}`]}
                  </Button>
                ))}
              </div>
            )}
          </div>

          <div className="flex min-w-0 flex-col gap-1.5">
            <p className="text-sm font-medium text-ink">{t.preview}</p>
            {/* As it sits in the chat: a sent bubble on the chat's ground. */}
            <div className="flex-1 rounded-[0.75rem] bg-paper-sunken p-4" dir={dir}>
              <p
                data-slot="whatsapp-preview"
                lang={language}
                className="ms-auto w-fit max-w-[26rem] rounded-2xl rounded-se-sm bg-success-soft px-4 py-3 text-sm leading-6 break-words whitespace-pre-line text-ink"
              >
                {preview}
              </p>
            </div>
          </div>
        </div>

        {error && <Alert variant="danger">{error}</Alert>}

        {editable && (
          <div className="flex flex-wrap justify-end gap-2">
            {saved !== null && (
              <Button variant="outline" className="min-h-11" disabled={saving} onClick={() => void save(null)}>
                {t.restore}
              </Button>
            )}
            <Button
              className="min-h-11"
              disabled={saving || !dirty || draft.trim() === ""}
              onClick={() => void save(draft)}
            >
              {saving ? t.saving : t.save}
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
