import { textIn } from "@/i18n/LocaleContext";
import { useEffect, useRef, useState } from "react";
import { Button } from "@store-builder/ui";
import { HTML_BLOCK_MAX_CSS, HTML_BLOCK_MAX_HTML, getHtmlBlock, saveHtmlBlock } from "@store-builder/api-client";
import { Field } from "@/components/Field";
import { Textarea } from "@/components/Textarea";
import { apiClient } from "@/lib/apiClient";
import { ApiError } from "@/lib/errors";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { newHtmlBlockId } from "./blocks";
import { clashedCode, codeClashSettled, codeClashes, codeSaved, codeStored, codeWaits, storeWaitingCode } from "./waitingCode";
import { useEditorLocale, type EditorLocale } from "./editorLocale";

/**
 * The HTML and CSS of an `html_block` element (backend customCode/htmlBlocks.js).
 *
 * The code is not a prop: the page tree only names the block (props.blockId)
 * and never holds markup. This field reads the block's code when it opens and
 * saves it by itself a moment after the merchant stops typing, as the editor
 * saves the page: a draft the preview draws, which goes live with Publish
 * like the rest of the page. A save also writes the time it was saved into
 * props.savedAt, so the page has something new to publish and the preview
 * draws it again. Until it is stored it is told to waitingCode.ts, so nothing
 * is published or left without it.
 *
 * Each save names the code it was made over. When a newer one is stored by
 * then (another tab), the server refuses it, and the merchant chooses here:
 * nothing is sent until they do.
 *
 * A copied element names a block of its own and the one it came from
 * (props.copyOf, canvasTools.cloneElement): until it has code of its own it
 * opens with that block's. An element that names no block yet (one made
 * before blocks had ids) is given one here. The inspector draws the field
 * keyed by the block, so another block starts from its own code.
 */
const STRINGS = {
  en: {
    html: "HTML",
    css: "CSS",
    hint: "Saved as you type. Shoppers see it when you publish. It runs in a frame of its own.",
    cssHint: "The section doesn't take your store's font or colours: set them here.",
    saving: "Saving…",
    saved: "Saved. Shoppers see it when you publish",
    live: "This is what shoppers see now",
    loading: "Loading the code…",
    loadFailed: "The code could not be loaded.",
    failed: "The code was not saved.",
    retry: "Try again",
    clash: "This code was changed somewhere else. Yours is here and not saved yet.",
    clashNewer: "Show the newer one",
    clashMine: "Keep mine",
  },
  ar: {
    html: "HTML",
    css: "CSS",
    hint: "يُحفظ أثناء الكتابة، ويراه العملاء عند النشر. ويعمل داخل إطار خاص به.",
    cssHint: "لا يأخذ القسم خط متجرك ولا ألوانه: حددها هنا.",
    saving: "جارٍ الحفظ…",
    saved: "تم الحفظ. يراه العملاء عند النشر",
    live: "هذا ما يراه العملاء الآن",
    loading: "جارٍ تحميل الكود…",
    loadFailed: "تعذّر تحميل الكود.",
    failed: "لم يُحفظ الكود.",
    retry: "حاول مرة أخرى",
    clash: "تغيّر هذا الكود من مكان آخر. الكود الخاص بك ما زال هنا ولم يُحفظ بعد.",
    clashNewer: "عرض الأحدث",
    clashMine: "الاحتفاظ بنسختي",
  },
} satisfies Record<EditorLocale, Record<string, string>>;

type Status = "loading" | "loadFailed" | "idle" | "saving" | "saved" | "failed" | "clash";

// How long after the last key the code is saved.
const SAVE_AFTER_MS = 800;

