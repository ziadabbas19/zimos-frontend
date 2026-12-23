import { useEffect, useState } from "react";
import { Button } from "@store-builder/ui";
import { ApiError, HTML_BLOCK_MAX_CSS, HTML_BLOCK_MAX_HTML, getHtmlBlock, saveHtmlBlock } from "@store-builder/api-client";
import { Field } from "@/components/Field";
import { Textarea } from "@/components/Textarea";
import { apiClient } from "@/lib/apiClient";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { newHtmlBlockId } from "./blocks";
import { useEditorLocale, type EditorLocale } from "./editorLocale";

/**
 * The HTML and CSS of an `html_block` element (backend customCode/htmlBlocks.js).
 *
 * The code is not a prop: the page tree only names the block (props.blockId)
 * and never holds markup. This field reads the block's code when it opens
 * and saves it with its own button, and what is saved is live at once, on
 * every page and funnel step that names the block (a copied element names
 * the same one). A save also writes the time it was saved into
 * props.savedAt, so the preview draws the page again with the new code.
 *
 * An element that names no block yet (one made before blocks had ids) is
 * given one here. The inspector draws it keyed by the block, so another
 * block starts from its own code.
 */
const STRINGS = {
  en: {
    html: "HTML",
    css: "CSS",
    hint: "Saved code is live on your store right away, on every page that has this section. It runs in a frame of its own.",
    save: "Save code",
    saving: "Saving…",
    saved: "Saved — live on the store",
    unsaved: "Not saved yet",
    loading: "Loading the code…",
    loadFailed: "The code could not be loaded.",
    retry: "Try again",
    forbidden: "Saving code needs the permission to publish the website.",
    failed: "The code was not saved. Try again.",
  },
  ar: {
    html: "HTML",
    css: "CSS",
    hint: "الكود بيظهر في متجرك أول ما تحفظه، في كل صفحة فيها القسم ده. وبيشتغل في إطار لوحده.",
    save: "احفظ الكود",
    saving: "بيتحفظ…",
    saved: "اتحفظ — ظاهر في المتجر",
    unsaved: "لسه ما اتحفظش",
    loading: "بنحمّل الكود…",
    loadFailed: "الكود ما اتحمّلش.",
    retry: "جرّب تاني",
    forbidden: "حفظ الكود محتاج صلاحية نشر الموقع.",
    failed: "الكود ما اتحفظش. جرّب تاني.",
  },
} satisfies Record<EditorLocale, Record<string, string>>;

type Status = "loading" | "loadFailed" | "idle" | "saving" | "saved" | "failed" | "forbidden";

export function HtmlCodeField({ blockId, onChange }: { blockId: string; onChange: (key: string, value: unknown) => void }) {
  const t = STRINGS[useEditorLocale()];
  const workspaceId = useWorkspaceId();
  const [html, setHtml] = useState("");
  const [css, setCss] = useState("");
  const [saved, setSaved] = useState({ html: "", css: "" });
  const [status, setStatus] = useState<Status>("loading");
  const [attempt, setAttempt] = useState(0);

  // An element without a block of its own gets one; the code is read once it has it.
  useEffect(() => {
    if (!blockId) onChange("blockId", newHtmlBlockId());
  }, [blockId, onChange]);

  useEffect(() => {
    if (!blockId || !workspaceId) return;
    let live = true;
    getHtmlBlock(apiClient, workspaceId, blockId).then(
      (block) => {
        if (!live) return;
        setHtml(block.html);
        setCss(block.css);
        setSaved({ html: block.html, css: block.css });
        setStatus("idle");
      },
      () => live && setStatus("loadFailed")
    );
    return () => {
      live = false;
    };
  }, [workspaceId, blockId, attempt]);

  const dirty = html !== saved.html || css !== saved.css;

  const save = async () => {
    if (!workspaceId || !blockId) return;
    setStatus("saving");
    try {
      const block = await saveHtmlBlock(apiClient, workspaceId, blockId, { html, css });
      setSaved({ html: block.html, css: block.css });
      setStatus("saved");
      onChange("savedAt", block.updatedAt ?? new Date().toISOString());
    } catch (err) {
      setStatus(err instanceof ApiError && err.status === 403 ? "forbidden" : "failed");
    }
  };

  if (status === "loading") return <p className="text-sm text-muted">{t.loading}</p>;
  if (status === "loadFailed") {
    return (
      <div className="flex items-center gap-3 text-sm text-muted">
        <span>{t.loadFailed}</span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            setStatus("loading");
            setAttempt((n) => n + 1);
          }}
        >
          {t.retry}
        </Button>
      </div>
    );
  }

  const note =
    status === "saving" ? t.saving : status === "forbidden" ? t.forbidden : status === "failed" ? t.failed : dirty ? t.unsaved : status === "saved" ? t.saved : "";

  return (
    <div className="space-y-3">
      <Field label={t.html} hint={t.hint}>
        {({ id }) => (
          <Textarea
            id={id}
            dir="ltr"
            rows={10}
            spellCheck={false}
            maxLength={HTML_BLOCK_MAX_HTML}
            className="font-mono text-xs"
            placeholder={'<div class="promo">…</div>'}
            value={html}
            onChange={(e) => setHtml(e.target.value)}
          />
        )}
      </Field>
      <Field label={t.css}>
        {({ id }) => (
          <Textarea
            id={id}
            dir="ltr"
            rows={6}
            spellCheck={false}
            maxLength={HTML_BLOCK_MAX_CSS}
            className="font-mono text-xs"
            placeholder={".promo { padding: 24px; }"}
            value={css}
            onChange={(e) => setCss(e.target.value)}
          />
        )}
      </Field>
      <div className="flex items-center gap-3">
        <Button type="button" disabled={!dirty || status === "saving"} onClick={save}>
          {status === "saving" ? t.saving : t.save}
        </Button>
        {note && (
          <span role="status" className={`text-xs ${status === "forbidden" || status === "failed" ? "text-danger" : "text-muted"}`}>
            {note}
          </span>
        )}
      </div>
    </div>
  );
}
