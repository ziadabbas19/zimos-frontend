import { useState } from "react";
import { Alert, Button, Input } from "@store-builder/ui";
import { useT } from "@/i18n/LocaleContext";
import { Modal } from "@/components/Modal";
import { TextField } from "@/components/Field";
import { STOCK_LOCATION_STRINGS } from "./stockLocationStrings";
import { useStockError } from "./stockHelpers";

/** Name and address of a location, to add one or rename it. */
export function LocationDialog({
  open,
  initial,
  onClose,
  onSave,
}: {
  open: boolean;
  initial: { name: string; address: string | null } | null;
  onClose: () => void;
  onSave: (body: { name: string; address: string | null }) => Promise<unknown>;
}) {
  const t = useT(STOCK_LOCATION_STRINGS);
  const stockError = useStockError();
  const [name, setName] = useState(initial?.name ?? "");
  const [address, setAddress] = useState(initial?.address ?? "");
  const [error, setError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);

  async function save() {
    if (!name.trim()) {
      setNameError(t.nameRequired);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave({ name: name.trim(), address: address.trim() || null });
    } catch (err) {
      setError(stockError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={saving ? () => undefined : onClose}
      title={initial ? t.renameLocation : t.newLocation}
      footer={
        <>
          <Button variant="outline" className="min-h-11" onClick={onClose} disabled={saving}>
            {t.cancel}
          </Button>
          <Button className="min-h-11" onClick={save} disabled={saving}>
            {saving ? t.saving : t.save}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && (
          <Alert variant="danger" role="alert">
            {error}
          </Alert>
        )}
        <TextField
          label={t.name}
          value={name}
          maxLength={100}
          required
          error={nameError}
          onChange={(e) => {
            setName(e.target.value);
            setNameError(undefined);
          }}
        />
        <TextField label={t.address} hint={t.addressHint} value={address} maxLength={500} onChange={(e) => setAddress(e.target.value)} />
      </div>
    </Modal>
  );
}

/** A whole number of units with its own Save: setting what a location holds. */
export function QuantityEditor({
  label,
  value,
  onSave,
}: {
  label: string;
  value: number;
  onSave: (quantity: number) => Promise<unknown>;
}) {
  const t = useT(STOCK_LOCATION_STRINGS);
  const [draft, setDraft] = useState(String(value));
  const [saving, setSaving] = useState(false);
  const next = Math.floor(Number(draft));
  const valid = draft.trim() !== "" && Number.isFinite(next) && next >= 0;

  return (
    <form
      className="flex items-center justify-end gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!valid || next === value) return;
        setSaving(true);
        try {
          await onSave(next);
        } catch {
          setDraft(String(value));
        } finally {
          setSaving(false);
        }
      }}
    >
      <Input
        type="number"
        inputMode="numeric"
        min={0}
        value={draft}
        aria-label={label}
        onChange={(e) => setDraft(e.target.value)}
        className="h-11 w-24"
      />
      <Button type="submit" variant="outline" className="min-h-11" disabled={saving || !valid || next === value}>
        {saving ? t.saving : t.set}
      </Button>
    </form>
  );
}
