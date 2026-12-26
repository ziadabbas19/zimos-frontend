import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@store-builder/ui";
import {
  carrierBookingOf,
  carrierBookingUpdate,
  type CarrierAutoCreateOn,
  type CarrierBooking,
  type CarrierConnection,
} from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useErrorMessage } from "@/lib/errorMessages";
import { useReportDirty } from "@/lib/useUnsavedGuard";
import { fmt, useT } from "@/i18n/LocaleContext";
import { Field } from "@/components/Field";
import { Select } from "@/components/Select";
import { useToast } from "@/components/Toast";

const STRINGS = {
  en: {
    title: "How {name} books",
    isDefault: "Book with {name} when several couriers book on their own",
    autoCreateOn: "Book automatically",
    never: "Never: I book each order myself",
    confirmed: "As soon as an order is confirmed",
    paid: "As soon as an order is paid",
    autoHint:
      "If an order can't be booked, for example because its address isn't in {name}'s list, you get a notification and book it from the order page.",
    allowInspection: "Let the customer open the parcel before accepting it",
    courierNotes: "Notes for the courier",
    courierNotesHint:
      "Printed on every booking unless the order has its own notes.",
    save: "Save",
    saving: "Saving…",
    saved: "{name} booking settings saved.",
  },
  ar: {
    title: "طريقة الحجز مع {name}",
    isDefault: "استخدم {name} إذا كانت أكثر من شركة تحجز تلقائيًا",
    autoCreateOn: "الحجز التلقائي",
    never: "أبدًا: أحجز كل طلب بنفسي",
    confirmed: "بمجرد تأكيد الطلب",
    paid: "بمجرد دفع الطلب",
    autoHint:
      "إذا تعذّر حجز طلب، مثلًا لأن عنوانه غير موجود في قائمة {name}، يصلك إشعار وتحجزه من صفحة الطلب.",
    allowInspection: "السماح للعميل بفتح الشحنة قبل الاستلام",
    courierNotes: "ملاحظات للمندوب",
    courierNotesHint: "تُرسل مع كل حجز ما لم يكن للطلب ملاحظات خاصة به.",
    save: "حفظ",
    saving: "جارٍ الحفظ…",
    saved: "تم حفظ إعدادات الحجز مع {name}.",
  },
};

const MOMENTS: CarrierAutoCreateOn[] = ["never", "confirmed", "paid"];

/** Automatic booking (and who does it when several could), inspection and courier notes of one connected courier. */
export function CarrierBookingSettings({
  carrierCode,
  name,
  connection,
  onForbidden,
  onChanged,
}: {
  carrierCode: string;
  name: string;
  connection: CarrierConnection;
  onForbidden: (err: unknown) => boolean;
  onChanged: () => void;
}) {
  const t = useT(STRINGS);
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const saved = carrierBookingOf(connection);
  const [draft, setDraft] = useState<CarrierBooking>(saved);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // A fresh listing (after any change on the page) resets the form to what is stored.
  useEffect(() => setDraft(carrierBookingOf(connection)), [connection]);

  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  useReportDirty(dirty);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await carrierBookingUpdate(apiClient, workspaceId, carrierCode, {
        ...draft,
        courierNotes: draft.courierNotes?.trim() || null,
      });
      toast.success(fmt(t.saved, { name }));
      onChanged();
    } catch (err) {
      if (!onForbidden(err)) setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="mt-4 space-y-4 border-t border-line pt-4"
    >
      <p className="text-sm font-semibold text-ink">{fmt(t.title, { name })}</p>
      <Field label={t.autoCreateOn} hint={fmt(t.autoHint, { name })}>
        {(field) => (
          <Select
            {...field}
            value={draft.autoCreateOn}
            onChange={(e) =>
              setDraft({
                ...draft,
                autoCreateOn: e.target.value as CarrierAutoCreateOn,
              })
            }
          >
            {MOMENTS.map((m) => (
              <option key={m} value={m}>
                {t[m]}
              </option>
            ))}
          </Select>
        )}
      </Field>
      {/* It decides who books on its own, and nothing else: the courier an order opens on is set with the prices. */}
      {draft.autoCreateOn !== "never" && (
        <label className="flex items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={draft.isDefault}
            onChange={(e) => setDraft({ ...draft, isDefault: e.target.checked })}
          />
          {fmt(t.isDefault, { name })}
        </label>
      )}
      <label className="flex items-center gap-2 text-sm text-ink">
        <input
          type="checkbox"
          checked={draft.allowInspection}
          onChange={(e) =>
            setDraft({ ...draft, allowInspection: e.target.checked })
          }
        />
        {t.allowInspection}
      </label>
      <Field label={t.courierNotes} hint={t.courierNotesHint}>
        {(field) => (
          <textarea
            {...field}
            className="min-h-20 w-full rounded-[0.625rem] border border-line bg-paper px-3 py-2 text-sm text-ink"
            maxLength={500}
            value={draft.courierNotes ?? ""}
            onChange={(e) =>
              setDraft({ ...draft, courierNotes: e.target.value })
            }
          />
        )}
      </Field>
      {error && <p className="text-sm text-danger">{error}</p>}
      <Button type="submit" className="min-h-11" disabled={busy || !dirty}>
        {busy ? t.saving : t.save}
      </Button>
    </form>
  );
}
