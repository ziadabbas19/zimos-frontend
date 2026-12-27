import { useState } from "react";
import { IconSparkle } from "@/components/icons";
import { Button } from "@store-builder/ui";
import type { AiDialect, AiProductOutput } from "@store-builder/api-client";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { runAiJob, useAiDialects, useAiErrorText } from "@/lib/aiRun";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { Select } from "@/components/Select";

const STRINGS = {
  en: {
    write: "Write with AI",
    writing: "Writing…",
    language: "AI language",
    needName: "Type the product name, or add its picture first.",
    hint: "Written from the name and the pictures; a missing name is written too. Nothing is saved until you save the product.",
  },
  ar: {
    write: "اكتب بالذكاء الاصطناعي",
    writing: "جارٍ الكتابة…",
    language: "لغة الذكاء الاصطناعي",
    needName: "اكتب اسم المنتج أو أضف صورته أولًا.",
    hint: "يُكتب من الاسم والصور، ويُكتب الاسم أيضًا إن لم يكن موجودًا. لا يُحفظ شيء حتى تحفظ المنتج.",
  },
} satisfies Messages;

/** The most pictures the API takes for one product (ai/features.js). */
const AI_PICTURES_MAX = 6;

/**
 * The product form's AI entry point (SPEC §19 "Create product with AI"):
 * writes the description from the product's name and its pictures, in the
 * chosen dialect, into the form — a draft until the merchant saves.
 */
export function AiDescriptionButton({ name, imageUrls = [], onWritten }: { name: string; imageUrls?: string[]; onWritten: (output: AiProductOutput) => void }) {
  const t = useT(STRINGS);
  const workspaceId = useWorkspaceId();
  const dialects = useAiDialects();
  const aiError = useAiErrorText();
  const [dialect, setDialect] = useState<AiDialect>("egyptian");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function write() {
    // The model reads pictures over the web: one that is only on this computer, or still uploading, is not sent.
    const pictures = imageUrls.filter((url) => /^https?:\/\//i.test(url)).slice(0, AI_PICTURES_MAX);
    if (name.trim().length < 2 && pictures.length === 0) return setError(t.needName);
    setBusy(true);
    setError(null);
    try {
      const job = await runAiJob(workspaceId, "product", { name: name.trim(), dialect, ...(pictures.length > 0 ? { imageUrls: pictures } : {}) });
      if (job.output) onWritten(job.output);
    } catch (err) {
      setError(aiError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-2">
        <Select aria-label={t.language} value={dialect} onChange={(e) => setDialect(e.target.value as AiDialect)} className="h-9 w-auto" disabled={busy}>
          {dialects.map((d) => (
            <option key={d.value} value={d.value}>
              {d.label}
            </option>
          ))}
        </Select>
        <Button type="button" size="sm" variant="outline" className="min-h-11" onClick={() => void write()} disabled={busy}>
          <IconSparkle className="size-4" aria-hidden />
          {busy ? t.writing : t.write}
        </Button>
      </div>
      {error ? <p className="text-xs font-medium text-danger">{error}</p> : <p className="text-xs text-ink-soft">{t.hint}</p>}
    </div>
  );
}
