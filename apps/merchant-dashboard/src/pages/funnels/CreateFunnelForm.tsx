import { useMemo, useState, type FormEvent } from "react";
import { Button, Input, Label, cn } from "@store-builder/ui";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useToast } from "@/components/Toast";
import { fmt, textIn, useCommon, useLocale, useT, type Locale, type Messages } from "@/i18n/LocaleContext";
import {
  STARTER_TEMPLATE_IDS,
  createFunnelFromStarter,
  starterPlan,
  useFunnelErrorMessage,
  type StarterTemplateId,
  type UiStepType,
} from "./funnelAdapter";
import { partialFunnelIdOf } from "./funnelErrors";
import { STARTER_TEMPLATE_TEXT } from "./FunnelEditorPage.strings";
import { StepChain } from "./StepChain";

const FORM_STRINGS = {
  en: {
    name: "Name",
    nameRequired: "Give the funnel a name.",
    namePlaceholder: "Headphones Pro offer, Ramadan",
    startFrom: "Start from",
    toastCreated: "\"{name}\" created.",
    toastCreatedPartial: "The funnel was created but its starter steps couldn't all be added: {message}",
    creating: "Creating…",
    createAndOpen: "Create and open editor",
  },
  ar: {
    name: "الاسم",
    nameRequired: "اكتب اسمًا لمسار البيع.",
    namePlaceholder: "عرض السماعة، رمضان",
    startFrom: "ابدأ من",
    toastCreated: "تم إنشاء «{name}».",
    toastCreatedPartial: "تم إنشاء مسار البيع لكن تعذّرت إضافة كل الخطوات المبدئية: {message}",
    creating: "جارٍ الإنشاء…",
    createAndOpen: "إنشاء وفتح المحرر",
  },
} satisfies Messages;

interface StartTemplate {
  id: StarterTemplateId;
  name: string;
  description: string;
  types: UiStepType[];
}

/** Names/descriptions live in FunnelEditorPage.strings (the editor offers the same starters on an empty funnel). */
function startTemplates(locale: Locale): StartTemplate[] {
  return STARTER_TEMPLATE_IDS.map((id) => ({
    id,
    ...textIn(STARTER_TEMPLATE_TEXT, locale)[id],
    types: starterPlan(id, locale).steps.map((s) => s.type),
  }));
}

/** The one-screen form the wizard replaced; kept for callers that want name + template only. */
export function CreateFunnelForm({ onCancel, onCreated }: { onCancel: () => void; onCreated: (id: string) => void }) {
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  const t = useT(FORM_STRINGS);
  const c = useCommon();
  const { language, locale } = useLocale();
  const describeError = useFunnelErrorMessage();
  const [name, setName] = useState("");
  const [templateId, setTemplateId] = useState<StarterTemplateId>("blank");
  const templates = useMemo(() => startTemplates(locale), [language, locale]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError(t.nameRequired);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const funnel = await createFunnelFromStarter(workspaceId, name.trim(), templateId, locale);
      toast.success(fmt(t.toastCreated, { name: funnel.name }));
      onCreated(funnel.id);
    } catch (err) {
      const partial = partialFunnelIdOf(err);
      if (partial) {
        toast.error(fmt(t.toastCreatedPartial, { message: describeError(err) }));
        onCreated(partial);
        return;
      }
      setError(describeError(err));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="funnel-name">{t.name}</Label>
        <Input id="funnel-name" dir="auto" maxLength={200} value={name} onChange={(e) => setName(e.target.value)} placeholder={t.namePlaceholder} autoFocus />
        {error && <p className="text-xs font-medium text-danger">{error}</p>}
      </div>

      <div className="space-y-2">
        <Label>{t.startFrom}</Label>
        <div className="grid gap-2 sm:grid-cols-2">
          {templates.map((tpl) => {
            const active = tpl.id === templateId;
            return (
              <label
                key={tpl.id}
                className={cn(
                  "cursor-pointer rounded-2xl border p-3 transition-colors",
                  active ? "border-primary bg-primary-soft ring-1 ring-primary/30" : "border-line hover:border-primary/50"
                )}
              >
                <input type="radio" name="funnel-template" className="sr-only" checked={active} onChange={() => setTemplateId(tpl.id)} />
                <p className={cn("text-sm font-semibold", active ? "text-primary-dark" : "text-ink")}>{tpl.name}</p>
                <p className="mt-0.5 text-xs text-ink-soft">{tpl.description}</p>
                <StepChain types={tpl.types} className="mt-2" />
              </label>
            );
          })}
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-1">
        <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
          {c.cancel}
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? t.creating : t.createAndOpen}
        </Button>
      </div>
    </form>
  );
}