export function HtmlCodeField({ blockId, copyOf, onChange }: { blockId: string; copyOf?: string; onChange: (key: string, value: unknown) => void }) {
  const t = textIn(STRINGS, useEditorLocale());
  const workspaceId = useWorkspaceId();
  const [html, setHtml] = useState("");
  const [css, setCss] = useState("");
  const [status, setStatus] = useState<Status>("loading");
  const [live, setLive] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // What the server has, and what is waiting to be sent: read by the timer and on leaving.
  const saved = useRef({ html: "", css: "" });
  const pending = useRef<{ html: string; css: string } | null>(null);
  /** Which code `saved` is on the server; undefined: the next save goes in whatever is there. */
  const over = useRef<string | undefined>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const changed = useRef(onChange);
  useEffect(() => {
    changed.current = onChange;
  }, [onChange]);

  // An element without a block of its own gets one; the code is read once it has it.
  useEffect(() => {
    if (!blockId) onChange("blockId", newHtmlBlockId());
  }, [blockId, onChange]);

  useEffect(() => {
    if (!blockId || !workspaceId) return;
    let open = true;
    // Refused before this field was opened: the merchant still has to choose.
    const kept = clashedCode(blockId);
    if (kept) {
      setHtml(kept.html);
      setCss(kept.css);
      pending.current = kept;
      codeWaits(blockId, () => send.current());
      setStatus("clash");
      return;
    }
    // Code of this block that a closed field could not store goes first, or the one read here would be the older.
    const read = async () => {
      if (!(await storeWaitingCode(blockId))) throw new Error("not stored");
      return getHtmlBlock(apiClient, workspaceId, blockId, copyOf);
    };
    read().then(
      (block) => {
        if (!open) return;
        setHtml(block.html);
        setCss(block.css);
        saved.current = { html: block.html, css: block.css };
        over.current = block.version;
        setLive(block.live);
        setStatus("idle");
      },
      () => {
        if (!open) return;
        // What a closed field had left turned out to be refused: read again, it opens on it.
        if (clashedCode(blockId)) setAttempt((n) => n + 1);
        else setStatus("loadFailed");
      }
    );
    return () => {
      open = false;
    };
  }, [workspaceId, blockId, copyOf, attempt]);

  // The save, kept fresh after each render for the timer and the leaving flush.
  const running = useRef<Promise<boolean> | null>(null);
  const send = useRef(async () => true);
  useEffect(() => {
    const store = async (): Promise<boolean> => {
      const next = pending.current;
      if (!next || !workspaceId || !blockId) return true;
      if (clashedCode(blockId)) return false;
      pending.current = null;
      setStatus("saving");
      try {
        const block = await saveHtmlBlock(apiClient, workspaceId, blockId, { ...next, ...(over.current ? { version: over.current } : {}) });
        saved.current = { html: block.html, css: block.css };
        over.current = block.version;
        setLive(block.live);
        setStatus("saved");
        if (!pending.current) codeStored(blockId);
        codeSaved(blockId, block.updatedAt ?? new Date().toISOString());
        return true;
      } catch (err) {
        // Kept, so "Try again" or the next key sends it.
        pending.current = pending.current ?? next;
        if (err instanceof ApiError && err.code === "HTML_BLOCK_CHANGED") {
          codeClashes(blockId, pending.current);
          setStatus("clash");
          return false;
        }
        setStatus("failed");
        return false;
      }
    };
    // One at a time: an older save must not land on a newer one.
    send.current = async () => {
      while (running.current) await running.current;
      running.current = store();
      const stored = await running.current;
      running.current = null;
      return stored;
    };
  });

  // Leaving the field (another element, another page) sends what is still waiting.
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      void send.current();
    },
    []
  );

  const edit = (next: { html: string; css: string }) => {
    setHtml(next.html);
    setCss(next.css);
    if (clashedCode(blockId)) {
      pending.current = next;
      return codeClashes(blockId, next);
    }
    // While a save is on its way, going back to what was stored before it is a change too.
    const same = !running.current && next.html === saved.current.html && next.css === saved.current.css;
    pending.current = same ? null : next;
    if (timer.current) clearTimeout(timer.current);
    if (same) return codeStored(blockId);
    codeWaits(blockId, () => send.current());
    timer.current = setTimeout(() => void send.current(), SAVE_AFTER_MS);
  };

  const keepMine = () => {
    codeClashSettled(blockId);
    over.current = undefined;
    void send.current();
  };
  const showNewer = () => {
    pending.current = null;
    codeStored(blockId);
    // A copy with no code of its own yet is not refused, so what is read here is the block's own.
    changed.current("savedAt", new Date().toISOString());
    setStatus("loading");
    setAttempt((n) => n + 1);
  };

  if (status === "loading") return <p className="text-sm text-ink-soft">{t.loading}</p>;
  if (status === "loadFailed") {
    return (
      <div className="flex items-center gap-3 text-sm text-ink-soft">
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

  const note = status === "saving" ? t.saving : status === "failed" ? t.failed : status === "saved" ? (live ? t.live : t.saved) : live ? t.live : "";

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
            onChange={(e) => edit({ html: e.target.value, css })}
          />
        )}
      </Field>
      <Field label={t.css} hint={t.cssHint}>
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
            onChange={(e) => edit({ html, css: e.target.value })}
          />
        )}
      </Field>
      {status === "clash" && (
        <div role="alert" className="space-y-2">
          <p className="text-xs text-danger">{t.clash}</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={keepMine}>
              {t.clashMine}
            </Button>
            <Button type="button" size="sm" onClick={showNewer}>
              {t.clashNewer}
            </Button>
          </div>
        </div>
      )}
      {note && (
        <div className="flex items-center gap-3">
          <span role="status" className={`text-xs ${status === "failed" ? "text-danger" : "text-ink-soft"}`}>
            {note}
          </span>
          {status === "failed" && (
            <Button type="button" variant="outline" size="sm" onClick={() => void send.current()}>
              {t.retry}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
